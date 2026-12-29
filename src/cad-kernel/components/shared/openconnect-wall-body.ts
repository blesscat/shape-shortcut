import { getOC, makeCompound, Sketcher, Solid, type Shape3D } from 'replicad'
import type { TopAbs_ShapeEnum } from 'replicad-opencascadejs'
import type {
  OpenConnectWallBodyConfiguration,
  OpenConnectWallBodyPoint3D,
} from '../../../cad-contract/units'
import {
  measureBooleanInScope,
  type BooleanOperationReporter,
} from '../../boolean-progress'
import { deleteShape } from '../../lifetime/dispose'
import {
  loadOpenGridOpenConnectShelfLockedSlot,
  placeOpenGridOpenConnectShelfLockedSlot,
} from '../opengrid-openconnect-shelf/slot'

const SLOT_BOOLEAN_BATCH_SIZE = 16

export type OpenConnectWallBodyBuildContext = {
  getLockedSlot?: () => Promise<Shape3D>
  yieldToEventLoop?: () => Promise<void>
  isGenerationCurrent?: () => boolean
  booleanOperations?: BooleanOperationReporter
}

export function assertOpenConnectGenerationCurrent(
  context: OpenConnectWallBodyBuildContext,
): void {
  if (context.isGenerationCurrent && !context.isGenerationCurrent()) {
    throw new Error('STALE_GENERATION')
  }
}

export async function yieldAtOpenConnectSafeBoundary(
  context: OpenConnectWallBodyBuildContext,
): Promise<void> {
  assertOpenConnectGenerationCurrent(context)
  await context.yieldToEventLoop?.()
  assertOpenConnectGenerationCurrent(context)
}

export function replaceOpenConnectOwnedShape(
  current: Shape3D,
  replacement: Shape3D,
): Shape3D {
  if (replacement !== current) deleteShape(current)
  return replacement
}

export function applyOpenConnectOwnedTransforms(
  shape: Shape3D,
  transforms: readonly ((current: Shape3D) => Shape3D)[],
): Shape3D {
  let current = shape
  try {
    for (const transform of transforms) {
      current = replaceOpenConnectOwnedShape(current, transform(current))
    }
    return current
  } catch (error) {
    deleteShape(current)
    throw error
  }
}

export function fuseOpenConnectOwnedShapes(
  first: Shape3D,
  second: Shape3D,
  reporter: BooleanOperationReporter | undefined,
  fuse: (first: Shape3D, second: Shape3D) => Shape3D = (first, second) =>
    first.fuse(second),
): Shape3D {
  let result: Shape3D | null = null
  try {
    result = measureBooleanInScope(reporter?.createScope(1), 'fuse', () =>
      fuse(first, second),
    )
    if (result !== first) deleteShape(first)
    if (result !== second) deleteShape(second)
    return result
  } catch (error) {
    if (result && result !== first && result !== second) deleteShape(result)
    if (second !== first) deleteShape(second)
    throw error
  }
}

// Cuts `items` out of `body` one batch at a time. `createCutters` returns
// owned shapes for a batch; they are released after each boolean.
export async function cutOwnedShapesInBatches<Item>(
  body: Shape3D,
  items: readonly Item[],
  batchSize: number,
  createCutters: (batch: readonly Item[]) => Shape3D[],
  context: OpenConnectWallBodyBuildContext,
): Promise<Shape3D> {
  let current = body
  try {
    for (let start = 0; start < items.length; start += batchSize) {
      assertOpenConnectGenerationCurrent(context)
      const cutters = createCutters(items.slice(start, start + batchSize))
      let compound: Shape3D | null = null
      try {
        compound =
          cutters.length === 1 ? cutters[0]! : makeCompound(cutters).asShape3D()
        const cut = measureBooleanInScope(
          context.booleanOperations?.createScope(cutters.length),
          'cut',
          () => current.cut(compound!),
        )
        current = replaceOpenConnectOwnedShape(current, cut)
      } finally {
        if (compound && compound !== cutters[0]) deleteShape(compound)
        cutters.forEach(deleteShape)
      }
      await yieldAtOpenConnectSafeBoundary(context)
    }
    return current
  } catch (error) {
    deleteShape(current)
    throw error
  }
}

type WallBodyTilt = { tiltAngle: number }

// Rotates the flat body by the tilt and lifts it onto the rear plate.
export function placeBodyInInstalledCoordinates(
  body: Shape3D,
  layout: { installedBodyPivotZ: number },
  parameters: WallBodyTilt,
): Shape3D {
  return applyOpenConnectOwnedTransforms(body, [
    (current) => current.rotate(parameters.tiltAngle, [0, 0, 0], [1, 0, 0]),
    (current) => current.translate(0, 0, layout.installedBodyPivotZ),
  ])
}

// Inverse of `placeBodyInInstalledCoordinates`: body underside back on Z=0.
export function orientForPrint(
  shape: Shape3D,
  layout: { installedBodyPivotZ: number },
  parameters: WallBodyTilt,
): Shape3D {
  return applyOpenConnectOwnedTransforms(shape, [
    (current) => current.translate(0, 0, -layout.installedBodyPivotZ),
    (current) => current.rotate(-parameters.tiltAngle, [0, 0, 0], [1, 0, 0]),
  ])
}

// Wedge that joins the tilted body to the top of the rear plate without a lip.
export function makeTransition(
  layout: {
    bodyWidth: number
    bodyThickness: number
    rearInterfaceHeight: number
    installedBodyPivotZ: number
  },
  parameters: WallBodyTilt,
  configuration: Pick<
    OpenConnectWallBodyConfiguration,
    'rearThickness' | 'fusionOverlap'
  >,
): Shape3D {
  const fusionOverlap = configuration.fusionOverlap
  const radians = (parameters.tiltAngle * Math.PI) / 180
  const upperY = -layout.bodyThickness * Math.sin(radians)
  const upperZ =
    layout.installedBodyPivotZ + layout.bodyThickness * Math.cos(radians)
  const lowerZ = layout.installedBodyPivotZ
  let plateTopZ = Math.max(upperZ, fusionOverlap)
  if (parameters.tiltAngle > 0) {
    plateTopZ = layout.rearInterfaceHeight
  }
  const sketcher = new Sketcher('YZ', [-layout.bodyWidth / 2, 0, 0])
  let sketch: ReturnType<Sketcher['close']> | null = null
  try {
    sketcher.movePointerTo([0, lowerZ])
    sketcher.lineTo([configuration.rearThickness, 0])
    sketcher.lineTo([0, plateTopZ])
    sketcher.lineTo([upperY - fusionOverlap, upperZ])
    sketch = sketcher.close()
    return sketch.extrude(layout.bodyWidth, {
      extrusionDirection: [1, 0, 0],
    })
  } finally {
    deleteShape(sketch)
    sketcher.delete()
  }
}

function createOwnedSlotCutters(
  source: Shape3D,
  origins: readonly OpenConnectWallBodyPoint3D[],
): Shape3D[] {
  const cutters: Shape3D[] = []
  try {
    for (const origin of origins) {
      cutters.push(placeOpenGridOpenConnectShelfLockedSlot(source, origin))
    }
    return cutters
  } catch (error) {
    cutters.forEach(deleteShape)
    throw error
  }
}

export async function cutLockedSlots(
  body: Shape3D,
  origins: readonly OpenConnectWallBodyPoint3D[],
  context: OpenConnectWallBodyBuildContext,
): Promise<Shape3D> {
  const ownsSource = !context.getLockedSlot
  const source = context.getLockedSlot
    ? await context.getLockedSlot()
    : await loadOpenGridOpenConnectShelfLockedSlot()
  try {
    return await cutOwnedShapesInBatches(
      body,
      origins,
      SLOT_BOOLEAN_BATCH_SIZE,
      (batch) => createOwnedSlotCutters(source, batch),
      context,
    )
  } finally {
    if (ownsSource) deleteShape(source)
  }
}

export function asSingleSolid(
  shape: Shape3D,
  notSingleSolidError: string,
): Solid {
  const oc = getOC()
  const solidType = oc.TopAbs_ShapeEnum
    .TopAbs_SOLID as unknown as TopAbs_ShapeEnum
  const shapeType = oc.TopAbs_ShapeEnum
    .TopAbs_SHAPE as unknown as TopAbs_ShapeEnum
  const explorer = new oc.TopExp_Explorer_2(shape.wrapped, solidType, shapeType)
  const solids: Solid[] = []
  try {
    while (explorer.More()) {
      solids.push(new Solid(oc.TopoDS.Solid_1(explorer.Current())))
      explorer.Next()
    }
  } catch (error) {
    solids.forEach(deleteShape)
    throw error
  } finally {
    explorer.delete()
  }
  if (solids.length !== 1) {
    solids.forEach(deleteShape)
    throw new Error(notSingleSolidError)
  }
  return solids[0]!
}
