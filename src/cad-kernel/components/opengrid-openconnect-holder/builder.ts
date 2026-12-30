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
  openGridOpenConnectHolderBottomTaperFor,
  openGridOpenConnectHolderEllipseMajorAlongX,
  openGridOpenConnectHolderFrontOpeningFor,
  openGridOpenConnectHolderLayoutFor,
  openGridOpenConnectHolderSlotOriginsFor,
  OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION,
  validateOpenGridOpenConnectHolderParameters,
  type OpenGridOpenConnectHolderBottomTaper,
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
import {
  holderBodyTaperWedgesFor,
  makeHolderBodyTaperWedge,
  makeHolderTaperedCompartmentCutter,
} from './taper'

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

// The slanted front edge of a `body` taper: from the inset underside corner
// up to the untapered rim corner on one side.
function isSlantedFrontBodyEdge(
  edge: Edge,
  layout: OpenGridOpenConnectHolderLayout,
  taper: OpenGridOpenConnectHolderBottomTaper,
): boolean {
  if (edge.geomType !== 'LINE') return false
  const start = edgePointTuple(edge.startPoint)
  const end = edgePointTuple(edge.endPoint)
  const [lower, upper] = start[2] <= end[2] ? [start, end] : [end, start]
  const spansBody =
    coordinatesMatch(lower[2], 0) &&
    coordinatesMatch(upper[2], layout.bodyThickness)
  const halfWidth = layout.bodyWidth / 2
  const upperAtCorner =
    coordinatesMatch(Math.abs(upper[0]), halfWidth) &&
    coordinatesMatch(upper[1], -layout.bodyDepth)
  const lowerAtCorner =
    coordinatesMatch(Math.abs(lower[0]), halfWidth - taper.bodyInset.x) &&
    coordinatesMatch(lower[1], -layout.bodyDepth + taper.bodyInset.y)
  const sameSide = Math.sign(lower[0]) === Math.sign(upper[0])
  return spansBody && upperAtCorner && lowerAtCorner && sameSide
}

function filletOwnedBody(
  body: Shape3D,
  radius: number,
  isFrontEdge: (edge: Edge) => boolean,
): Shape3D {
  if (radius <= 0) return body
  try {
    const rounded = body.fillet((edge) => (isFrontEdge(edge) ? radius : null))
    if (rounded !== body) deleteShape(body)
    return rounded
  } catch (error) {
    deleteShape(body)
    throw error
  }
}

function makeFlatBodyBox(layout: OpenGridOpenConnectHolderLayout): Shape3D {
  return makeBox(
    [-layout.bodyWidth / 2, -layout.bodyDepth, 0],
    [layout.bodyWidth / 2, 0, layout.bodyThickness],
  )
}

// Flat body with only the two front vertical corners rounded.
function makeHolderBody(
  layout: OpenGridOpenConnectHolderLayout,
  frontCornerRadius: number,
): Shape3D {
  return filletOwnedBody(makeFlatBodyBox(layout), frontCornerRadius, (edge) =>
    isFrontVerticalBodyEdge(edge, layout),
  )
}

/**
 * The `body` taper: the flat box is cut to the slanted left, right and front
 * planes one wedge at a time, then the slanted front edges are rounded.
 * Rounding after the cut keeps a constant radius along each edge.
 */
async function makeTaperedHolderBody(
  layout: OpenGridOpenConnectHolderLayout,
  frontCornerRadius: number,
  taper: OpenGridOpenConnectHolderBottomTaper,
  context: OpenGridOpenConnectHolderBuildContext,
): Promise<Shape3D> {
  const tapered = await openConnectWallBodyCutInBatches(
    makeFlatBodyBox(layout),
    holderBodyTaperWedgesFor(layout, taper),
    1,
    (batch) => batch.map(makeHolderBodyTaperWedge),
    context,
  )
  return filletOwnedBody(tapered, frontCornerRadius, (edge) =>
    isSlantedFrontBodyEdge(edge, layout, taper),
  )
}

// The flat body, narrowed first when a `body` taper is on.
async function makeBodyFor(
  layout: OpenGridOpenConnectHolderLayout,
  parameters: OpenGridOpenConnectHolderParameters,
  taper: OpenGridOpenConnectHolderBottomTaper | null,
  context: OpenGridOpenConnectHolderBuildContext,
): Promise<Shape3D> {
  if (taper?.mode !== 'body') {
    return makeHolderBody(layout, parameters.frontCornerRadius)
  }
  return makeTaperedHolderBody(
    layout,
    parameters.frontCornerRadius,
    taper,
    context,
  )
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
  if (openGridOpenConnectHolderEllipseMajorAlongX({ x: width, y: depth })) {
    return [1, 0, 0]
  }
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
  taper: OpenGridOpenConnectHolderBottomTaper | null,
): Shape3D {
  const span = cutterSpanFor(parameters)
  if (taper) {
    return makeHolderTaperedCompartmentCutter(parameters, taper, center, {
      startZ: span.startZ,
      endZ: span.startZ + span.height,
    })
  }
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

type CompartmentCutterFactory = (
  parameters: OpenGridOpenConnectHolderParameters,
  center: OpenGridOpenConnectHolderPoint2D,
) => Shape3D

// The taper is derived once per batch rather than once per compartment.
function compartmentCutterFactoryFor(
  parameters: OpenGridOpenConnectHolderParameters,
): CompartmentCutterFactory {
  const taper = openGridOpenConnectHolderBottomTaperFor(parameters)
  return (value, center) => compartmentCutterFor(value, center, taper)
}

export function createOpenGridOpenConnectHolderOwnedCompartmentCutters(
  parameters: OpenGridOpenConnectHolderParameters,
  centers: readonly OpenGridOpenConnectHolderPoint2D[],
  factory: CompartmentCutterFactory = compartmentCutterFactoryFor(parameters),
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

  let current: Shape3D | null = await makeBodyFor(
    layout,
    normalized,
    openGridOpenConnectHolderBottomTaperFor(normalized),
    context,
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
