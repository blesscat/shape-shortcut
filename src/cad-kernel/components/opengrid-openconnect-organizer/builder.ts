import { openGridLabelSlotLayoutFor } from '../../../cad-contract/units/opengrid-label-shared'
import { buildOrganizerLabelSlot } from './label-slot'
import {
  drawEllipse,
  makeBox,
  makeCylinder,
  Sketcher,
  sketchRectangle,
  sketchRoundedRectangle,
  Solid,
  type Edge,
  type Shape3D,
  type Sketch,
} from 'replicad'
import {
  openGridOpenConnectOrganizerLayoutFor,
  openGridOpenConnectOrganizerPolygonPointsFor,
  openGridOpenConnectOrganizerSlotOriginsFor,
  OPENGRID_OPENCONNECT_ORGANIZER_CONFIGURATION,
  type OpenGridOpenConnectOrganizerLayout,
  validateOpenGridOpenConnectOrganizerParameters,
  type OpenGridOpenConnectOrganizerParameters,
} from '../../../cad-contract/units'
import { topRimPartsFor } from '../shared/top-rim-partition'
import type { NativeModelPart } from '../../lifetime'
import {
  openConnectWallBodyApplyOwnedTransforms,
  openConnectWallBodyAsSingleSolid,
  openConnectWallBodyAssertGenerationCurrent,
  openConnectWallBodyCutLockedSlots,
  openConnectWallBodyCutInBatches,
  openConnectWallBodyFuseOwnedShapes,
  openConnectWallBodyMakeTransition,
  type OpenConnectWallBodyBuildContext,
  openConnectWallBodyOrientForPrint,
  openConnectWallBodyPlaceInInstalledCoordinates,
  openConnectWallBodyYieldAtSafeBoundary,
} from '../shared/openconnect-wall-body'
import { deleteShape } from '../../lifetime/dispose'

type Point2D = [number, number]

export type OpenGridOpenConnectOrganizerBuildContext =
  OpenConnectWallBodyBuildContext & {
    reportProgress?: (progress: {
      stage: 'building'
      completed?: number
      total?: number
      unit?: 'steps'
    }) => void
  }

const CAVITY_BOOLEAN_BATCH_SIZE = 16
const CAVITY_TOP_OVERLAP = 0.02
const CAVITY_BOTTOM_OVERLAP = 0.02
const EDGE_COORDINATE_TOLERANCE = 0.02

function reportProgress(
  context: OpenGridOpenConnectOrganizerBuildContext,
  completed: number,
  total: number,
): void {
  context.reportProgress?.({
    stage: 'building',
    completed,
    total,
    unit: 'steps',
  })
}

function edgePointTuple(point: {
  toTuple: () => number[]
  delete: () => void
}): [number, number, number] {
  try {
    return point.toTuple() as [number, number, number]
  } finally {
    point.delete()
  }
}

function edgeCoordinateMatches(first: number, second: number): boolean {
  return Math.abs(first - second) <= EDGE_COORDINATE_TOLERANCE
}

function isFrontVerticalBodyEdge(
  edge: Edge,
  layout: OpenGridOpenConnectOrganizerLayout,
): boolean {
  if (edge.geomType !== 'LINE') return false
  const start = edgePointTuple(edge.startPoint)
  const end = edgePointTuple(edge.endPoint)
  const spansBodyHeight = edgeCoordinateMatches(
    Math.abs(start[2] - end[2]),
    layout.bodyThickness,
  )
  const hasStablePlanPosition =
    edgeCoordinateMatches(start[0], end[0]) &&
    edgeCoordinateMatches(start[1], end[1])
  const isAtBodySide = edgeCoordinateMatches(
    Math.abs(start[0]),
    layout.bodyWidth / 2,
  )
  const isAtBodyFront = edgeCoordinateMatches(start[1], -layout.bodyDepth)
  return (
    spansBodyHeight && hasStablePlanPosition && isAtBodySide && isAtBodyFront
  )
}

function makeRoundedOrganizerBody(
  layout: OpenGridOpenConnectOrganizerLayout,
): Shape3D {
  const body = makeBox(
    [-layout.bodyWidth / 2, -layout.bodyDepth, 0],
    [layout.bodyWidth / 2, 0, layout.bodyThickness],
  )
  try {
    const rounded = body.fillet((edge) =>
      isFrontVerticalBodyEdge(edge, layout) ? layout.frontCornerRadius : null,
    )
    if (rounded !== body) deleteShape(body)
    return rounded
  } catch (error) {
    deleteShape(body)
    throw error
  }
}

export const applyOpenGridOpenConnectOrganizerOwnedTransforms =
  openConnectWallBodyApplyOwnedTransforms

function polygonCavityCutter(
  parameters: OpenGridOpenConnectOrganizerParameters,
  center: Point2D,
  height: number,
): Shape3D {
  const shape = parameters.holeShape
  if (
    shape !== 'triangle' &&
    shape !== 'square' &&
    shape !== 'pentagon' &&
    shape !== 'hexagon'
  ) {
    throw new Error('OPENGRID_OPENCONNECT_ORGANIZER_POLYGON_EXPECTED')
  }
  const points = openGridOpenConnectOrganizerPolygonPointsFor(
    shape,
    parameters.holeDiameter,
  )
  const startZ =
    parameters.bottomThickness === 0
      ? -CAVITY_BOTTOM_OVERLAP
      : parameters.bottomThickness
  const sketcher = new Sketcher('XY', [center[0], center[1], startZ])
  let sketch: ReturnType<Sketcher['close']> | null = null
  try {
    const first = points[0]
    if (!first) {
      throw new Error('OPENGRID_OPENCONNECT_ORGANIZER_POLYGON_EMPTY')
    }
    sketcher.movePointerTo(first)
    for (const point of points.slice(1)) sketcher.lineTo(point)
    sketch = sketcher.close()
    return sketch.extrude(height, { extrusionDirection: [0, 0, 1] })
  } finally {
    deleteShape(sketch)
    sketcher.delete()
  }
}

function rectangleCavityCutter(
  parameters: OpenGridOpenConnectOrganizerParameters,
  center: Point2D,
  height: number,
): Shape3D {
  const startZ =
    parameters.bottomThickness === 0
      ? -CAVITY_BOTTOM_OVERLAP
      : parameters.bottomThickness
  const { holeWidth, holeHeight } = parameters
  const radius = Math.min(
    parameters.holeCornerRadius,
    holeWidth / 2,
    holeHeight / 2,
  )
  if (radius <= 0) {
    const sketch = sketchRectangle(holeWidth, holeHeight, {
      plane: 'XY',
      origin: [center[0], center[1], startZ],
    })
    try {
      return sketch.extrude(height, { extrusionDirection: [0, 0, 1] })
    } finally {
      deleteShape(sketch)
    }
  }
  if (radius === holeWidth / 2 && radius === holeHeight / 2) {
    return makeCylinder(radius, height, [center[0], center[1], startZ])
  }
  if (radius === holeWidth / 2) {
    // Degenerate straight edges on the X side: replicate the stadium profile
    // with the straights along X, rotated onto Y.
    const sketch = sketchRoundedRectangle(holeHeight, holeWidth, radius, {
      plane: 'XY',
      origin: [0, 0, startZ],
    })
    try {
      const solid = sketch.extrude(height, { extrusionDirection: [0, 0, 1] })
      return solid
        .rotate(90, [0, 0, startZ], [0, 0, 1])
        .translate(center[0], center[1], 0)
    } finally {
      deleteShape(sketch)
    }
  }
  const sketch = sketchRoundedRectangle(holeWidth, holeHeight, radius, {
    plane: 'XY',
    origin: [center[0], center[1], startZ],
  })
  try {
    return sketch.extrude(height, { extrusionDirection: [0, 0, 1] })
  } finally {
    deleteShape(sketch)
  }
}

function ellipseCavityCutter(
  parameters: OpenGridOpenConnectOrganizerParameters,
  center: Point2D,
  height: number,
): Shape3D {
  const startZ =
    parameters.bottomThickness === 0
      ? -CAVITY_BOTTOM_OVERLAP
      : parameters.bottomThickness
  const drawing = drawEllipse(
    parameters.holeWidth / 2,
    parameters.holeHeight / 2,
  )
  const sketch = drawing.sketchOnPlane('XY', [
    center[0],
    center[1],
    startZ,
  ]) as unknown as Sketch
  try {
    return sketch.extrude(height, { extrusionDirection: [0, 0, 1] })
  } finally {
    deleteShape(sketch)
  }
}

function cavityCutterFor(
  parameters: OpenGridOpenConnectOrganizerParameters,
  center: Point2D,
): Shape3D {
  const throughBottomOverlap =
    parameters.bottomThickness === 0 ? CAVITY_BOTTOM_OVERLAP : 0
  const height =
    parameters.holeDepth + CAVITY_TOP_OVERLAP + throughBottomOverlap
  const startZ = parameters.bottomThickness - throughBottomOverlap
  if (parameters.holeShape === 'circle') {
    return makeCylinder(parameters.holeDiameter / 2, height, [
      center[0],
      center[1],
      startZ,
    ])
  }
  if (parameters.holeShape === 'rectangle') {
    return rectangleCavityCutter(parameters, center, height)
  }
  if (parameters.holeShape === 'ellipse') {
    return ellipseCavityCutter(parameters, center, height)
  }
  return polygonCavityCutter(parameters, center, height)
}

export function createOpenGridOpenConnectOrganizerOwnedCavityCutters(
  parameters: OpenGridOpenConnectOrganizerParameters,
  centers: readonly Point2D[],
  factory: (
    parameters: OpenGridOpenConnectOrganizerParameters,
    center: Point2D,
  ) => Shape3D = cavityCutterFor,
): Shape3D[] {
  const cutters: Shape3D[] = []
  try {
    for (const center of centers) cutters.push(factory(parameters, center))
    return cutters
  } catch (error) {
    cutters.forEach(deleteShape)
    throw error
  }
}

async function cutCavities(
  body: Shape3D,
  parameters: OpenGridOpenConnectOrganizerParameters,
  context: OpenGridOpenConnectOrganizerBuildContext,
): Promise<Shape3D> {
  const layout = openGridOpenConnectOrganizerLayoutFor(parameters)
  const printCenters = layout.cavityCenters.map(
    ([x, y]) => [x, y - layout.bodyDepth / 2] as Point2D,
  )
  return openConnectWallBodyCutInBatches(
    body,
    printCenters,
    CAVITY_BOOLEAN_BATCH_SIZE,
    (batch) =>
      createOpenGridOpenConnectOrganizerOwnedCavityCutters(parameters, batch),
    context,
  )
}

export const fuseOpenGridOpenConnectOrganizerOwnedShapes =
  openConnectWallBodyFuseOwnedShapes

export async function buildOpenGridOpenConnectOrganizer(
  parameters: OpenGridOpenConnectOrganizerParameters,
  context: OpenGridOpenConnectOrganizerBuildContext = {},
): Promise<Solid> {
  const validation = validateOpenGridOpenConnectOrganizerParameters(parameters)
  if (!validation.valid) throw new Error('INVALID_INPUT')
  const normalized = validation.value
  const layout = openGridOpenConnectOrganizerLayoutFor(normalized)
  openConnectWallBodyAssertGenerationCurrent(context)

  const cavityBatches = Math.ceil(
    layout.cavityCenters.length / CAVITY_BOOLEAN_BATCH_SIZE,
  )
  const totalSteps = cavityBatches + 6
  let completed = 0
  let current: Shape3D | null = makeRoundedOrganizerBody(layout)
  try {
    current = await cutCavities(current, normalized, context)
    completed += cavityBatches
    reportProgress(context, completed, totalSteps)

    current = openConnectWallBodyPlaceInInstalledCoordinates(
      current,
      layout,
      normalized,
    )
    completed += 1
    reportProgress(context, completed, totalSteps)
    await openConnectWallBodyYieldAtSafeBoundary(context)

    const configuration = OPENGRID_OPENCONNECT_ORGANIZER_CONFIGURATION
    const rearInterface = makeBox(
      [-layout.rearInterfaceWidth / 2, 0, 0],
      [
        layout.rearInterfaceWidth / 2,
        configuration.rearThickness,
        layout.rearInterfaceHeight,
      ],
    )
    current = fuseOpenGridOpenConnectOrganizerOwnedShapes(
      current,
      rearInterface,
      context.booleanOperations,
    )
    completed += 1
    reportProgress(context, completed, totalSteps)
    await openConnectWallBodyYieldAtSafeBoundary(context)

    current = fuseOpenGridOpenConnectOrganizerOwnedShapes(
      current,
      openConnectWallBodyMakeTransition(layout, normalized, configuration),
      context.booleanOperations,
    )
    completed += 1
    reportProgress(context, completed, totalSteps)
    await openConnectWallBodyYieldAtSafeBoundary(context)

    current = await openConnectWallBodyCutLockedSlots(
      current,
      openGridOpenConnectOrganizerSlotOriginsFor(normalized),
      context,
    )
    completed += 1
    reportProgress(context, completed, totalSteps)
    await openConnectWallBodyYieldAtSafeBoundary(context)

    current = openConnectWallBodyOrientForPrint(current, layout, normalized)
    if (normalized.labelSlotEnabled) {
      current = fuseOpenGridOpenConnectOrganizerOwnedShapes(
        current,
        buildOrganizerLabelSlot(
          openGridLabelSlotLayoutFor(layout, normalized.labelGridUnits),
        ),
        context.booleanOperations,
      )
    }
    completed += 1
    reportProgress(context, completed, totalSteps)
    openConnectWallBodyAssertGenerationCurrent(context)

    const result = openConnectWallBodyAsSingleSolid(
      current,
      'OPENGRID_OPENCONNECT_ORGANIZER_NOT_SINGLE_SOLID',
    )
    deleteShape(current)
    current = null
    completed += 1
    reportProgress(context, completed, totalSteps)
    return result
  } finally {
    deleteShape(current)
  }
}

export type OpenGridOpenConnectOrganizerMultipartBuild = {
  shape: Shape3D
  qualityShape?: Shape3D
  parts?: NativeModelPart[]
}

export async function buildOpenGridOpenConnectOrganizerWithParts(
  parameters: OpenGridOpenConnectOrganizerParameters,
  context: OpenGridOpenConnectOrganizerBuildContext = {},
): Promise<OpenGridOpenConnectOrganizerMultipartBuild> {
  const validation = validateOpenGridOpenConnectOrganizerParameters(parameters)
  if (!validation.valid) {
    throw new Error('OPENGRID_OPENCONNECT_ORGANIZER_PARAMETERS_INVALID')
  }
  const normalizedParameters = validation.value
  const fullShape = await buildOpenGridOpenConnectOrganizer(
    normalizedParameters,
    context,
  )

  if (!normalizedParameters.topRimEnabled) {
    return {
      shape: fullShape,
    }
  }

  openConnectWallBodyAssertGenerationCurrent(context)
  // The final solid is in the flat print frame, so the band is measured down
  // from the opening plane (the cavity deck), not from the shape maximum:
  // the rear-interface flange can stand higher than the opening plane.
  const layout = openGridOpenConnectOrganizerLayoutFor(normalizedParameters)
  const splitZ = layout.bodyThickness - normalizedParameters.topRimHeight

  try {
    return {
      shape: fullShape,
      qualityShape: fullShape,
      parts: topRimPartsFor(
        fullShape,
        splitZ,
        'OPENGRID_OPENCONNECT_ORGANIZER_RIM_PARTITION_FAILED',
      ),
    }
  } catch (error) {
    deleteShape(fullShape)
    throw error
  }
}
