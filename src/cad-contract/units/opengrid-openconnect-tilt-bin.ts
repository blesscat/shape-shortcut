import { OPENCONNECT_ALIGNMENT_DEFAULTS } from './openconnect-alignment'
import {
  openConnectWallBodyBoundsForPoints,
  openConnectWallBodySlotOriginsFor,
  type OpenConnectWallBodyPoint3D,
} from './openconnect-wall-body'
import { OPENGRID_GRID_CONFIGURATION } from './opengrid-grid'

export type OpenGridOpenConnectTiltBinPart =
  'assembly' | 'backplate' | 'housing' | 'bin'

export type OpenGridOpenConnectTiltBinAssemblyPose =
  'closed' | 'slid' | 'tilted'

export type OpenGridOpenConnectTiltBinTopSurface = 'flat' | 'opengrid-lite'

export type OpenGridOpenConnectTiltBinDirection =
  'down' | 'left' | 'right' | 'up'

export type OpenGridOpenConnectTiltBinEntrySide = 'left' | 'right'

export type OpenGridOpenConnectTiltBinParameterKey =
  | 'part'
  | 'assemblyPose'
  | 'cols'
  | 'rows'
  | 'depth'
  | 'wallThickness'
  | 'clearance'
  | 'tiltAngle'
  | 'topSurface'
  | 'openConnectDirection'

export type OpenGridOpenConnectTiltBinParameters = {
  part: OpenGridOpenConnectTiltBinPart
  assemblyPose: OpenGridOpenConnectTiltBinAssemblyPose
  cols: number
  rows: number
  depth: number
  wallThickness: number
  clearance: number
  tiltAngle: number
  topSurface: OpenGridOpenConnectTiltBinTopSurface
  openConnectDirection: OpenGridOpenConnectTiltBinDirection
}

export type OpenGridOpenConnectTiltBinValidationIssue = {
  field: OpenGridOpenConnectTiltBinParameterKey | 'parameters'
  messageId: string
}

export type OpenGridOpenConnectTiltBinValidation =
  | { valid: true; value: OpenGridOpenConnectTiltBinParameters }
  | { valid: false; issues: OpenGridOpenConnectTiltBinValidationIssue[] }

export type OpenGridOpenConnectTiltBinPoint3D = OpenConnectWallBodyPoint3D

export type OpenGridOpenConnectTiltBinBounds = {
  min: OpenGridOpenConnectTiltBinPoint3D
  max: OpenGridOpenConnectTiltBinPoint3D
}

export const OPENGRID_OPENCONNECT_TILT_BIN_PARTS = [
  'assembly',
  'backplate',
  'housing',
  'bin',
] as const satisfies readonly OpenGridOpenConnectTiltBinPart[]

export const OPENGRID_OPENCONNECT_TILT_BIN_ASSEMBLY_POSES = [
  'closed',
  'slid',
  'tilted',
] as const satisfies readonly OpenGridOpenConnectTiltBinAssemblyPose[]

export const OPENGRID_OPENCONNECT_TILT_BIN_TOP_SURFACES = [
  'flat',
  'opengrid-lite',
] as const satisfies readonly OpenGridOpenConnectTiltBinTopSurface[]

export const OPENGRID_OPENCONNECT_TILT_BIN_DIRECTIONS = [
  'down',
  'left',
  'right',
  'up',
] as const satisfies readonly OpenGridOpenConnectTiltBinDirection[]

/**
 * Fixed dimensions of the tilt bin. Tooth, detent, pin, track, rail, and bump
 * sizes are configuration constants, not parameters: they are tuned after the
 * first physical print by editing this object.
 */
export const OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION = {
  gridPitch: OPENGRID_GRID_CONFIGURATION.fullPitch,
  rearThickness: 3.2,
  fusionOverlap: 0.05,
  minimumInterfaceSeparation: 0.5,
  cols: { min: 2, max: 4, default: 2 },
  rows: { min: 2, max: 3, default: 2 },
  depth: { min: 40, max: 100, step: 5, default: 60 },
  wallThickness: { min: 2.0, max: 3.0, step: 0.1, default: 2.4 },
  clearance: { min: 0.15, max: 0.6, step: 0.05, default: 0.3 },
  tiltAngle: { min: 30, max: 45, step: 1, default: 40 },
  defaultPart: 'assembly' as OpenGridOpenConnectTiltBinPart,
  defaultAssemblyPose: 'closed' as OpenGridOpenConnectTiltBinAssemblyPose,
  defaultTopSurface: 'opengrid-lite' as OpenGridOpenConnectTiltBinTopSurface,
  defaultDirection: 'down' as OpenGridOpenConnectTiltBinDirection,
  liteTopThickness: 4.0,
  rail: { neckWidth: 6.0, height: 2.0, flankAngleDegrees: 50 },
  gableAngleDegrees: 50,
  snapDetent: {
    baseRadius: 1.1,
    interference: 0.15,
    bumpHalfAngleDegrees: 50,
    dimpleHalfAngleDegrees: 40,
    entryInset: 8,
    edgeRowInset: 14,
  },
  // The pivot is the front pin; the stop pin sits `stopSpacing` behind it.
  pins: {
    pivotOffset: 14,
    stopSpacing: 10,
    axisHeight: 4.5,
    baseDiameter: 3.4,
    halfAngleDegrees: 50,
    // Projection from the bin face; a centred pin enters the track 1.2 − c.
    height: 1.2,
    thickenedWall: 2.0,
  },
  track: { flatBottom: 1.0, depth: 1.2, flankAngleDegrees: 50 },
  frontMaterial: 4,
  liftOverToothHeight: 0.45,
  liftOverToothFlat: 0.6,
  closedDetentHeight: 0.2,
  closedDetentFlat: 0.6,
  rampAngleDegrees: 40,
  floorReliefBehindPivot: 2,
  bin: {
    wallThickness: 1.2,
    floorThickness: 1.2,
    scoopRadius: 9,
    rearRelief: { drop: 2.5, length: 14 },
  },
  minimumCeilingMargin: 0.1,
  minimumTrackBackWall: 0.8,
  minimumRailTipDepth: 0.1,
  minimumBinToRailClearance: 0.25,
  minimumGableTrackSeparation: 2.0,
  boundsTolerance: 0.12,
} as const

type WithNumbers<T> = T extends number
  ? number
  : T extends string
    ? T
    : { readonly [Key in keyof T]: WithNumbers<T[Key]> }

/** The configuration shape, with every dimension open to any number. */
export type OpenGridOpenConnectTiltBinConfiguration = WithNumbers<
  typeof OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION
>

export const OPENGRID_OPENCONNECT_TILT_BIN_DEFAULT_PARAMETERS: OpenGridOpenConnectTiltBinParameters =
  {
    part: OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION.defaultPart,
    assemblyPose:
      OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION.defaultAssemblyPose,
    cols: OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION.cols.default,
    rows: OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION.rows.default,
    depth: OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION.depth.default,
    wallThickness:
      OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION.wallThickness.default,
    clearance: OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION.clearance.default,
    tiltAngle: OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION.tiltAngle.default,
    topSurface: OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION.defaultTopSurface,
    openConnectDirection:
      OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION.defaultDirection,
  }

/** Every flat model parameter, in panel and persistence order. */
export const OPENGRID_OPENCONNECT_TILT_BIN_PARAMETER_KEYS: readonly OpenGridOpenConnectTiltBinParameterKey[] =
  [
    'part',
    'assemblyPose',
    'cols',
    'rows',
    'depth',
    'wallThickness',
    'clearance',
    'tiltAngle',
    'topSurface',
    'openConnectDirection',
  ]

const PARAMETER_KEYS = OPENGRID_OPENCONNECT_TILT_BIN_PARAMETER_KEYS

const STEP_TOLERANCE = 1e-6
const FLOOR_TOLERANCE = 1e-9

const SLOT_ROTATION_DEGREES: Record<
  OpenGridOpenConnectTiltBinDirection,
  number
> = { down: 0, left: 90, up: 180, right: 270 }

function radians(degrees: number): number {
  return (degrees * Math.PI) / 180
}

/** Rotation of every slot about the plate normal for a direction. */
export function openGridOpenConnectTiltBinSlotRotationDegreesFor(
  direction: OpenGridOpenConnectTiltBinDirection,
): number {
  return SLOT_ROTATION_DEGREES[direction]
}

/**
 * The housing enters from the side whose rail end lies flush on the bed in the
 * backplate print: the left end for `left`, otherwise the right end.
 */
export function openGridOpenConnectTiltBinEntrySideFor(
  direction: OpenGridOpenConnectTiltBinDirection,
): OpenGridOpenConnectTiltBinEntrySide {
  return direction === 'left' ? 'left' : 'right'
}

// Rise above its closed height, less its own drop below the full bin height,
// of a top-edge point `behind` the pivot and `above` it, maximised on [0, θm].
function maximumPointRise(
  behind: number,
  above: number,
  lowered: number,
  limit: number,
): number {
  const rise = (angle: number) =>
    behind * Math.sin(angle) - above * (1 - Math.cos(angle)) - lowered
  const peak = Math.atan2(Math.max(0, behind), above)
  return rise(Math.min(peak, limit))
}

/**
 * Largest top-edge rise of the tilting bin into its `2c` ceiling gap. The top
 * edge is lowered by the rear relief ramp, so it is piecewise linear and its
 * rise peaks at a vertex: the rear-top corner or the ramp end. Points in front
 * of the pivot only descend.
 */
export function openGridOpenConnectTiltBinMaximumCornerRise(
  pivotOffset: number,
  heightAbovePivot: number,
  tiltAngleDegrees: number,
  rearRelief: { drop: number; length: number } = { drop: 0, length: 0 },
): number {
  const limit = radians(tiltAngleDegrees)
  const corner = maximumPointRise(
    pivotOffset,
    heightAbovePivot - rearRelief.drop,
    rearRelief.drop,
    limit,
  )
  const rampEnd = maximumPointRise(
    pivotOffset - rearRelief.length,
    heightAbovePivot,
    0,
    limit,
  )
  return Math.max(0, corner, rampEnd)
}

export type OpenGridOpenConnectTiltBinLayout = {
  W: number
  H: number
  D: number
  t: number
  c: number
  g: number
  topThickness: number
  Wi: number
  Hi: number
  Wb: number
  Hb: number
  binBottomGap: number
  Dh: number
  housingDepth: number
  slideTravel: number
  pinAxisHeight: number
  heightAbovePivot: number
  pivotOffset: number
  entrySide: OpenGridOpenConnectTiltBinEntrySide
  entrySign: 1 | -1
  slotRotationDegrees: number
  rail: {
    count: number
    centersZ: number[]
    tipWidth: number
    stopX: number
    entryX: number
    endArea: number
  }
  groove: {
    opening: number
    interiorWidth: number
    reliefRise: number
    railTipDepthBelowInterior: number
    binToRailClearance: number
    flankNormalClearance: number
  }
  detent: {
    x: number
    centersZ: number[]
    bumpHeight: number
    bumpTipRadius: number
    dimpleMouthRadius: number
    dimpleDepth: number
  }
  track: {
    halfWidth: number
    backWall: number
    arcTop: number
    highestPoint: number
  }
  pin: {
    height: number
    tipRadius: number
    /** Distances from the bin rear face: the stop pin, then the pivot pin. */
    offsets: number[]
    stopOffset: number
  }
  /** Stations along the side-wall track, as `u` from the interior back face. */
  stations: {
    rearCap: number
    closedDetentStart: number
    pocket: number
    toothStart: number
    toothEnd: number
    floorReliefStart: number
    arcEnd: { u: number; z: number }
  }
  lite: {
    cellRows: number
    cellCount: number
    frontStrip: number
  }
  ceiling: {
    maximumRise: number
    margin: number
  }
  gableTrackSeparation: number
  keepOut: { drop: number; reach: number }
}

// Whole back-aligned Lite cells and the solid strip in front of them; a flat
// top has neither.
function liteLayoutFor(
  parameters: OpenGridOpenConnectTiltBinParameters,
  housingDepth: number,
  pitch: number,
): OpenGridOpenConnectTiltBinLayout['lite'] {
  if (parameters.topSurface !== 'opengrid-lite') {
    return { cellRows: 0, cellCount: 0, frontStrip: 0 }
  }
  const cellRows = Math.floor(housingDepth / pitch + FLOOR_TOLERANCE)
  return {
    cellRows,
    cellCount: cellRows * parameters.cols,
    frontStrip: housingDepth - cellRows * pitch,
  }
}

function railCentersFor(rows: number, gridPitch: number): number[] {
  const height = rows * gridPitch
  if (rows === 2) return [height / 2]
  return [height / 2 - gridPitch / 2, height / 2 + gridPitch / 2]
}

/** Derived geometry for already range-checked parameters. */
export function openGridOpenConnectTiltBinLayoutForUnchecked(
  parameters: OpenGridOpenConnectTiltBinParameters,
  configuration: OpenGridOpenConnectTiltBinConfiguration = OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION,
): OpenGridOpenConnectTiltBinLayout {
  const pitch = configuration.gridPitch
  const W = pitch * parameters.cols
  const H = pitch * parameters.rows
  const D = parameters.depth
  const t = parameters.wallThickness
  const c = parameters.clearance
  const g = c
  const topThickness =
    parameters.topSurface === 'flat' ? t : configuration.liteTopThickness
  const Wi = W - 2 * t
  const Hi = H - t - topThickness
  const Wb = Wi - 2 * c
  const Hb = Hi - 4 * c
  const binBottomGap = 2 * c
  const Dh = D + c
  const housingDepth = t + c + D
  const pins = configuration.pins
  const pivotOffset = pins.pivotOffset
  const stopOffset = pivotOffset - pins.stopSpacing
  const slideTravel = D - configuration.frontMaterial - pivotOffset
  const pinAxisHeight = t + binBottomGap + pins.axisHeight
  const heightAbovePivot = Hb - pins.axisHeight
  const entrySide = openGridOpenConnectTiltBinEntrySideFor(
    parameters.openConnectDirection,
  )
  const entrySign = entrySide === 'right' ? 1 : -1

  const alpha = radians(configuration.rail.flankAngleDegrees)
  const beta = radians(configuration.gableAngleDegrees)
  const railNeck = configuration.rail.neckWidth
  const railHeight = configuration.rail.height
  const tipWidth = railNeck + 2 * railHeight * Math.tan(alpha)
  const centersZ = railCentersFor(parameters.rows, pitch)
  const opening = railNeck + 2 * g * Math.tan(alpha) + (2 * c) / Math.cos(alpha)
  const interiorWidth = opening + 2 * t * Math.tan(alpha)
  const reliefRise = (interiorWidth / 2) * Math.tan(beta)

  const detent = configuration.snapDetent
  const bumpHeight = c + detent.interference
  const bumpTipRadius =
    detent.baseRadius -
    bumpHeight * Math.tan(radians(detent.bumpHalfAngleDegrees))
  const dimpleMouthRadius =
    detent.baseRadius -
    c * Math.tan(radians(detent.bumpHalfAngleDegrees)) +
    detent.interference
  const dimpleDepth =
    dimpleMouthRadius / Math.tan(radians(detent.dimpleHalfAngleDegrees))

  const track = configuration.track
  const trackHalfWidth =
    (track.flatBottom +
      2 * track.depth * Math.tan(radians(track.flankAngleDegrees))) /
    2
  const arcTop =
    pinAxisHeight + pins.stopSpacing * Math.sin(radians(parameters.tiltAngle))
  const highestTrackPoint = arcTop + trackHalfWidth
  const lowestRelief = centersZ[0]! - interiorWidth / 2

  const maximumRise = openGridOpenConnectTiltBinMaximumCornerRise(
    pivotOffset,
    heightAbovePivot,
    parameters.tiltAngle,
    configuration.bin.rearRelief,
  )
  const tilt = radians(parameters.tiltAngle)
  const pocket = Dh - configuration.frontMaterial
  const pinBaseRadius = pins.baseDiameter / 2
  const rampRun = (height: number) =>
    height / Math.tan(radians(configuration.rampAngleDegrees))
  const toothStart = pocket + pinBaseRadius
  const closedDetentStart = c + stopOffset + pinBaseRadius

  return {
    W,
    H,
    D,
    t,
    c,
    g,
    topThickness,
    Wi,
    Hi,
    Wb,
    Hb,
    binBottomGap,
    Dh,
    housingDepth,
    slideTravel,
    pinAxisHeight,
    heightAbovePivot,
    pivotOffset,
    entrySide,
    entrySign,
    slotRotationDegrees: openGridOpenConnectTiltBinSlotRotationDegreesFor(
      parameters.openConnectDirection,
    ),
    rail: {
      count: centersZ.length,
      centersZ,
      tipWidth,
      stopX: -entrySign * (W / 2 - t),
      entryX: entrySign * (W / 2),
      endArea: ((railNeck + tipWidth) / 2) * railHeight,
    },
    groove: {
      opening,
      interiorWidth,
      reliefRise,
      railTipDepthBelowInterior: t - (railHeight - g),
      binToRailClearance: t + c - (railHeight - c),
      flankNormalClearance: c,
    },
    detent: {
      x: entrySign * (W / 2 - detent.entryInset),
      centersZ: [detent.edgeRowInset, H - detent.edgeRowInset],
      bumpHeight,
      bumpTipRadius,
      dimpleMouthRadius,
      dimpleDepth,
    },
    track: {
      halfWidth: trackHalfWidth,
      backWall: t - track.depth,
      arcTop,
      highestPoint: highestTrackPoint,
    },
    pin: {
      height: pins.height,
      tipRadius:
        pins.baseDiameter / 2 -
        pins.height * Math.tan(radians(pins.halfAngleDegrees)),
      offsets: [stopOffset, pivotOffset],
      stopOffset,
    },
    stations: {
      rearCap: c + stopOffset,
      closedDetentStart,
      pocket,
      toothStart,
      toothEnd:
        toothStart +
        2 * rampRun(configuration.liftOverToothHeight) +
        configuration.liftOverToothFlat,
      floorReliefStart: pocket - configuration.floorReliefBehindPivot,
      arcEnd: {
        u: pocket - pins.stopSpacing * Math.cos(tilt),
        z: pinAxisHeight + pins.stopSpacing * Math.sin(tilt),
      },
    },
    lite: liteLayoutFor(parameters, housingDepth, pitch),
    ceiling: { maximumRise, margin: 2 * c - maximumRise },
    gableTrackSeparation: lowestRelief - highestTrackPoint,
    keepOut: {
      drop:
        (D - pivotOffset) * Math.sin(tilt) +
        pins.axisHeight * Math.cos(tilt) -
        pinAxisHeight,
      reach:
        (D - pivotOffset) * Math.cos(tilt) +
        heightAbovePivot * Math.sin(tilt) -
        configuration.frontMaterial,
    },
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isOneOf<T extends string>(
  value: unknown,
  options: readonly T[],
): value is T {
  return (
    typeof value === 'string' && (options as readonly string[]).includes(value)
  )
}

function isStepValue(
  value: unknown,
  range: { min: number; max: number; step: number },
): value is number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return false
  if (
    value < range.min - STEP_TOLERANCE ||
    value > range.max + STEP_TOLERANCE
  ) {
    return false
  }
  const steps = (value - range.min) / range.step
  return Math.abs(steps - Math.round(steps)) <= STEP_TOLERANCE
}

function isIntegerInRange(
  value: unknown,
  range: { min: number; max: number },
): value is number {
  return (
    typeof value === 'number' &&
    Number.isSafeInteger(value) &&
    value >= range.min &&
    value <= range.max
  )
}

function issue(
  field: OpenGridOpenConnectTiltBinParameterKey | 'parameters',
): OpenGridOpenConnectTiltBinValidationIssue {
  return { field, messageId: 'validation.invalid' }
}

/**
 * The derived-geometry inequalities, each attributed to a contributing field.
 * The configuration is a parameter so a test can supply derived inputs that
 * fail an inequality the declared ranges never reach.
 */
export function openGridOpenConnectTiltBinDerivedIssues(
  parameters: OpenGridOpenConnectTiltBinParameters,
  configuration: OpenGridOpenConnectTiltBinConfiguration = OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION,
): OpenGridOpenConnectTiltBinValidationIssue[] {
  const layout = openGridOpenConnectTiltBinLayoutForUnchecked(
    parameters,
    configuration,
  )
  const issues: OpenGridOpenConnectTiltBinValidationIssue[] = []
  const tolerance = 1e-9
  if (layout.ceiling.margin < configuration.minimumCeilingMargin - tolerance) {
    issues.push(issue('clearance'))
  }
  if (layout.track.backWall < configuration.minimumTrackBackWall - tolerance) {
    issues.push(issue('wallThickness'))
  }
  if (layout.slideTravel < 0) issues.push(issue('depth'))
  if (layout.track.arcTop > layout.Hi + layout.t - 2 * layout.c + tolerance) {
    issues.push(issue('tiltAngle'))
  }
  if (
    layout.groove.railTipDepthBelowInterior <
    configuration.minimumRailTipDepth - tolerance
  ) {
    issues.push(issue('wallThickness'))
  }
  if (
    layout.groove.binToRailClearance <
    configuration.minimumBinToRailClearance - tolerance
  ) {
    issues.push(issue('clearance'))
  }
  if (
    layout.gableTrackSeparation <
    configuration.minimumGableTrackSeparation - tolerance
  ) {
    issues.push(issue('tiltAngle'))
  }
  return issues
}

/**
 * Validates a snapshot. Missing keys take their defaults, unknown keys are
 * rejected, every field is range-checked, then the derived inequalities run.
 */
export function validateOpenGridOpenConnectTiltBinParameters(
  value: unknown,
): OpenGridOpenConnectTiltBinValidation {
  if (!isRecord(value)) return { valid: false, issues: [issue('parameters')] }
  if (
    Object.keys(value).some(
      (key) =>
        !PARAMETER_KEYS.includes(key as OpenGridOpenConnectTiltBinParameterKey),
    )
  ) {
    return { valid: false, issues: [issue('parameters')] }
  }
  const candidate: Record<string, unknown> = {
    ...OPENGRID_OPENCONNECT_TILT_BIN_DEFAULT_PARAMETERS,
    ...value,
  }
  const configuration = OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION
  const issues: OpenGridOpenConnectTiltBinValidationIssue[] = []
  if (!isOneOf(candidate.part, OPENGRID_OPENCONNECT_TILT_BIN_PARTS)) {
    issues.push(issue('part'))
  }
  if (
    !isOneOf(
      candidate.assemblyPose,
      OPENGRID_OPENCONNECT_TILT_BIN_ASSEMBLY_POSES,
    )
  ) {
    issues.push(issue('assemblyPose'))
  }
  if (!isIntegerInRange(candidate.cols, configuration.cols)) {
    issues.push(issue('cols'))
  }
  if (!isIntegerInRange(candidate.rows, configuration.rows)) {
    issues.push(issue('rows'))
  }
  const stepFields = [
    'depth',
    'wallThickness',
    'clearance',
    'tiltAngle',
  ] as const
  for (const field of stepFields) {
    if (!isStepValue(candidate[field], configuration[field])) {
      issues.push(issue(field))
    }
  }
  if (
    !isOneOf(candidate.topSurface, OPENGRID_OPENCONNECT_TILT_BIN_TOP_SURFACES)
  ) {
    issues.push(issue('topSurface'))
  }
  if (
    !isOneOf(
      candidate.openConnectDirection,
      OPENGRID_OPENCONNECT_TILT_BIN_DIRECTIONS,
    )
  ) {
    issues.push(issue('openConnectDirection'))
  }
  if (issues.length > 0) return { valid: false, issues }

  const parameters = candidate as OpenGridOpenConnectTiltBinParameters
  const derivedIssues = openGridOpenConnectTiltBinDerivedIssues(parameters)
  if (derivedIssues.length > 0) return { valid: false, issues: derivedIssues }
  return { valid: true, value: { ...parameters } }
}

/** A complete, valid parameter object (every key present). */
export function isOpenGridOpenConnectTiltBinParameters(
  value: unknown,
): value is OpenGridOpenConnectTiltBinParameters {
  return (
    isRecord(value) &&
    PARAMETER_KEYS.every((key) => Object.hasOwn(value, key)) &&
    validateOpenGridOpenConnectTiltBinParameters(value).valid
  )
}

function validatedParameters(
  parameters: OpenGridOpenConnectTiltBinParameters,
): OpenGridOpenConnectTiltBinParameters {
  const validation = validateOpenGridOpenConnectTiltBinParameters(parameters)
  if (!validation.valid) {
    throw new Error('MODEL_PARAMETERS_MISMATCH:opengrid-openconnect-tilt-bin')
  }
  return validation.value
}

export function openGridOpenConnectTiltBinLayoutFor(
  parameters: OpenGridOpenConnectTiltBinParameters,
): OpenGridOpenConnectTiltBinLayout {
  return openGridOpenConnectTiltBinLayoutForUnchecked(
    validatedParameters(parameters),
  )
}

/** Slot origins on whole 28 mm cells of the `W × H` plate, in the installed frame. */
export function openGridOpenConnectTiltBinSlotOriginsFor(
  parameters: OpenGridOpenConnectTiltBinParameters,
): OpenGridOpenConnectTiltBinPoint3D[] {
  const layout = openGridOpenConnectTiltBinLayoutFor(parameters)
  const configuration = OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION
  return openConnectWallBodySlotOriginsFor(
    {
      rearInterfaceWidth: layout.W,
      rearInterfaceHeight: layout.H,
      connectorColumns: parameters.cols,
      connectorRows: parameters.rows,
      installedBodyPivotZ: 0,
    },
    configuration,
    OPENCONNECT_ALIGNMENT_DEFAULTS,
  )
}

export type OpenGridOpenConnectTiltBinBinPose = {
  slide: number
  tiltDegrees: number
}

/** Slide and tilt of the bin for a named pose. */
export function openGridOpenConnectTiltBinPoseFor(
  parameters: OpenGridOpenConnectTiltBinParameters,
  pose: OpenGridOpenConnectTiltBinAssemblyPose = parameters.assemblyPose,
): OpenGridOpenConnectTiltBinBinPose {
  const layout = openGridOpenConnectTiltBinLayoutFor(parameters)
  if (pose === 'closed') return { slide: 0, tiltDegrees: 0 }
  if (pose === 'slid') return { slide: layout.slideTravel, tiltDegrees: 0 }
  return { slide: layout.slideTravel, tiltDegrees: parameters.tiltAngle }
}

/**
 * Bin placement in the installed frame. The bin-local frame has X centred,
 * the rear face on `y = 0`, the front face on `y = −D`, and the bottom on
 * `z = 0`. Closed, the rear face sits `c` in front of the interior back face
 * and the bottom `2c` above the floor top. The bin slides toward the user by
 * `slide`, then rotates nose-down by `tiltDegrees` about the pivot-pin axis.
 */
export function openGridOpenConnectTiltBinBinPlacementFor(
  layout: OpenGridOpenConnectTiltBinLayout,
  pose: OpenGridOpenConnectTiltBinBinPose,
): {
  translation: OpenGridOpenConnectTiltBinPoint3D
  pivot: OpenGridOpenConnectTiltBinPoint3D
  tiltDegrees: number
} {
  const translation: OpenGridOpenConnectTiltBinPoint3D = [
    0,
    -(layout.g + layout.t + layout.c) - pose.slide,
    layout.t + layout.binBottomGap,
  ]
  return {
    translation,
    pivot: [0, translation[1] - layout.pivotOffset, layout.pinAxisHeight],
    tiltDegrees: pose.tiltDegrees,
  }
}

/** Maps a bin-local point into the installed frame for a pose. */
export function openGridOpenConnectTiltBinInstalledBinPointFor(
  layout: OpenGridOpenConnectTiltBinLayout,
  pose: OpenGridOpenConnectTiltBinBinPose,
  point: OpenGridOpenConnectTiltBinPoint3D,
): OpenGridOpenConnectTiltBinPoint3D {
  const placement = openGridOpenConnectTiltBinBinPlacementFor(layout, pose)
  const y = point[1] + placement.translation[1] - placement.pivot[1]
  const z = point[2] + placement.translation[2] - placement.pivot[2]
  const angle = radians(placement.tiltDegrees)
  return [
    point[0],
    placement.pivot[1] + y * Math.cos(angle) - z * Math.sin(angle),
    placement.pivot[2] + y * Math.sin(angle) + z * Math.cos(angle),
  ]
}

function boxCorners(
  min: OpenGridOpenConnectTiltBinPoint3D,
  max: OpenGridOpenConnectTiltBinPoint3D,
): OpenGridOpenConnectTiltBinPoint3D[] {
  const corners: OpenGridOpenConnectTiltBinPoint3D[] = []
  for (const x of [min[0], max[0]]) {
    for (const y of [min[1], max[1]]) {
      for (const z of [min[2], max[2]]) corners.push([x, y, z])
    }
  }
  return corners
}

/** Installed-frame bounds of the plate with its rails. */
function installedBackplateCorners(
  layout: OpenGridOpenConnectTiltBinLayout,
): OpenGridOpenConnectTiltBinPoint3D[] {
  const configuration = OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION
  return boxCorners(
    [-layout.W / 2, -configuration.rail.height, 0],
    [layout.W / 2, configuration.rearThickness, layout.H],
  )
}

function installedHousingCorners(
  layout: OpenGridOpenConnectTiltBinLayout,
): OpenGridOpenConnectTiltBinPoint3D[] {
  return boxCorners(
    [-layout.W / 2, -(layout.g + layout.housingDepth), 0],
    [layout.W / 2, -layout.g, layout.H],
  )
}

function binLocalCorners(
  layout: OpenGridOpenConnectTiltBinLayout,
): OpenGridOpenConnectTiltBinPoint3D[] {
  const halfWidth = layout.Wb / 2 + layout.pin.height
  return boxCorners([-halfWidth, -layout.D, 0], [halfWidth, 0, layout.Hb])
}

/** Print transform of the backplate: a quarter-turn about the plate normal. */
export function openGridOpenConnectTiltBinBackplatePrintPointFor(
  layout: OpenGridOpenConnectTiltBinLayout,
  point: OpenGridOpenConnectTiltBinPoint3D,
): OpenGridOpenConnectTiltBinPoint3D {
  const angle = radians(-layout.slotRotationDegrees)
  const x = point[0]
  const z = point[2] - layout.H / 2
  const printX = x * Math.cos(angle) + z * Math.sin(angle)
  const printZ = -x * Math.sin(angle) + z * Math.cos(angle)
  const quarterTurn = layout.slotRotationDegrees % 180 !== 0
  const lift = (quarterTurn ? layout.W : layout.H) / 2
  return [printX, point[1], printZ + lift]
}

/** Print transform of the housing: back face on Z = 0, +Z toward the user. */
export function openGridOpenConnectTiltBinHousingPrintPointFor(
  layout: OpenGridOpenConnectTiltBinLayout,
  point: OpenGridOpenConnectTiltBinPoint3D,
): OpenGridOpenConnectTiltBinPoint3D {
  return [point[0], point[2], -point[1] - layout.g]
}

function roundedBounds(
  points: readonly OpenGridOpenConnectTiltBinPoint3D[],
): OpenGridOpenConnectTiltBinBounds {
  const bounds = openConnectWallBodyBoundsForPoints(points)
  const clean = (value: number) => Math.round(value * 1e9) / 1e9 + 0
  return {
    min: bounds.min.map(clean) as OpenGridOpenConnectTiltBinPoint3D,
    max: bounds.max.map(clean) as OpenGridOpenConnectTiltBinPoint3D,
  }
}

/** Bounds of the posed assembly in the installed frame. */
export function openGridOpenConnectTiltBinAssemblyBoundsFor(
  parameters: OpenGridOpenConnectTiltBinParameters,
  pose: OpenGridOpenConnectTiltBinBinPose = openGridOpenConnectTiltBinPoseFor(
    parameters,
  ),
): OpenGridOpenConnectTiltBinBounds {
  const layout = openGridOpenConnectTiltBinLayoutFor(parameters)
  const binPoints = binLocalCorners(layout).map((point) =>
    openGridOpenConnectTiltBinInstalledBinPointFor(layout, pose, point),
  )
  return roundedBounds([
    ...installedBackplateCorners(layout),
    ...installedHousingCorners(layout),
    ...binPoints,
  ])
}

/**
 * Bounds of the geometry a part builds: the assembly in the installed frame
 * for its pose, every single part in its print orientation with Z ≥ 0.
 */
export function boundsForOpenGridOpenConnectTiltBin(
  parameters: OpenGridOpenConnectTiltBinParameters,
): OpenGridOpenConnectTiltBinBounds {
  const normalized = validatedParameters(parameters)
  const layout = openGridOpenConnectTiltBinLayoutForUnchecked(normalized)
  switch (normalized.part) {
    case 'assembly':
      return openGridOpenConnectTiltBinAssemblyBoundsFor(normalized)
    case 'backplate':
      return roundedBounds(
        installedBackplateCorners(layout).map((point) =>
          openGridOpenConnectTiltBinBackplatePrintPointFor(layout, point),
        ),
      )
    case 'housing':
      return roundedBounds(
        installedHousingCorners(layout).map((point) =>
          openGridOpenConnectTiltBinHousingPrintPointFor(layout, point),
        ),
      )
    case 'bin':
      return roundedBounds(binLocalCorners(layout))
  }
}

const CLOSED_POSE: OpenGridOpenConnectTiltBinBinPose = {
  slide: 0,
  tiltDegrees: 0,
}

/**
 * Bounds of a part in the installed frame, for wall display and occupancy:
 * the assembly in its closed pose whatever `assemblyPose` is (the swing
 * envelope is a disclosure, not occupancy), and the bin seated closed in the
 * housing.
 */
export function openGridOpenConnectTiltBinInstalledBoundsFor(
  parameters: OpenGridOpenConnectTiltBinParameters,
): OpenGridOpenConnectTiltBinBounds {
  const normalized = validatedParameters(parameters)
  const layout = openGridOpenConnectTiltBinLayoutForUnchecked(normalized)
  switch (normalized.part) {
    case 'assembly':
      return openGridOpenConnectTiltBinAssemblyBoundsFor(
        normalized,
        CLOSED_POSE,
      )
    case 'backplate':
      return roundedBounds(installedBackplateCorners(layout))
    case 'housing':
      return roundedBounds(installedHousingCorners(layout))
    case 'bin':
      return roundedBounds(
        binLocalCorners(layout).map((point) =>
          openGridOpenConnectTiltBinInstalledBinPointFor(
            layout,
            CLOSED_POSE,
            point,
          ),
        ),
      )
  }
}

/**
 * Rigid map from a part's print frame (its exported geometry) to the
 * installed frame: a rotation about +X, then a rotation about the installed
 * wall normal (+Y), then a translation.
 */
export type OpenGridOpenConnectTiltBinPrintToInstalled = {
  rotXDegrees: number
  rotNormalDegrees: number
  translation: OpenGridOpenConnectTiltBinPoint3D
}

// Rotation about +Y with the D1 convention (x, z) → (x cos θ + z sin θ,
// −x sin θ + z cos θ).
function rotatedAboutPlateNormal(
  point: OpenGridOpenConnectTiltBinPoint3D,
  degrees: number,
): OpenGridOpenConnectTiltBinPoint3D {
  const angle = radians(degrees)
  return [
    point[0] * Math.cos(angle) + point[2] * Math.sin(angle),
    point[1],
    -point[0] * Math.sin(angle) + point[2] * Math.cos(angle),
  ]
}

/** The inverse of each part's print orientation; the assembly is built installed. */
export function openGridOpenConnectTiltBinPrintToInstalledFor(
  parameters: OpenGridOpenConnectTiltBinParameters,
): OpenGridOpenConnectTiltBinPrintToInstalled {
  const normalized = validatedParameters(parameters)
  const layout = openGridOpenConnectTiltBinLayoutForUnchecked(normalized)
  switch (normalized.part) {
    case 'assembly':
      return { rotXDegrees: 0, rotNormalDegrees: 0, translation: [0, 0, 0] }
    case 'backplate': {
      // The installed origin's print image, turned back, must land on the
      // origin; the translation is what remains.
      const turned = rotatedAboutPlateNormal(
        openGridOpenConnectTiltBinBackplatePrintPointFor(layout, [0, 0, 0]),
        layout.slotRotationDegrees,
      )
      return {
        rotXDegrees: 0,
        rotNormalDegrees: layout.slotRotationDegrees,
        translation: [0 - turned[0], 0 - turned[1], 0 - turned[2]],
      }
    }
    case 'housing':
      // Print (x, z, −y − g) of installed (x, y, z), undone by RotX(+90°).
      return {
        rotXDegrees: 90,
        rotNormalDegrees: 0,
        translation: [0, -layout.g, 0],
      }
    case 'bin':
      return {
        rotXDegrees: 0,
        rotNormalDegrees: 0,
        translation: openGridOpenConnectTiltBinBinPlacementFor(
          layout,
          CLOSED_POSE,
        ).translation,
      }
  }
}

/** Expected area of the face on Z = 0 of a single part. */
export function openGridOpenConnectTiltBinBedAreaFor(
  parameters: OpenGridOpenConnectTiltBinParameters,
): number {
  const normalized = validatedParameters(parameters)
  const layout = openGridOpenConnectTiltBinLayoutForUnchecked(normalized)
  const configuration = OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION
  switch (normalized.part) {
    case 'backplate': {
      const quarterTurn = layout.slotRotationDegrees % 180 !== 0
      const edge = quarterTurn ? layout.H : layout.W
      const railEnds = quarterTurn ? layout.rail.count * layout.rail.endArea : 0
      return configuration.rearThickness * edge + railEnds
    }
    case 'housing':
      return (
        layout.W * layout.H -
        layout.rail.count * layout.groove.opening * (layout.W - layout.t) -
        2 * Math.PI * layout.detent.dimpleMouthRadius ** 2
      )
    case 'bin':
      return layout.Wb * layout.D
    case 'assembly':
      throw new Error('OPENGRID_OPENCONNECT_TILT_BIN_ASSEMBLY_HAS_NO_BED')
  }
}

function formatNumber(value: number): string {
  return String(Math.round(value * 1000) / 1000)
}

function fileStem(parameters: OpenGridOpenConnectTiltBinParameters): string {
  const prefix = `opengrid-openconnect-tilt-bin-${parameters.part}`
  const size = `${parameters.cols}x${parameters.rows}`
  const wall = `t${formatNumber(parameters.wallThickness)}`
  const fit = `c${formatNumber(parameters.clearance)}`
  switch (parameters.part) {
    case 'backplate':
      // The detent bump height c + 0.15 makes the plate depend on clearance.
      return [prefix, size, wall, fit, parameters.openConnectDirection].join(
        '-',
      )
    case 'housing':
      return [
        prefix,
        `${size}x${formatNumber(parameters.depth)}`,
        wall,
        fit,
        `a${formatNumber(parameters.tiltAngle)}`,
        parameters.topSurface,
        `entry-${openGridOpenConnectTiltBinEntrySideFor(parameters.openConnectDirection)}`,
      ].join('-')
    case 'bin':
      return [
        prefix,
        `${size}x${formatNumber(parameters.depth)}`,
        wall,
        fit,
        parameters.topSurface,
      ].join('-')
    case 'assembly':
      throw new Error('OPENGRID_OPENCONNECT_TILT_BIN_ASSEMBLY_EXPORT_FORBIDDEN')
  }
}

/** STEP file name of a single part. The preview-only assembly has none. */
export function openGridOpenConnectTiltBinFileName(
  parameters: OpenGridOpenConnectTiltBinParameters,
): string {
  return `${fileStem(validatedParameters(parameters))}.step`
}

export function openGridOpenConnectTiltBinStlFileName(
  parameters: OpenGridOpenConnectTiltBinParameters,
): string {
  return openGridOpenConnectTiltBinFileName(parameters).replace(
    /\.step$/,
    '.stl',
  )
}
