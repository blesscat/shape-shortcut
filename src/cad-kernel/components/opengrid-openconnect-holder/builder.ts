import {
  assembleWire,
  basicFaceExtrusion,
  makeBox,
  makeCylinder,
  makeEllipse,
  makeFace,
  Vector,
  type Edge,
  type Shape3D,
  type Solid,
} from 'replicad'
import {
  openGridOpenConnectHolderFrontOpeningFor,
  openGridOpenConnectHolderLayoutFor,
  openGridOpenConnectHolderSlotOriginsFor,
  OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION,
  validateOpenGridOpenConnectHolderParameters,
  type OpenGridOpenConnectHolderFrontOpening,
  type OpenGridOpenConnectHolderLayout,
  type OpenGridOpenConnectHolderParameters,
  type OpenGridOpenConnectHolderPoint2D,
} from '../../../cad-contract/units'
import { deleteShape } from '../../lifetime/dispose'
import {
  openConnectWallBodyAsSingleSolid,
  openConnectWallBodyAssertGenerationCurrent,
  openConnectWallBodyCutInBatches,
  openConnectWallBodyCutLockedSlots,
  openConnectWallBodyFuseOwnedShapes,
  openConnectWallBodyMakeTransition,
  openConnectWallBodyOrientForPrint,
  openConnectWallBodyPlaceInInstalledCoordinates,
  openConnectWallBodyYieldAtSafeBoundary,
  type OpenConnectWallBodyBuildContext,
} from '../shared/openconnect-wall-body'

export type OpenGridOpenConnectHolderBuildContext =
  OpenConnectWallBodyBuildContext & {
    reportProgress?: (progress: {
      stage: 'building'
      completed?: number
      total?: number
      unit?: 'steps'
    }) => void
  }

const COMPARTMENT_BOOLEAN_BATCH_SIZE = 16
// Progress steps after the compartment batches: tilt, plate, transition,
// locked slots, print orientation and the single-solid check.
const POST_COMPARTMENT_BUILD_STEPS = 6
// Cutters overrun the opening plane, and the underside when bottomless, so
// no zero-thickness skin is left behind.
const COMPARTMENT_TOP_OVERLAP = 0.02
const COMPARTMENT_BOTTOM_OVERLAP = 0.02
// The front-opening cutter overruns the front face and the opening plane.
const FRONT_OPENING_OVERLAP = 0.02
const EDGE_COORDINATE_TOLERANCE = 0.02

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

function coordinatesMatch(first: number, second: number): boolean {
  return Math.abs(first - second) <= EDGE_COORDINATE_TOLERANCE
}

function isFrontVerticalBodyEdge(
  edge: Edge,
  layout: OpenGridOpenConnectHolderLayout,
): boolean {
  if (edge.geomType !== 'LINE') return false
  const start = edgePointTuple(edge.startPoint)
  const end = edgePointTuple(edge.endPoint)
  const isVertical =
    coordinatesMatch(start[0], end[0]) && coordinatesMatch(start[1], end[1])
  const spansBody = coordinatesMatch(
    Math.abs(start[2] - end[2]),
    layout.bodyThickness,
  )
  const isAtSide = coordinatesMatch(Math.abs(start[0]), layout.bodyWidth / 2)
  const isAtFront = coordinatesMatch(start[1], -layout.bodyDepth)
  return isVertical && spansBody && isAtSide && isAtFront
}

// Flat body with only the two front vertical corners rounded.
function makeHolderBody(
  layout: OpenGridOpenConnectHolderLayout,
  frontCornerRadius: number,
): Shape3D {
  const body = makeBox(
    [-layout.bodyWidth / 2, -layout.bodyDepth, 0],
    [layout.bodyWidth / 2, 0, layout.bodyThickness],
  )
  if (frontCornerRadius <= 0) return body
  try {
    const rounded = body.fillet((edge) =>
      isFrontVerticalBodyEdge(edge, layout) ? frontCornerRadius : null,
    )
    if (rounded !== body) deleteShape(body)
    return rounded
  } catch (error) {
    deleteShape(body)
    throw error
  }
}

type CutterSpan = { startZ: number; height: number }

function cutterSpanFor(
  parameters: OpenGridOpenConnectHolderParameters,
): CutterSpan {
  const bottomOverlap =
    parameters.bottomThickness === 0 ? COMPARTMENT_BOTTOM_OVERLAP : 0
  return {
    startZ: parameters.bottomThickness - bottomOverlap,
    height:
      parameters.compartmentHeight + COMPARTMENT_TOP_OVERLAP + bottomOverlap,
  }
}

// The ellipse's major axis runs along X unless the compartment is deeper.
function ellipseMajorAxisFor(
  width: number,
  depth: number,
): [number, number, number] {
  if (width >= depth) return [1, 0, 0]
  return [0, 1, 0]
}

// A single analytic ellipse edge, so the pocket has one side face.
function ellipseCutter(
  width: number,
  depth: number,
  center: OpenGridOpenConnectHolderPoint2D,
  span: CutterSpan,
): Shape3D {
  let edge: ReturnType<typeof makeEllipse> | null = null
  let wire: ReturnType<typeof assembleWire> | null = null
  let face: ReturnType<typeof makeFace> | null = null
  let direction: Vector | null = null
  try {
    edge = makeEllipse(
      Math.max(width, depth) / 2,
      Math.min(width, depth) / 2,
      [center[0], center[1], span.startZ],
      [0, 0, 1],
      ellipseMajorAxisFor(width, depth),
    )
    wire = assembleWire([edge])
    face = makeFace(wire)
    direction = new Vector([0, 0, span.height])
    return basicFaceExtrusion(face, direction)
  } finally {
    direction?.delete()
    if (face) deleteShape(face)
    if (wire) deleteShape(wire)
    if (edge) deleteShape(edge)
  }
}

function compartmentCutterFor(
  parameters: OpenGridOpenConnectHolderParameters,
  center: OpenGridOpenConnectHolderPoint2D,
): Shape3D {
  const span = cutterSpanFor(parameters)
  if (parameters.compartmentShape === 'circle') {
    return makeCylinder(parameters.compartmentDiameter / 2, span.height, [
      center[0],
      center[1],
      span.startZ,
    ])
  }
  if (parameters.compartmentShape === 'ellipse') {
    return ellipseCutter(
      parameters.compartmentWidth,
      parameters.compartmentDepth,
      center,
      span,
    )
  }
  const halfWidth = parameters.compartmentWidth / 2
  const halfDepth = parameters.compartmentDepth / 2
  return makeBox(
    [center[0] - halfWidth, center[1] - halfDepth, span.startZ],
    [center[0] + halfWidth, center[1] + halfDepth, span.startZ + span.height],
  )
}

export function createOpenGridOpenConnectHolderOwnedCompartmentCutters(
  parameters: OpenGridOpenConnectHolderParameters,
  centers: readonly OpenGridOpenConnectHolderPoint2D[],
  factory: (
    parameters: OpenGridOpenConnectHolderParameters,
    center: OpenGridOpenConnectHolderPoint2D,
  ) => Shape3D = compartmentCutterFor,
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

function makeFrontOpeningCutter(
  opening: OpenGridOpenConnectHolderFrontOpening,
): Shape3D {
  return makeBox(
    [opening.min[0], opening.min[1] - FRONT_OPENING_OVERLAP, opening.min[2]],
    [opening.max[0], opening.max[1], opening.max[2] + FRONT_OPENING_OVERLAP],
  )
}

/**
 * Cuts the optional front opening in the flat frame, before the tilt, so it
 * stays a plain notch in the front wall at every angle.
 */
function cutFrontOpening(
  current: Shape3D,
  opening: OpenGridOpenConnectHolderFrontOpening,
  context: OpenGridOpenConnectHolderBuildContext,
): Promise<Shape3D> {
  return openConnectWallBodyCutInBatches(
    current,
    [opening],
    1,
    (batch) => batch.map(makeFrontOpeningCutter),
    context,
  )
}

function makeRearPlate(layout: OpenGridOpenConnectHolderLayout): Shape3D {
  return makeBox(
    [-layout.rearInterfaceWidth / 2, 0, 0],
    [
      layout.rearInterfaceWidth / 2,
      OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION.rearThickness,
      layout.rearInterfaceHeight,
    ],
  )
}

export async function buildOpenGridOpenConnectHolder(
  parameters: OpenGridOpenConnectHolderParameters,
  context: OpenGridOpenConnectHolderBuildContext = {},
): Promise<Solid> {
  const validation = validateOpenGridOpenConnectHolderParameters(parameters)
  if (!validation.valid) throw new Error('INVALID_INPUT')
  const normalized = validation.value
  const layout = openGridOpenConnectHolderLayoutFor(normalized)
  const configuration = OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION
  openConnectWallBodyAssertGenerationCurrent(context)

  const frontOpening = openGridOpenConnectHolderFrontOpeningFor(normalized)
  const compartmentBatches = Math.ceil(
    layout.compartmentCenters.length / COMPARTMENT_BOOLEAN_BATCH_SIZE,
  )
  const frontOpeningSteps = frontOpening ? 1 : 0
  const totalSteps =
    compartmentBatches + frontOpeningSteps + POST_COMPARTMENT_BUILD_STEPS
  let completed = 0
  const advance = (steps: number): void => {
    completed += steps
    context.reportProgress?.({
      stage: 'building',
      completed,
      total: totalSteps,
      unit: 'steps',
    })
  }

  let current: Shape3D | null = makeHolderBody(
    layout,
    normalized.frontCornerRadius,
  )
  try {
    current = await openConnectWallBodyCutInBatches(
      current,
      layout.compartmentCenters,
      COMPARTMENT_BOOLEAN_BATCH_SIZE,
      (batch) =>
        createOpenGridOpenConnectHolderOwnedCompartmentCutters(
          normalized,
          batch,
        ),
      context,
    )
    advance(compartmentBatches)

    if (frontOpening) {
      current = await cutFrontOpening(current, frontOpening, context)
      advance(frontOpeningSteps)
    }

    current = openConnectWallBodyPlaceInInstalledCoordinates(
      current,
      layout,
      normalized,
    )
    advance(1)
    await openConnectWallBodyYieldAtSafeBoundary(context)

    current = openConnectWallBodyFuseOwnedShapes(
      current,
      makeRearPlate(layout),
      context.booleanOperations,
    )
    advance(1)
    await openConnectWallBodyYieldAtSafeBoundary(context)

    current = openConnectWallBodyFuseOwnedShapes(
      current,
      openConnectWallBodyMakeTransition(layout, normalized, configuration),
      context.booleanOperations,
    )
    advance(1)
    await openConnectWallBodyYieldAtSafeBoundary(context)

    current = await openConnectWallBodyCutLockedSlots(
      current,
      openGridOpenConnectHolderSlotOriginsFor(normalized),
      context,
    )
    advance(1)
    await openConnectWallBodyYieldAtSafeBoundary(context)

    current = openConnectWallBodyOrientForPrint(current, layout, normalized)
    advance(1)
    openConnectWallBodyAssertGenerationCurrent(context)

    const result = openConnectWallBodyAsSingleSolid(
      current,
      'OPENGRID_OPENCONNECT_HOLDER_NOT_SINGLE_SOLID',
    )
    deleteShape(current)
    current = null
    advance(1)
    return result
  } finally {
    deleteShape(current)
  }
}
