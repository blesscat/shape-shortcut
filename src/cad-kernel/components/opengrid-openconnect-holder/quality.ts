import {
  cast,
  getOC,
  isShape3D,
  makeBox,
  makeCompound,
  measureVolume,
  type Shape3D,
} from 'replicad'
import type {
  BRepAlgoAPI_Common,
  Message_ProgressRange,
  TopoDS_Shape,
} from 'replicad-opencascadejs'
import {
  boundsForOpenGridOpenConnectHolder,
  openGridOpenConnectHolderBottomTaperFor,
  openGridOpenConnectHolderFrontOpeningFor,
  openGridOpenConnectHolderLayoutFor,
  openGridOpenConnectHolderSlotOriginsFor,
  openGridOpenConnectHolderSlotSkinFor,
  openGridOpenConnectHolderTaperInsetAt,
  OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION,
  type ModelBounds,
  type OpenGridOpenConnectHolderBottomTaper,
  type OpenGridOpenConnectHolderFrontOpening,
  type OpenGridOpenConnectHolderLayout,
  type OpenGridOpenConnectHolderParameters,
  type OpenGridOpenConnectHolderPoint2D,
  type OpenGridOpenConnectHolderPoint3D,
} from '../../../cad-contract/units'
import { deleteShape } from '../../lifetime/dispose'
import { countSolids, isBRepValid } from '../../shape-query/solids'
import { placeOpenGridOpenConnectShelfLockedSlot } from '../opengrid-openconnect-shelf/slot'
import { openConnectWallBodyOrientForPrint } from '../shared/openconnect-wall-body'
import { makeHolderRectangleStack } from './taper'

type MeshLike = { bounds: { min: number[]; max: number[] } }

type FaceRecord = {
  surfaceType: string
  min: OpenGridOpenConnectHolderPoint3D
  max: OpenGridOpenConnectHolderPoint3D
  normal: OpenGridOpenConnectHolderPoint3D | null
}

type ProbeVolume = { actual: number; expected: number }

/** What the gate compares a candidate against, derived once per check. */
type HolderGateGeometry = {
  parameters: OpenGridOpenConnectHolderParameters
  layout: OpenGridOpenConnectHolderLayout
  /** The front-opening cut, or null when the opening is disabled. */
  opening: OpenGridOpenConnectHolderFrontOpening | null
  /** The bottom taper, or null when it is disabled. */
  taper: OpenGridOpenConnectHolderBottomTaper | null
}

/** Probe results for an enabled bottom taper, in the print frame. */
export type OpenGridOpenConnectHolderBottomTaperChecks = {
  /** Every compartment is open just inside its bottom size above the floor. */
  floorOpen: boolean
  /** Material fills the ring between the bottom and top sizes there. */
  floorRing: boolean
  /** In `body` mode, nothing lies just outside the bottom outer outline. */
  bodyOutline: boolean | null
}

/** Probe results for an enabled front opening, in the print frame. */
export type OpenGridOpenConnectHolderFrontOpeningChecks = {
  /** The front wall is open across the cut width above the bottom margin. */
  cut: boolean
  /** The front wall is solid across the cut width below the opening. */
  bottomMargin: boolean
  /** The front wall is solid just outside each edge of the cut. */
  sideMargins: boolean
  /** The wall behind the front row is solid across the cut width. */
  rearRowsClosed: boolean
}

export type OpenGridOpenConnectHolderQualityReport = {
  passed: boolean
  failures: string[]
  validBRep: boolean
  volume: number
  solidCount: number
  bounds: ModelBounds
  compartmentCount: number
  compartmentSideCounts: number[]
  compartmentFloorCount: number
  slotCount: number
  slotResidualVolumes: number[]
  separationSkinCount: number
  minimumSlotSkin: number
  interfacePlaneParallelToWall: boolean
  outerWidth: number
  outerWidthIsTileMultiple: boolean
  printUndersideAtZero: boolean
  /** Front-opening probe results, or null when the opening is disabled. */
  frontOpening: OpenGridOpenConnectHolderFrontOpeningChecks | null
  /** Bottom-taper probe results, or null when the taper is disabled. */
  bottomTaper: OpenGridOpenConnectHolderBottomTaperChecks | null
  /**
   * Measured outward normal of the plate's wall-facing face in the print
   * frame, or null when no such face is found. Compartments stand along +Z
   * in print, so `-dot(wallFaceNormal, +Z)` is the measured sine of the tilt.
   */
  wallFaceNormal: OpenGridOpenConnectHolderPoint3D | null
}

export type OpenGridOpenConnectHolderQualityContext = {
  yieldToEventLoop?: () => Promise<void>
  isGenerationCurrent?: () => boolean
}

const BOUNDS_TOLERANCE = 0.12
const GEOMETRY_TOLERANCE = 0.15
const UNDERSIDE_TOLERANCE = 0.02
const SLOT_RESIDUAL_VOLUME_TOLERANCE = 0.01
const PROBE_VOLUME_TOLERANCE = 0.002
const PROBE_HALF_SIZE = 0.2
const SKIN_PROBE_HALF_SIZE = 0.12
const SKIN_PROBE_INSET = 0.05
const QUALITY_BATCH_SIZE = 16
// The simplify tolerance replicad's own `Shape.intersect` uses.
const INTERSECTION_SIMPLIFY_TOLERANCE = 1e-3
const FRONT_OPENING_PROBE_INSET = 0.05
// Side-margin probes sit inside the 0.05 mm fillet clearance of each edge.
const FRONT_OPENING_SIDE_PROBE_START = 0.01
const FRONT_OPENING_SIDE_PROBE_END = 0.04
// Tighter than geometry tolerance: a cut edge 0.01 mm short of a pocket side
// leaves a full-height sliver of front face behind.
const FRONT_OPENING_COVER_TOLERANCE = 1e-6
// The wall face is cut by receptacles but still spans the plate width.
const WALL_FACE_MIN_WIDTH_RATIO = 0.9
// In print the wall face leans back by at most the maximum tilt, so its
// normal keeps a Y component of at least cos(maxTilt); half of that still
// excludes every face that points toward the user.
const WALL_FACE_MIN_NORMAL_Y =
  Math.cos(
    (OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION.maxTiltAngle * Math.PI) / 180,
  ) / 2
// The wall face leans back in print, so its normal never points upward.
const WALL_FACE_MAX_NORMAL_Z = 0.01

// A plane side's normal may lean from horizontal by at most this much.
const SIDE_FACE_NORMAL_TOLERANCE = 0.01
// Taper probes sit this far from the surface they test, so a curved section
// never grazes them, and are judged on their share of the expected volume.
const TAPER_PROBE_CLEARANCE = 0.02
const TAPER_PROBE_HALF_WIDTH = 0.05
const TAPER_PROBE_DEPTH = 0.1
const TAPER_PROBE_FLOOR_GAP = 0.05
const TAPER_PROBE_MAX_HEIGHT = 0.2
// Probes are axis-aligned boxes: each is kept short enough that the tapered
// face it tests moves at most this far over its height, and is placed on the
// tested side of the face at every height.
const TAPER_PROBE_MAX_FACE_SHIFT = 0.05
const TAPER_PROBE_RELATIVE_TOLERANCE = 0.01
// The share of a curved section's width at the inner probe's end it may use.
const TAPER_PROBE_CURVED_WIDTH_SHARE = 0.5
const BODY_OUTLINE_PROBE_Z: [number, number] = [0.02, 0.07]
const BODY_OUTLINE_PROBE_HALF_WIDTH = 0.2

type SideFaceExpectation = {
  surfaceType: string
  count: number
  /**
   * The signed normal Z a planar side must have, for sides facing along X
   * and along Y, or null when the surface type alone identifies the side. A
   * tapered compartment side faces into the compartment and up, so it is
   * `+sin θ` of its own axis; a `body` taper's outer faces face down and
   * never match.
   */
  normalZ: { x: number; y: number } | null
}

const SIDE_FACE_EXPECTATIONS = {
  rectangle: { surfaceType: 'PLANE', count: 4, normalZ: { x: 0, y: 0 } },
  circle: { surfaceType: 'CYLINDRE', count: 1, normalZ: null },
  ellipse: { surfaceType: 'EXTRUSION_SURFACE', count: 1, normalZ: null },
} as const satisfies Record<
  OpenGridOpenConnectHolderParameters['compartmentShape'],
  SideFaceExpectation
>

// A tapered rectangle keeps four planes tilted by its X and Y angles, a
// circle becomes one cone and an ellipse the four faces of its quarter-arc
// ruled loft.
function sideFaceExpectationFor({
  parameters,
  taper,
}: Pick<HolderGateGeometry, 'parameters' | 'taper'>): SideFaceExpectation {
  if (!taper) return SIDE_FACE_EXPECTATIONS[parameters.compartmentShape]
  if (parameters.compartmentShape === 'circle') {
    return { surfaceType: 'CONE', count: 1, normalZ: null }
  }
  if (parameters.compartmentShape === 'ellipse') {
    return { surfaceType: 'BSPLINE_SURFACE', count: 4, normalZ: null }
  }
  const sine = (slope: number) => slope / Math.hypot(1, slope)
  return {
    surfaceType: 'PLANE',
    count: 4,
    normalZ: { x: sine(taper.slope.x), y: sine(taper.slope.y) },
  }
}

function sideNormalMatches(
  record: FaceRecord,
  expectation: SideFaceExpectation,
): boolean {
  const accepted = expectation.normalZ
  if (!accepted || !record.normal) return true
  const [normalX, normalY, normalZ] = record.normal
  const facesAlongX = Math.abs(normalX) >= Math.abs(normalY)
  const expected = facesAlongX ? accepted.x : accepted.y
  // A tapered side faces up; the sign alone excludes downward outer faces
  // even when a shallow taper puts both inside the tolerance.
  if (expected > 0 && normalZ <= 0) return false
  return Math.abs(normalZ - expected) <= SIDE_FACE_NORMAL_TOLERANCE
}

function assertGenerationCurrent(
  context: OpenGridOpenConnectHolderQualityContext,
): void {
  if (context.isGenerationCurrent && !context.isGenerationCurrent()) {
    throw new Error('STALE_GENERATION')
  }
}

async function yieldAtQualityBoundary(
  context: OpenGridOpenConnectHolderQualityContext,
): Promise<void> {
  assertGenerationCurrent(context)
  await context.yieldToEventLoop?.()
  assertGenerationCurrent(context)
}

function closeEnough(
  first: number,
  second: number,
  tolerance = GEOMETRY_TOLERANCE,
): boolean {
  return Math.abs(first - second) <= tolerance
}

// Exact bounds: the loose box of a B-spline or slanted fillet face can sit
// half a millimetre outside the shape, which would fail the bounds and
// underside checks of a tapered holder.
function boundsOf(shape: Shape3D): ModelBounds {
  const oc = getOC()
  const box = new oc.Bnd_Box_1()
  let min: ReturnType<typeof box.CornerMin> | null = null
  let max: ReturnType<typeof box.CornerMax> | null = null
  try {
    oc.BRepBndLib.AddOptimal(shape.wrapped, box, false, false)
    min = box.CornerMin()
    max = box.CornerMax()
    return {
      min: [min.X(), min.Y(), min.Z()],
      max: [max.X(), max.Y(), max.Z()],
    }
  } finally {
    min?.delete()
    max?.delete()
    box.delete()
  }
}

function boundsMatch(actual: ModelBounds, expected: ModelBounds): boolean {
  const actualValues = [...actual.min, ...actual.max]
  const expectedValues = [...expected.min, ...expected.max]
  return actualValues.every((value, index) =>
    closeEnough(value, expectedValues[index]!, BOUNDS_TOLERANCE),
  )
}

function normalTupleFor(
  normal: { x: number; y: number; z: number } | null,
): OpenGridOpenConnectHolderPoint3D | null {
  if (!normal) return null
  return [normal.x, normal.y, normal.z]
}

async function faceRecordsFor(
  shape: Shape3D,
  context: OpenGridOpenConnectHolderQualityContext,
): Promise<FaceRecord[]> {
  const faces = shape.faces
  const records: FaceRecord[] = []
  let nextIndex = 0
  try {
    while (nextIndex < faces.length) {
      const face = faces[nextIndex]!
      nextIndex += 1
      const boundingBox = face.boundingBox
      let surface: typeof face.surface | null = null
      let normal: ReturnType<typeof face.normalAt> | null = null
      try {
        surface = face.surface
        const surfaceType = surface.surfaceType
        if (surfaceType === 'PLANE') normal = face.normalAt()
        const [min, max] = boundingBox.bounds as [
          OpenGridOpenConnectHolderPoint3D,
          OpenGridOpenConnectHolderPoint3D,
        ]
        records.push({
          surfaceType,
          min: [...min],
          max: [...max],
          normal: normalTupleFor(normal),
        })
      } finally {
        normal?.delete()
        surface?.delete()
        boundingBox.delete()
        face.delete()
      }
      if (nextIndex % QUALITY_BATCH_SIZE === 0) {
        await yieldAtQualityBoundary(context)
      }
    }
  } finally {
    for (let index = nextIndex; index < faces.length; index += 1) {
      deleteShape(faces[index])
    }
  }
  await yieldAtQualityBoundary(context)
  return records
}

function createOwnedShapes<Item>(
  items: readonly Item[],
  factory: (item: Item) => Shape3D,
): Shape3D[] {
  const shapes: Shape3D[] = []
  try {
    for (const item of items) shapes.push(factory(item))
    return shapes
  } catch (error) {
    shapes.forEach(deleteShape)
    throw error
  }
}

function compoundForProbes(probes: Shape3D[], firstProbe: Shape3D): Shape3D {
  if (probes.length === 1) return firstProbe
  return makeCompound(probes).asShape3D()
}

// replicad's `Shape.intersect` leaves its boolean builder, which holds the
// whole holder's boolean data, for the garbage collector; on large layouts
// those builders filled the WASM heap. This mirrors that method but frees the
// builder, its progress range and the raw result handle itself.
function intersectWithOwnedBuilder(shape: Shape3D, tool: Shape3D): Shape3D {
  const oc = getOC()
  let progress: Message_ProgressRange | null = null
  let operation: BRepAlgoAPI_Common | null = null
  let rawResult: TopoDS_Shape | null = null
  try {
    progress = new oc.Message_ProgressRange_1()
    operation = new oc.BRepAlgoAPI_Common_3(
      shape.wrapped,
      tool.wrapped,
      progress,
    )
    operation.Build(progress)
    operation.SimplifyResult(true, true, INTERSECTION_SIMPLIFY_TOLERANCE)
    rawResult = operation.Shape()
    const result = cast(rawResult)
    if (!isShape3D(result)) {
      deleteShape(result)
      throw new Error('OPENGRID_OPENCONNECT_HOLDER_PROBE_NOT_3D')
    }
    return result
  } finally {
    deleteShape(rawResult)
    deleteShape(operation)
    deleteShape(progress)
  }
}

// Volume of `shape` inside the probes; the probes are released.
function volumeInOwnedProbes(shape: Shape3D, probes: Shape3D[]): ProbeVolume {
  const firstProbe = probes[0]
  if (!firstProbe) throw new Error('OPENGRID_OPENCONNECT_HOLDER_PROBES_EMPTY')
  let compound: Shape3D | null = null
  let intersection: Shape3D | null = null
  try {
    compound = compoundForProbes(probes, firstProbe)
    const expected = measureVolume(compound)
    intersection = intersectWithOwnedBuilder(shape, compound)
    return { actual: measureVolume(intersection), expected }
  } finally {
    deleteShape(intersection)
    if (compound !== firstProbe) deleteShape(compound)
    probes.forEach(deleteShape)
  }
}

function isFilled(probe: ProbeVolume): boolean {
  return (
    probe.expected > 0 &&
    probe.expected - probe.actual <= PROBE_VOLUME_TOLERANCE
  )
}

function isMostlyFilled(probe: ProbeVolume): boolean {
  return probe.expected > 0 && probe.actual >= probe.expected * 0.9
}

function isEmpty(probe: ProbeVolume): boolean {
  return probe.actual <= PROBE_VOLUME_TOLERANCE
}

function isFrontRowCenter(
  center: OpenGridOpenConnectHolderPoint2D,
  { parameters, layout }: HolderGateGeometry,
): boolean {
  const frontRowY =
    -layout.bodyDepth +
    parameters.wallThickness +
    layout.compartmentEnvelope.y / 2
  return closeEnough(center[1], frontRowY)
}

function envelopeFrontYFor(
  center: OpenGridOpenConnectHolderPoint2D,
  layout: OpenGridOpenConnectHolderLayout,
): number {
  return center[1] - layout.compartmentEnvelope.y / 2
}

/**
 * Whether a face lies within a compartment's envelope. Its front edge may
 * reach forward to `frontLimitY`, but the face must still reach into the
 * envelope, which keeps faces of the front wall itself out.
 */
function recordFitsEnvelope(
  record: FaceRecord,
  center: OpenGridOpenConnectHolderPoint2D,
  layout: OpenGridOpenConnectHolderLayout,
  frontLimitY: number,
): boolean {
  const halfX = layout.compartmentEnvelope.x / 2 + GEOMETRY_TOLERANCE
  const halfY = layout.compartmentEnvelope.y / 2 + GEOMETRY_TOLERANCE
  const envelopeFrontY = envelopeFrontYFor(center, layout) - GEOMETRY_TOLERANCE
  const reachesEnvelope = record.max[1] >= envelopeFrontY
  return (
    record.min[0] >= center[0] - halfX &&
    record.max[0] <= center[0] + halfX &&
    record.min[1] >= frontLimitY - GEOMETRY_TOLERANCE &&
    record.max[1] <= center[1] + halfY &&
    reachesEnvelope
  )
}

/**
 * How far forward a side face of this compartment may reach. A cut edge in
 * the plane of a pocket side leaves one merged face that runs on through the
 * front wall, so an opened front-row compartment's sides may reach the body
 * front face. Every other compartment keeps its envelope.
 */
function sideFaceFrontLimitYFor(
  center: OpenGridOpenConnectHolderPoint2D,
  geometry: HolderGateGeometry,
): number {
  const envelopeFrontY = envelopeFrontYFor(center, geometry.layout)
  if (!geometry.opening) return envelopeFrontY
  if (!isFrontRowCenter(center, geometry)) return envelopeFrontY
  return -geometry.layout.bodyDepth
}

function isCompartmentSide(
  record: FaceRecord,
  geometry: HolderGateGeometry,
  center: OpenGridOpenConnectHolderPoint2D,
): boolean {
  const { parameters, layout } = geometry
  const expectation = sideFaceExpectationFor(geometry)
  if (record.surfaceType !== expectation.surfaceType) return false
  if (!sideNormalMatches(record, expectation)) return false
  const spansHeight =
    record.max[2] - record.min[2] >=
      parameters.compartmentHeight - GEOMETRY_TOLERANCE &&
    record.min[2] >= parameters.bottomThickness - GEOMETRY_TOLERANCE &&
    record.max[2] >= layout.bodyThickness - GEOMETRY_TOLERANCE
  const frontLimitY = sideFaceFrontLimitYFor(center, geometry)
  return spansHeight && recordFitsEnvelope(record, center, layout, frontLimitY)
}

function isCompartmentFloor(
  record: FaceRecord,
  parameters: OpenGridOpenConnectHolderParameters,
  layout: OpenGridOpenConnectHolderLayout,
  center: OpenGridOpenConnectHolderPoint2D,
): boolean {
  return (
    record.surfaceType === 'PLANE' &&
    closeEnough(record.min[2], parameters.bottomThickness) &&
    closeEnough(record.max[2], parameters.bottomThickness) &&
    record.min[0] <= center[0] &&
    record.max[0] >= center[0] &&
    record.min[1] <= center[1] &&
    record.max[1] >= center[1] &&
    recordFitsEnvelope(
      record,
      center,
      layout,
      envelopeFrontYFor(center, layout),
    )
  )
}

function centerProbe(
  center: OpenGridOpenConnectHolderPoint2D,
  zMin: number,
  zMax: number,
): Shape3D {
  return makeBox(
    [center[0] - PROBE_HALF_SIZE, center[1] - PROBE_HALF_SIZE, zMin],
    [center[0] + PROBE_HALF_SIZE, center[1] + PROBE_HALF_SIZE, zMax],
  )
}

/**
 * Probes the floor slab inside a compartment, or with no floor the first
 * 0.1 mm above the print bed, which must then be empty.
 */
function floorProbeFor(
  center: OpenGridOpenConnectHolderPoint2D,
  parameters: OpenGridOpenConnectHolderParameters,
): Shape3D {
  if (parameters.bottomThickness === 0) {
    return centerProbe(
      center,
      0,
      Math.min(0.1, parameters.compartmentHeight / 2),
    )
  }
  const floorInset = Math.min(0.05, parameters.bottomThickness / 4)
  return centerProbe(
    center,
    floorInset,
    parameters.bottomThickness - floorInset,
  )
}

/**
 * Half the compartment width at the opening's lowest point. A taper makes
 * the compartment narrowest there, so a cut that spans it there leaves no
 * full-height front face.
 */
function compartmentHalfXAtOpeningBottomFor(
  { layout, taper }: HolderGateGeometry,
  opening: OpenGridOpenConnectHolderFrontOpening,
): number {
  const halfX = layout.compartmentEnvelope.x / 2
  if (!taper) return halfX
  const inset = openGridOpenConnectHolderTaperInsetAt(
    taper,
    layout.bodyThickness,
    opening.min[2],
  )
  return halfX - inset.x
}

/**
 * Full-height side faces a compartment keeps. A front-row rectangle whose
 * whole X extent lies inside the front opening loses its front face above
 * the bottom margin; a curved side stays one face, held together by the band
 * below the cut. Every other compartment keeps the Phase 1 count.
 */
function expectedSideCountFor(
  center: OpenGridOpenConnectHolderPoint2D,
  geometry: HolderGateGeometry,
): number {
  const { parameters, layout, opening } = geometry
  const phaseOneCount = sideFaceExpectationFor(geometry).count
  if (!opening || parameters.compartmentShape !== 'rectangle') {
    return phaseOneCount
  }
  if (!isFrontRowCenter(center, geometry)) return phaseOneCount
  const halfX = compartmentHalfXAtOpeningBottomFor(geometry, opening)
  const coversCompartment =
    opening.min[0] <= center[0] - halfX + FRONT_OPENING_COVER_TOLERANCE &&
    opening.max[0] >= center[0] + halfX - FRONT_OPENING_COVER_TOLERANCE
  if (!coversCompartment) return phaseOneCount
  return phaseOneCount - 1
}

async function inspectCompartments(
  shape: Shape3D,
  geometry: HolderGateGeometry,
  records: readonly FaceRecord[],
  failures: string[],
  context: OpenGridOpenConnectHolderQualityContext,
) {
  const { parameters, layout } = geometry
  const expectsFloor = parameters.bottomThickness > 0
  const sideCounts: number[] = []
  let floorCount = 0
  let compartmentCount = 0
  const centers = layout.compartmentCenters

  for (let start = 0; start < centers.length; start += QUALITY_BATCH_SIZE) {
    const batch = centers.slice(start, start + QUALITY_BATCH_SIZE)
    let topologyValidCount = 0
    batch.forEach((center, offset) => {
      const index = start + offset
      const sides = records.filter((record) =>
        isCompartmentSide(record, geometry, center),
      ).length
      const floors = records.filter((record) =>
        isCompartmentFloor(record, parameters, layout, center),
      ).length
      sideCounts.push(sides)
      floorCount += floors
      const sidesValid = sides === expectedSideCountFor(center, geometry)
      const floorsValid = floors === (expectsFloor ? 1 : 0)
      if (!sidesValid) failures.push(`compartment-side-count-${index}`)
      if (!floorsValid) failures.push(`compartment-floor-count-${index}`)
      if (sidesValid && floorsValid) topologyValidCount += 1
    })

    const middleZ =
      parameters.bottomThickness + parameters.compartmentHeight / 2
    const openProbe = volumeInOwnedProbes(
      shape,
      createOwnedShapes(batch, (center) =>
        centerProbe(center, middleZ - 0.05, middleZ + 0.05),
      ),
    )
    const compartmentsOpen = isEmpty(openProbe)
    if (!compartmentsOpen) failures.push(`compartment-open-batch-${start}`)

    const floorProbe = volumeInOwnedProbes(
      shape,
      createOwnedShapes(batch, (center) => floorProbeFor(center, parameters)),
    )
    const floorsCorrect = expectsFloor
      ? isMostlyFilled(floorProbe)
      : isEmpty(floorProbe)
    if (!floorsCorrect) {
      failures.push(
        `${expectsFloor ? 'bottom-thickness' : 'through-bottom'}-batch-${start}`,
      )
    }
    if (compartmentsOpen && floorsCorrect) {
      compartmentCount += topologyValidCount
    }
    await yieldAtQualityBoundary(context)
  }

  return {
    compartmentCount,
    compartmentSideCounts: sideCounts,
    compartmentFloorCount: floorCount,
  }
}

type TaperAxis = 'x' | 'y'

// The taper is probed along its more strongly tapered axis, which an enabled
// taper insets by at least the minimum.
function taperProbeAxisFor(
  taper: OpenGridOpenConnectHolderBottomTaper,
): TaperAxis {
  return taper.inset.x >= taper.inset.y ? 'x' : 'y'
}

// An axis-aligned probe spanning `along` on the probed axis and `across`
// either side of `center` on the other axis.
function axisProbe(
  axis: TaperAxis,
  center: number,
  across: number,
  along: [number, number],
  z: [number, number],
): Shape3D {
  if (axis === 'x') {
    return makeBox(
      [along[0], center - across, z[0]],
      [along[1], center + across, z[1]],
    )
  }
  return makeBox(
    [center - across, along[0], z[0]],
    [center + across, along[1], z[1]],
  )
}

function isFilledShare(probe: ProbeVolume): boolean {
  return (
    probe.expected > 0 &&
    probe.actual >= probe.expected * (1 - TAPER_PROBE_RELATIVE_TOLERANCE)
  )
}

function isEmptyShare(probe: ProbeVolume): boolean {
  return probe.actual <= probe.expected * TAPER_PROBE_RELATIVE_TOLERANCE
}

type FloorRingProbes = {
  inner: (center: OpenGridOpenConnectHolderPoint2D) => Shape3D
  outer: (center: OpenGridOpenConnectHolderPoint2D) => Shape3D
}

/**
 * How far across the probed axis the inner probe may reach and stay inside
 * the compartment where it ends, `clearance` inside the side at height `z`.
 * A rectangle side is straight; a circle or ellipse narrows towards the end
 * of its axis, so the probe takes a share of the section's width there.
 */
function innerProbeHalfWidthFor(
  parameters: OpenGridOpenConnectHolderParameters,
  layout: OpenGridOpenConnectHolderLayout,
  taper: OpenGridOpenConnectHolderBottomTaper,
  axis: TaperAxis,
  z: number,
): number {
  if (parameters.compartmentShape === 'rectangle') {
    return TAPER_PROBE_HALF_WIDTH
  }
  const other: TaperAxis = axis === 'x' ? 'y' : 'x'
  const inset = openGridOpenConnectHolderTaperInsetAt(
    taper,
    layout.bodyThickness,
    z,
  )
  const alongRadius = layout.compartmentEnvelope[axis] / 2 - inset[axis]
  const acrossRadius = layout.compartmentEnvelope[other] / 2 - inset[other]
  const end = (alongRadius - TAPER_PROBE_CLEARANCE) / alongRadius
  const sectionHalfWidth = acrossRadius * Math.sqrt(1 - end * end)
  return Math.min(
    TAPER_PROBE_HALF_WIDTH,
    sectionHalfWidth * TAPER_PROBE_CURVED_WIDTH_SHARE,
  )
}

/**
 * Probes just above the floor on the positive side of the probed axis. The
 * tapered side moves outward going up, so the inner probe ends just inside
 * it at the probe bottom and the outer one starts just outside it at the
 * probe top. The outer probe reaches only a probe depth into the wall, so a
 * front corner fillet cannot clip it, and a curved side narrows the inner
 * probe to the section's width where it ends. A missing or wrong taper
 * leaves material inside or a gap outside.
 */
function floorRingProbesFor(
  { parameters, layout }: HolderGateGeometry,
  taper: OpenGridOpenConnectHolderBottomTaper,
): FloorRingProbes {
  const axis = taperProbeAxisFor(taper)
  const topHalf = layout.compartmentEnvelope[axis] / 2
  const edgeAt = (z: number) =>
    topHalf -
    openGridOpenConnectHolderTaperInsetAt(taper, layout.bodyThickness, z)[axis]
  const lowZ = parameters.bottomThickness + TAPER_PROBE_FLOOR_GAP
  const height = Math.min(
    TAPER_PROBE_MAX_HEIGHT,
    parameters.compartmentHeight / 10,
    TAPER_PROBE_MAX_FACE_SHIFT / taper.slope[axis],
  )
  const z: [number, number] = [lowZ, lowZ + height]
  const lowEdge = edgeAt(z[0])
  const highEdge = edgeAt(z[1])
  const clearance = TAPER_PROBE_CLEARANCE
  const innerHalfWidth = innerProbeHalfWidthFor(
    parameters,
    layout,
    taper,
    axis,
    z[0],
  )
  const along = (center: OpenGridOpenConnectHolderPoint2D) =>
    axis === 'x' ? center[0] : center[1]
  const across = (center: OpenGridOpenConnectHolderPoint2D) =>
    axis === 'x' ? center[1] : center[0]
  return {
    inner: (center) =>
      axisProbe(
        axis,
        across(center),
        innerHalfWidth,
        [
          along(center) + lowEdge - clearance - TAPER_PROBE_DEPTH,
          along(center) + lowEdge - clearance,
        ],
        z,
      ),
    outer: (center) =>
      axisProbe(
        axis,
        across(center),
        TAPER_PROBE_HALF_WIDTH,
        [
          along(center) + highEdge + clearance,
          along(center) +
            Math.min(
              highEdge + clearance + TAPER_PROBE_DEPTH,
              lowEdge + parameters.wallThickness - clearance,
            ),
        ],
        z,
      ),
  }
}

/**
 * A probe just outside the `body` taper's outer face near the underside:
 * the left side at mid-depth, or the front face at mid-width when the depth
 * tapers more. The face moves outward going up, so the probe ends just
 * outside it at the probe top; it stays inside the untapered box, so an
 * untapered outer face would fill it.
 */
function bodyOutlineProbeFor(
  layout: OpenGridOpenConnectHolderLayout,
  taper: OpenGridOpenConnectHolderBottomTaper,
): Shape3D {
  const axis = taperProbeAxisFor(taper)
  const z = BODY_OUTLINE_PROBE_Z
  const clearance = TAPER_PROBE_CLEARANCE
  const inset = openGridOpenConnectHolderTaperInsetAt(
    taper,
    layout.bodyThickness,
    z[1],
  )[axis]
  const depth = Math.min(TAPER_PROBE_DEPTH, inset - 2 * clearance)
  if (axis === 'x') {
    const face = -layout.bodyWidth / 2 + inset
    return axisProbe(
      'x',
      -layout.bodyDepth / 2,
      BODY_OUTLINE_PROBE_HALF_WIDTH,
      [face - clearance - depth, face - clearance],
      z,
    )
  }
  const face = -layout.bodyDepth + inset
  return axisProbe(
    'y',
    0,
    BODY_OUTLINE_PROBE_HALF_WIDTH,
    [face - clearance - depth, face - clearance],
    z,
  )
}

/** Probes the tapered floor ring of every compartment and the body outline. */
async function inspectBottomTaper(
  shape: Shape3D,
  geometry: HolderGateGeometry,
  taper: OpenGridOpenConnectHolderBottomTaper,
  failures: string[],
  context: OpenGridOpenConnectHolderQualityContext,
): Promise<OpenGridOpenConnectHolderBottomTaperChecks> {
  const probes = floorRingProbesFor(geometry, taper)
  const centers = geometry.layout.compartmentCenters
  let floorOpen = true
  let floorRing = true
  for (let start = 0; start < centers.length; start += QUALITY_BATCH_SIZE) {
    const batch = centers.slice(start, start + QUALITY_BATCH_SIZE)
    const inner = volumeInOwnedProbes(
      shape,
      createOwnedShapes(batch, probes.inner),
    )
    if (!isEmptyShare(inner)) {
      floorOpen = false
      failures.push(`bottom-taper-floor-open-batch-${start}`)
    }
    const outer = volumeInOwnedProbes(
      shape,
      createOwnedShapes(batch, probes.outer),
    )
    if (!isFilledShare(outer)) {
      floorRing = false
      failures.push(`bottom-taper-floor-ring-batch-${start}`)
    }
    await yieldAtQualityBoundary(context)
  }
  if (taper.mode !== 'body') return { floorOpen, floorRing, bodyOutline: null }
  const outline = volumeInOwnedProbes(shape, [
    bodyOutlineProbeFor(geometry.layout, taper),
  ])
  const bodyOutline = isEmptyShare(outline)
  if (!bodyOutline) failures.push('bottom-taper-body-outline')
  await yieldAtQualityBoundary(context)
  return { floorOpen, floorRing, bodyOutline }
}

type ProbeBox = {
  min: OpenGridOpenConnectHolderPoint3D
  max: OpenGridOpenConnectHolderPoint3D
}

function probeBox(
  x: [number, number],
  y: [number, number],
  z: [number, number],
): ProbeBox {
  return { min: [x[0], y[0], z[0]], max: [x[1], y[1], z[1]] }
}

function makeProbeBox(box: ProbeBox): Shape3D {
  return makeBox(box.min, box.max)
}

function probeVolumeFor(
  shape: Shape3D,
  boxes: readonly ProbeBox[],
  makeProbe: (box: ProbeBox) => Shape3D = makeProbeBox,
): ProbeVolume {
  return volumeInOwnedProbes(shape, createOwnedShapes(boxes, makeProbe))
}

/**
 * Front-wall probes follow the front face. A `body` taper slants it back
 * toward the underside and narrows it, so each probe is sheared by the face
 * inset at its bottom and top and kept on the flat part of the face between
 * the slanted fillets at each height; otherwise the front face is vertical
 * and a box fits.
 */
function frontWallProbeMakerFor({
  parameters,
  layout,
  taper,
}: HolderGateGeometry): (box: ProbeBox) => Shape3D {
  if (taper?.mode !== 'body') return makeProbeBox
  const insetAt = (z: number) =>
    openGridOpenConnectHolderTaperInsetAt(taper, layout.bodyThickness, z)
  const filletReach =
    parameters.frontCornerRadius * Math.hypot(1, taper.slope.x)
  // The flat part of the narrowed front face at height `z`, centred on X = 0.
  const flatHalfWidthAt = (z: number) =>
    layout.bodyWidth / 2 - insetAt(z).x - filletReach - TAPER_PROBE_CLEARANCE
  return (box) =>
    makeHolderRectangleStack(
      [box.min[2], box.max[2]].map((z) => {
        const flatHalfWidth = flatHalfWidthAt(z)
        return {
          z,
          min: [
            Math.max(box.min[0], -flatHalfWidth),
            box.min[1] + insetAt(z).y,
          ],
          max: [Math.min(box.max[0], flatHalfWidth), box.max[1] + insetAt(z).y],
        }
      }),
    )
}

/**
 * Probes the front wall across and beside an enabled opening, and the wall
 * behind the front row across the cut width. The print frame equals the flat
 * build frame for the body.
 */
function inspectFrontOpening(
  shape: Shape3D,
  geometry: HolderGateGeometry,
  opening: OpenGridOpenConnectHolderFrontOpening,
  failures: string[],
): OpenGridOpenConnectHolderFrontOpeningChecks {
  const { parameters, layout } = geometry
  const frontWallProbe = frontWallProbeMakerFor(geometry)
  const inset = FRONT_OPENING_PROBE_INSET
  const wall = parameters.wallThickness
  const cutX: [number, number] = [
    opening.min[0] + inset,
    opening.max[0] - inset,
  ]
  const frontWallY: [number, number] = [
    -layout.bodyDepth + inset,
    -layout.bodyDepth + wall - inset,
  ]
  const frontRowRearY = -layout.bodyDepth + wall + layout.compartmentEnvelope.y
  const behindFrontRowY: [number, number] = [
    frontRowRearY + inset,
    frontRowRearY + wall - inset,
  ]
  const openZ: [number, number] = [
    opening.min[2] + inset,
    opening.max[2] - inset,
  ]
  const marginZ: [number, number] = [inset, opening.min[2] - inset]
  const sideStart = opening.max[0] + FRONT_OPENING_SIDE_PROBE_START
  const sideEnd = opening.max[0] + FRONT_OPENING_SIDE_PROBE_END

  const checks: OpenGridOpenConnectHolderFrontOpeningChecks = {
    cut: isEmpty(
      probeVolumeFor(
        shape,
        [probeBox(cutX, frontWallY, openZ)],
        frontWallProbe,
      ),
    ),
    bottomMargin: isFilled(
      probeVolumeFor(
        shape,
        [probeBox(cutX, frontWallY, marginZ)],
        frontWallProbe,
      ),
    ),
    sideMargins: isFilled(
      probeVolumeFor(
        shape,
        [
          probeBox([sideStart, sideEnd], frontWallY, openZ),
          probeBox([-sideEnd, -sideStart], frontWallY, openZ),
        ],
        frontWallProbe,
      ),
    ),
    rearRowsClosed: isFilled(
      probeVolumeFor(shape, [probeBox(cutX, behindFrontRowY, openZ)]),
    ),
  }
  if (!checks.cut) failures.push('front-opening-cut')
  if (!checks.bottomMargin) failures.push('front-opening-bottom-margin')
  if (!checks.sideMargins) failures.push('front-opening-side-margin')
  if (!checks.rearRowsClosed) failures.push('front-opening-rear-rows-closed')
  return checks
}

function printFrameShapeFor(
  installed: Shape3D,
  parameters: OpenGridOpenConnectHolderParameters,
  layout: OpenGridOpenConnectHolderLayout,
): Shape3D {
  return openConnectWallBodyOrientForPrint(installed, layout, parameters)
}

function skinProbeFor(origin: OpenGridOpenConnectHolderPoint3D): Shape3D {
  const separation =
    OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION.minimumInterfaceSeparation
  return makeBox(
    [
      origin[0] - SKIN_PROBE_HALF_SIZE,
      SKIN_PROBE_INSET,
      origin[2] - SKIN_PROBE_HALF_SIZE,
    ],
    [
      origin[0] + SKIN_PROBE_HALF_SIZE,
      separation - SKIN_PROBE_INSET,
      origin[2] + SKIN_PROBE_HALF_SIZE,
    ],
  )
}

function isStaleGeneration(error: unknown): boolean {
  return error instanceof Error && error.message === 'STALE_GENERATION'
}

async function inspectLockedSlots(
  shape: Shape3D,
  parameters: OpenGridOpenConnectHolderParameters,
  layout: OpenGridOpenConnectHolderLayout,
  lockedSlot: Shape3D,
  failures: string[],
  context: OpenGridOpenConnectHolderQualityContext,
) {
  const origins = openGridOpenConnectHolderSlotOriginsFor(parameters)
  const residualVolumes: number[] = []
  let slotCount = 0
  let separationSkinCount = 0

  for (let start = 0; start < origins.length; start += QUALITY_BATCH_SIZE) {
    assertGenerationCurrent(context)
    const batch = origins.slice(start, start + QUALITY_BATCH_SIZE)
    try {
      const cutters = createOwnedShapes(batch, (origin) =>
        printFrameShapeFor(
          placeOpenGridOpenConnectShelfLockedSlot(lockedSlot, origin),
          parameters,
          layout,
        ),
      )
      const residual = volumeInOwnedProbes(shape, cutters).actual
      residualVolumes.push(...batch.map(() => residual))
      if (residual <= SLOT_RESIDUAL_VOLUME_TOLERANCE) {
        slotCount += batch.length
      } else {
        failures.push(`locked-slot-batch-${start}`)
      }
    } catch (error) {
      if (isStaleGeneration(error)) throw error
      residualVolumes.push(...batch.map(() => Number.POSITIVE_INFINITY))
      failures.push(`locked-slot-batch-${start}`)
    }

    try {
      const coverage = volumeInOwnedProbes(
        shape,
        createOwnedShapes(batch, (origin) =>
          printFrameShapeFor(skinProbeFor(origin), parameters, layout),
        ),
      )
      if (coverage.expected - coverage.actual <= PROBE_VOLUME_TOLERANCE) {
        separationSkinCount += batch.length
      } else {
        failures.push(`separation-skin-batch-${start}`)
      }
    } catch (error) {
      if (isStaleGeneration(error)) throw error
      failures.push(`separation-skin-batch-${start}`)
    }
    await yieldAtQualityBoundary(context)
  }

  return { residualVolumes, slotCount, separationSkinCount }
}

// A wall-face candidate faces away from the user, never upward (the
// plate's top face also faces back once tilted and shares the rear-most
// edge), and spans nearly the whole plate width.
function isWallFaceCandidate(
  record: FaceRecord,
  layout: OpenGridOpenConnectHolderLayout,
): boolean {
  if (!record.normal) return false
  if (record.normal[1] <= WALL_FACE_MIN_NORMAL_Y) return false
  if (record.normal[2] > WALL_FACE_MAX_NORMAL_Z) return false
  const span = record.max[0] - record.min[0]
  return span >= layout.rearInterfaceWidth * WALL_FACE_MIN_WIDTH_RATIO
}

// The plate's wall-facing face: the rear-most wall-face candidate.
function wallFaceNormalFor(
  records: readonly FaceRecord[],
  layout: OpenGridOpenConnectHolderLayout,
): OpenGridOpenConnectHolderPoint3D | null {
  let wallFace: FaceRecord | null = null
  for (const record of records) {
    if (!isWallFaceCandidate(record, layout)) continue
    if (!wallFace || record.max[1] > wallFace.max[1]) wallFace = record
  }
  return wallFace?.normal ?? null
}

// In print the wall-facing normal must lean back by exactly the tilt angle.
function isWallParallelInterface(
  normal: OpenGridOpenConnectHolderPoint3D | null,
  tiltAngle: number,
): boolean {
  if (!normal) return false
  const radians = (tiltAngle * Math.PI) / 180
  const alignment =
    normal[1] * Math.cos(radians) - normal[2] * Math.sin(radians)
  return Math.abs(normal[0]) <= 0.01 && Math.abs(alignment - 1) <= 0.01
}

function isTileMultiple(width: number): boolean {
  const pitch = OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION.gridPitch
  const tiles = Math.round(width / pitch)
  return tiles >= 1 && closeEnough(width, tiles * pitch, BOUNDS_TOLERANCE)
}

function invalidBRepReport(
  parameters: OpenGridOpenConnectHolderParameters,
  bounds: ModelBounds,
): OpenGridOpenConnectHolderQualityReport {
  return {
    passed: false,
    failures: ['invalid-brep'],
    validBRep: false,
    volume: 0,
    solidCount: 0,
    bounds,
    compartmentCount: 0,
    compartmentSideCounts: [],
    compartmentFloorCount: 0,
    slotCount: 0,
    slotResidualVolumes: [],
    separationSkinCount: 0,
    minimumSlotSkin: openGridOpenConnectHolderSlotSkinFor(parameters),
    interfacePlaneParallelToWall: false,
    outerWidth: bounds.max[0] - bounds.min[0],
    outerWidthIsTileMultiple: false,
    printUndersideAtZero: false,
    frontOpening: null,
    bottomTaper: null,
    wallFaceNormal: null,
  }
}

export async function inspectOpenGridOpenConnectHolderShapeQuality(
  shape: Shape3D,
  parameters: OpenGridOpenConnectHolderParameters,
  mesh: MeshLike,
  lockedSlot: Shape3D,
  context: OpenGridOpenConnectHolderQualityContext = {},
): Promise<OpenGridOpenConnectHolderQualityReport> {
  assertGenerationCurrent(context)
  getOC().BRepTools.Clean(shape.wrapped, true)
  const actualBounds = boundsOf(shape)
  if (!isBRepValid(shape)) return invalidBRepReport(parameters, actualBounds)
  await yieldAtQualityBoundary(context)

  const layout = openGridOpenConnectHolderLayoutFor(parameters)
  const geometry: HolderGateGeometry = {
    parameters,
    layout,
    opening: openGridOpenConnectHolderFrontOpeningFor(parameters),
    taper: openGridOpenConnectHolderBottomTaperFor(parameters),
  }
  const failures: string[] = []
  const expectedBounds = boundsForOpenGridOpenConnectHolder(parameters)
  if (!boundsMatch(actualBounds, expectedBounds)) failures.push('shape-bounds')
  const meshBounds: ModelBounds = {
    min: [...mesh.bounds.min] as OpenGridOpenConnectHolderPoint3D,
    max: [...mesh.bounds.max] as OpenGridOpenConnectHolderPoint3D,
  }
  if (!boundsMatch(meshBounds, expectedBounds)) failures.push('mesh-bounds')

  const volume = measureVolume(shape)
  if (!(volume > 0)) failures.push('positive-volume')
  const solidCount = countSolids(shape)
  if (solidCount !== 1) failures.push('single-solid')

  const records = await faceRecordsFor(shape, context)
  const compartments = await inspectCompartments(
    shape,
    geometry,
    records,
    failures,
    context,
  )
  if (compartments.compartmentCount !== layout.compartmentCenters.length) {
    failures.push('compartment-count')
  }

  let bottomTaper: OpenGridOpenConnectHolderBottomTaperChecks | null = null
  if (geometry.taper) {
    bottomTaper = await inspectBottomTaper(
      shape,
      geometry,
      geometry.taper,
      failures,
      context,
    )
  }

  let frontOpening: OpenGridOpenConnectHolderFrontOpeningChecks | null = null
  if (geometry.opening) {
    frontOpening = inspectFrontOpening(
      shape,
      geometry,
      geometry.opening,
      failures,
    )
    await yieldAtQualityBoundary(context)
  }

  const wallFaceNormal = wallFaceNormalFor(records, layout)
  const interfacePlaneParallelToWall = isWallParallelInterface(
    wallFaceNormal,
    parameters.tiltAngle,
  )
  if (!interfacePlaneParallelToWall) failures.push('wall-parallel-interface')

  const slots = await inspectLockedSlots(
    shape,
    parameters,
    layout,
    lockedSlot,
    failures,
    context,
  )
  const expectedSlotCount = layout.connectorColumns * layout.connectorRows
  if (slots.slotCount !== expectedSlotCount) failures.push('receptacle-count')

  const minimumSlotSkin = openGridOpenConnectHolderSlotSkinFor(parameters)
  if (
    minimumSlotSkin <
    OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION.minimumInterfaceSeparation
  ) {
    failures.push('slot-skin')
  }

  const outerWidth = actualBounds.max[0] - actualBounds.min[0]
  const outerWidthIsTileMultiple = isTileMultiple(outerWidth)
  if (parameters.widthMode === 'tile-multiple' && !outerWidthIsTileMultiple) {
    failures.push('tile-multiple-width')
  }

  const printUndersideAtZero = closeEnough(
    actualBounds.min[2],
    0,
    UNDERSIDE_TOLERANCE,
  )
  if (!printUndersideAtZero) failures.push('print-underside')

  return {
    passed: failures.length === 0,
    failures,
    validBRep: true,
    volume,
    solidCount,
    bounds: actualBounds,
    ...compartments,
    slotCount: slots.slotCount,
    slotResidualVolumes: slots.residualVolumes,
    separationSkinCount: slots.separationSkinCount,
    minimumSlotSkin,
    interfacePlaneParallelToWall,
    outerWidth,
    outerWidthIsTileMultiple,
    printUndersideAtZero,
    frontOpening,
    bottomTaper,
    wallFaceNormal,
  }
}

export async function assertOpenGridOpenConnectHolderShapeQuality(
  shape: Shape3D,
  parameters: OpenGridOpenConnectHolderParameters,
  mesh: MeshLike,
  lockedSlot: Shape3D,
  context: OpenGridOpenConnectHolderQualityContext = {},
): Promise<void> {
  const report = await inspectOpenGridOpenConnectHolderShapeQuality(
    shape,
    parameters,
    mesh,
    lockedSlot,
    context,
  )
  if (!report.passed) {
    throw new Error(
      `OPENGRID_OPENCONNECT_HOLDER_QUALITY_FAILED:${report.failures.join(',')}`,
    )
  }
}
