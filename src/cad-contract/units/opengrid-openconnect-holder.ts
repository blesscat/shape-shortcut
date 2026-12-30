import {
  OPENCONNECT_ALIGNMENT_KEYS,
  OPENCONNECT_ALIGNMENT_DEFAULTS,
  isOpenConnectHorizontalAlignment,
  isOpenConnectVerticalAlignment,
  type OpenConnectAlignmentKey,
  type OpenConnectHorizontalAlignment,
  type OpenConnectVerticalAlignment,
} from './openconnect-alignment'
import {
  openConnectWallBodyBoundsForPoints,
  openConnectWallBodyCentersForAxis,
  openConnectWallBodyInstalledPointsFor,
  openConnectWallBodyInterfaceFor,
  openConnectWallBodyPrintInterfaceCornersFor,
  openConnectWallBodySlotOriginsFor,
  openConnectWallBodyTiltAxisFor,
  type OpenConnectWallBodyInterface,
} from './openconnect-wall-body'
import { OPENGRID_GRID_CONFIGURATION } from './opengrid-grid'

export type OpenGridOpenConnectHolderShape = 'rectangle' | 'circle' | 'ellipse'

export type OpenGridOpenConnectHolderWidthMode = 'minimum' | 'tile-multiple'

export type OpenGridOpenConnectHolderBottomTaperMode = 'cavity' | 'body'

export type OpenGridOpenConnectHolderParameterKey =
  | OpenConnectAlignmentKey
  | 'compartmentShape'
  | 'columnCount'
  | 'rowCount'
  | 'compartmentWidth'
  | 'compartmentDepth'
  | 'compartmentDiameter'
  | 'compartmentHeight'
  | 'wallThickness'
  | 'bottomThickness'
  | 'frontCornerRadius'
  | 'widthMode'
  | 'tiltAngle'
  | 'frontOpeningEnabled'
  | 'frontOpeningWidth'
  | 'frontOpeningBottomMargin'
  | 'bottomTaperEnabled'
  | 'bottomTaperMode'
  | 'bottomWidth'
  | 'bottomDepth'
  | 'bottomDiameter'

export type OpenGridOpenConnectHolderParameters = {
  compartmentShape: OpenGridOpenConnectHolderShape
  columnCount: number
  rowCount: number
  compartmentWidth: number
  compartmentDepth: number
  compartmentDiameter: number
  compartmentHeight: number
  wallThickness: number
  bottomThickness: number
  frontCornerRadius: number
  widthMode: OpenGridOpenConnectHolderWidthMode
  tiltAngle: number
  frontOpeningEnabled: boolean
  frontOpeningWidth: number
  frontOpeningBottomMargin: number
  bottomTaperEnabled: boolean
  bottomTaperMode: OpenGridOpenConnectHolderBottomTaperMode
  bottomWidth: number
  bottomDepth: number
  bottomDiameter: number
  openConnectHorizontalAlignment: OpenConnectHorizontalAlignment
  openConnectVerticalAlignment: OpenConnectVerticalAlignment
}

export type OpenGridOpenConnectHolderPoint2D = [number, number]
export type OpenGridOpenConnectHolderPoint3D = [number, number, number]

/**
 * Derived holder layout in the flat build frame: X across the wall, Y from
 * the user (negative) to the wall (0), Z from the body underside to the
 * opening plane.
 */
export type OpenGridOpenConnectHolderLayout = OpenConnectWallBodyInterface & {
  compartmentEnvelope: { x: number; y: number }
  compartmentPitch: OpenGridOpenConnectHolderPoint2D
  /** Compartment centers in the flat body frame (body rear face at Y=0). */
  compartmentCenters: OpenGridOpenConnectHolderPoint2D[]
  spanX: number
  spanY: number
  requiredWidth: number
  outerWidth: number
  /** Outer wall along each X edge: `wallThickness` plus the spare width. */
  edgeWallX: number
  bodyWidth: number
  bodyDepth: number
  bodyThickness: number
}

/**
 * The front-opening cut in the flat build frame, before cutter overlaps:
 * centred on X, from the body front face into the front row along Y, and
 * from the bottom margin up to the opening plane along Z.
 */
export type OpenGridOpenConnectHolderFrontOpening = {
  min: OpenGridOpenConnectHolderPoint3D
  max: OpenGridOpenConnectHolderPoint3D
}

/**
 * The bottom taper of an enabled snapshot, in the flat build frame. Every
 * tapered face is a straight line from the rim at `bodyThickness`: at height
 * `z` it sits `slope * (bodyThickness - z)` inside its untapered position.
 * That holds for the compartment sides from the floor up and, in `body`
 * mode, for the left, right and front outer faces from the underside up.
 */
export type OpenGridOpenConnectHolderBottomTaper = {
  mode: OpenGridOpenConnectHolderBottomTaperMode
  /** Compartment extent at the floor along X and Y. */
  bottomEnvelope: { x: number; y: number }
  /** Per-side inset of each compartment at its floor. */
  inset: { x: number; y: number }
  /** Inset gained per millimetre down from the rim: tan of the taper angle. */
  slope: { x: number; y: number }
  /** Per-side inset of the outer body at Z=0; zero in `cavity` mode. */
  bodyInset: { x: number; y: number }
}

export type OpenGridOpenConnectHolderValidationIssue = {
  field: OpenGridOpenConnectHolderParameterKey | 'parameters'
  messageId: string
}

export type OpenGridOpenConnectHolderValidation =
  | { valid: true; value: OpenGridOpenConnectHolderParameters }
  | { valid: false; issues: OpenGridOpenConnectHolderValidationIssue[] }

export const OPENGRID_OPENCONNECT_HOLDER_SHAPES = [
  'rectangle',
  'circle',
  'ellipse',
] as const satisfies readonly OpenGridOpenConnectHolderShape[]

export const OPENGRID_OPENCONNECT_HOLDER_WIDTH_MODES = [
  'minimum',
  'tile-multiple',
] as const satisfies readonly OpenGridOpenConnectHolderWidthMode[]

export const OPENGRID_OPENCONNECT_HOLDER_BOTTOM_TAPER_MODES = [
  'cavity',
  'body',
] as const satisfies readonly OpenGridOpenConnectHolderBottomTaperMode[]

export const OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION = {
  gridPitch: OPENGRID_GRID_CONFIGURATION.fullPitch,
  rearThickness: 3.2,
  fusionOverlap: 0.05,
  frontCornerStraightLength: 0.05,
  /** Depth of the authored locked-slot negative into the rear plate. */
  lockedSlotDepth: 2.7,
  minimumInterfaceSeparation: 0.5,
  workspaceMaxDimension: 500,
  minCount: 1,
  maxCount: 10,
  minCompartmentExtent: 1,
  maxCompartmentExtent: 300,
  minCompartmentHeight: 1,
  maxCompartmentHeight: 500,
  minWallThickness: 0.5,
  maxWallThickness: 100,
  minBottomThickness: 0,
  maxBottomThickness: 100,
  minFrontCornerRadius: 0,
  maxFrontCornerRadius: 25,
  minTiltAngle: 0,
  maxTiltAngle: 45,
  tiltAngleStep: 1,
  minFrontOpeningWidth: 1,
  maxFrontOpeningWidth: 300,
  minFrontOpeningBottomMargin: 1,
  maxFrontOpeningBottomMargin: 500,
  /** The opening is at least this tall above its bottom margin. */
  minFrontOpeningHeight: 1,
  /** The cut reaches this fraction of the compartment depth into the front row. */
  frontOpeningRowDepthFraction: 0.25,
  minBottomExtent: 1,
  maxBottomExtent: 300,
  /** An enabled taper insets the floor by at least this on some axis. */
  minBottomTaperInset: 0.1,
  /** `body` mode caps each taper angle for printable outer overhangs. */
  maxBodyTaperAngle: 30,
  /** The panel seeds the bottom size with this share of the top size. */
  bottomTaperSeedRatio: 0.8,
} as const

export const OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS: OpenGridOpenConnectHolderParameters =
  {
    compartmentShape: 'rectangle',
    columnCount: 1,
    rowCount: 1,
    compartmentWidth: 40,
    compartmentDepth: 25,
    compartmentDiameter: 30,
    compartmentHeight: 40,
    wallThickness: 1.2,
    bottomThickness: 1.2,
    frontCornerRadius: 2.5,
    widthMode: 'minimum',
    tiltAngle: 0,
    frontOpeningEnabled: false,
    frontOpeningWidth: 20,
    frontOpeningBottomMargin: 10,
    bottomTaperEnabled: false,
    bottomTaperMode: 'cavity',
    bottomWidth: 32,
    bottomDepth: 20,
    bottomDiameter: 24,
    ...OPENCONNECT_ALIGNMENT_DEFAULTS,
  }

export const OPENGRID_OPENCONNECT_HOLDER_PARAMETER_KEYS = [
  'compartmentShape',
  'columnCount',
  'rowCount',
  'compartmentWidth',
  'compartmentDepth',
  'compartmentDiameter',
  'compartmentHeight',
  'wallThickness',
  'bottomThickness',
  'frontCornerRadius',
  'widthMode',
  'tiltAngle',
  'frontOpeningEnabled',
  'frontOpeningWidth',
  'frontOpeningBottomMargin',
  'bottomTaperEnabled',
  'bottomTaperMode',
  'bottomWidth',
  'bottomDepth',
  'bottomDiameter',
  ...OPENCONNECT_ALIGNMENT_KEYS,
] as const satisfies readonly OpenGridOpenConnectHolderParameterKey[]

const VALIDATION_TOLERANCE = 1e-9
// Rounds an exact multiple such as 56 mm down to itself despite float noise.
const TILE_MULTIPLE_EPSILON = 1e-9
// A rounded front corner keeps the rectangle-pocket corner inside the wall.
const SQUARE_CORNER_CLEARANCE_FACTOR = 2 + Math.SQRT2

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function isFiniteInRange(
  value: unknown,
  minimum: number,
  maximum: number,
): value is number {
  return isFiniteNumber(value) && value >= minimum && value <= maximum
}

function isSafeIntegerInRange(
  value: unknown,
  minimum: number,
  maximum: number,
): value is number {
  return isFiniteInRange(value, minimum, maximum) && Number.isSafeInteger(value)
}

function isWholeStepInRange(
  value: unknown,
  minimum: number,
  maximum: number,
  step: number,
): value is number {
  if (!isFiniteInRange(value, minimum, maximum)) return false
  return Number.isSafeInteger((value - minimum) / step)
}

function isShape(value: unknown): value is OpenGridOpenConnectHolderShape {
  return (
    typeof value === 'string' &&
    (OPENGRID_OPENCONNECT_HOLDER_SHAPES as readonly string[]).includes(value)
  )
}

function isWidthMode(
  value: unknown,
): value is OpenGridOpenConnectHolderWidthMode {
  return (
    typeof value === 'string' &&
    (OPENGRID_OPENCONNECT_HOLDER_WIDTH_MODES as readonly string[]).includes(
      value,
    )
  )
}

function isBottomTaperMode(
  value: unknown,
): value is OpenGridOpenConnectHolderBottomTaperMode {
  return (
    typeof value === 'string' &&
    (
      OPENGRID_OPENCONNECT_HOLDER_BOTTOM_TAPER_MODES as readonly string[]
    ).includes(value)
  )
}

function issue(
  field: OpenGridOpenConnectHolderParameterKey | 'parameters',
  messageId = 'validation.invalid',
): OpenGridOpenConnectHolderValidationIssue {
  return { field, messageId }
}

export function openGridOpenConnectHolderCompartmentEnvelopeFor(
  parameters: Pick<
    OpenGridOpenConnectHolderParameters,
    | 'compartmentShape'
    | 'compartmentWidth'
    | 'compartmentDepth'
    | 'compartmentDiameter'
  >,
): { x: number; y: number } {
  if (parameters.compartmentShape === 'circle') {
    return {
      x: parameters.compartmentDiameter,
      y: parameters.compartmentDiameter,
    }
  }
  return { x: parameters.compartmentWidth, y: parameters.compartmentDepth }
}

/** The compartment extent at the floor, from the selected shape's fields. */
export function openGridOpenConnectHolderBottomEnvelopeFor(
  parameters: Pick<
    OpenGridOpenConnectHolderParameters,
    'compartmentShape' | 'bottomWidth' | 'bottomDepth' | 'bottomDiameter'
  >,
): { x: number; y: number } {
  if (parameters.compartmentShape === 'circle') {
    return { x: parameters.bottomDiameter, y: parameters.bottomDiameter }
  }
  return { x: parameters.bottomWidth, y: parameters.bottomDepth }
}

function bottomTaperForUnchecked(
  parameters: OpenGridOpenConnectHolderParameters,
): OpenGridOpenConnectHolderBottomTaper | null {
  if (!parameters.bottomTaperEnabled) return null
  const top = openGridOpenConnectHolderCompartmentEnvelopeFor(parameters)
  const bottom = openGridOpenConnectHolderBottomEnvelopeFor(parameters)
  const inset = { x: (top.x - bottom.x) / 2, y: (top.y - bottom.y) / 2 }
  const slope = {
    x: inset.x / parameters.compartmentHeight,
    y: inset.y / parameters.compartmentHeight,
  }
  return {
    mode: parameters.bottomTaperMode,
    bottomEnvelope: bottom,
    inset,
    slope,
    bodyInset: bodyInsetFor(parameters, slope),
  }
}

// The outer faces of a `body` taper stay parallel to the outermost
// compartment faces, so at Z=0 they are inset by the slope over the whole
// body thickness.
function bodyInsetFor(
  parameters: OpenGridOpenConnectHolderParameters,
  slope: { x: number; y: number },
): { x: number; y: number } {
  if (parameters.bottomTaperMode !== 'body') return { x: 0, y: 0 }
  const bodyThickness =
    parameters.compartmentHeight + parameters.bottomThickness
  return { x: slope.x * bodyThickness, y: slope.y * bodyThickness }
}

/** The bottom taper, or null when it is disabled. */
export function openGridOpenConnectHolderBottomTaperFor(
  parameters: OpenGridOpenConnectHolderParameters,
): OpenGridOpenConnectHolderBottomTaper | null {
  const validation = validateOpenGridOpenConnectHolderParameters(parameters)
  if (!validation.valid) {
    throw new Error('OPENGRID_OPENCONNECT_HOLDER_INVALID_INPUT')
  }
  return bottomTaperForUnchecked(validation.value)
}

/**
 * How far a tapered face at height `z` sits inside its untapered position,
 * per side, for a taper whose faces meet their untapered position at the rim.
 */
export function openGridOpenConnectHolderTaperInsetAt(
  taper: Pick<OpenGridOpenConnectHolderBottomTaper, 'slope'>,
  bodyThickness: number,
  z: number,
): { x: number; y: number } {
  const depthBelowRim = bodyThickness - z
  return { x: taper.slope.x * depthBelowRim, y: taper.slope.y * depthBelowRim }
}

/**
 * Whether an ellipse of this width (X) and depth (Y) has its major axis along
 * X. A round ellipse counts as X-major. The validation, the untapered cutter
 * and every tapered cutter section share this one rule.
 */
export function openGridOpenConnectHolderEllipseMajorAlongX(extent: {
  x: number
  y: number
}): boolean {
  return extent.x >= extent.y
}

/** Taper angles in degrees along X and Y, from the vertical. */
export function openGridOpenConnectHolderTaperAnglesFor(
  taper: Pick<OpenGridOpenConnectHolderBottomTaper, 'slope'>,
): { x: number; y: number } {
  const degrees = (slope: number) => (Math.atan(slope) * 180) / Math.PI
  return { x: degrees(taper.slope.x), y: degrees(taper.slope.y) }
}

export function openGridOpenConnectHolderOuterWidthFor(
  requiredWidth: number,
  widthMode: OpenGridOpenConnectHolderWidthMode,
): number {
  const pitch = OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION.gridPitch
  if (widthMode === 'minimum') return Math.max(pitch, requiredWidth)
  const tiles = Math.ceil(requiredWidth / pitch - TILE_MULTIPLE_EPSILON)
  return Math.max(1, tiles) * pitch
}

function layoutForUnchecked(
  parameters: OpenGridOpenConnectHolderParameters,
): OpenGridOpenConnectHolderLayout {
  const configuration = OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION
  const wall = parameters.wallThickness
  const envelope = openGridOpenConnectHolderCompartmentEnvelopeFor(parameters)
  const pitchX = envelope.x + wall
  const pitchY = envelope.y + wall
  const spanX =
    parameters.columnCount * envelope.x + (parameters.columnCount - 1) * wall
  const spanY =
    parameters.rowCount * envelope.y + (parameters.rowCount - 1) * wall
  const requiredWidth = spanX + 2 * wall
  const outerWidth = openGridOpenConnectHolderOuterWidthFor(
    requiredWidth,
    parameters.widthMode,
  )
  const bodyDepth = spanY + 2 * wall
  const bodyThickness =
    parameters.compartmentHeight + parameters.bottomThickness

  const compartmentCenters: OpenGridOpenConnectHolderPoint2D[] = []
  for (const x of openConnectWallBodyCentersForAxis(
    parameters.columnCount,
    pitchX,
  )) {
    for (const y of openConnectWallBodyCentersForAxis(
      parameters.rowCount,
      pitchY,
    )) {
      compartmentCenters.push([x, y - bodyDepth / 2])
    }
  }

  return {
    compartmentEnvelope: envelope,
    compartmentPitch: [pitchX, pitchY],
    compartmentCenters,
    spanX,
    spanY,
    requiredWidth,
    outerWidth,
    edgeWallX: (outerWidth - spanX) / 2,
    bodyWidth: outerWidth,
    bodyDepth,
    bodyThickness,
    ...openConnectWallBodyInterfaceFor(
      { bodyWidth: outerWidth, bodyDepth, bodyThickness },
      parameters.tiltAngle,
      configuration,
    ),
  }
}

/**
 * The largest front corner radius the body accepts:
 * `min(25, wall * (2 + sqrt 2), bodyDepth - 0.05, outerWidth / 2 - 0.05)`.
 * The last two terms leave a straight edge along each side and between the
 * two front corners, so the fillets never overlap.
 */
export function openGridOpenConnectHolderMaximumFrontCornerRadiusFor(
  layout: Pick<OpenGridOpenConnectHolderLayout, 'bodyDepth' | 'outerWidth'>,
  wallThickness: number,
): number {
  const straight =
    OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION.frontCornerStraightLength
  return Math.min(
    OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION.maxFrontCornerRadius,
    wallThickness * SQUARE_CORNER_CLEARANCE_FACTOR,
    layout.bodyDepth - straight,
    layout.outerWidth / 2 - straight,
  )
}

/**
 * Material between the locked-slot floor and the nearest compartment, in
 * the installed frame. The slot floor sits `rearThickness - lockedSlotDepth`
 * in front of the wall; the rear compartment wall starts `wallThickness`
 * in front of the body rear face, which tilts away from the plate.
 */
export function openGridOpenConnectHolderSlotSkinFor(
  parameters: Pick<
    OpenGridOpenConnectHolderParameters,
    'wallThickness' | 'bottomThickness' | 'tiltAngle'
  >,
): number {
  const configuration = OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION
  const radians = (parameters.tiltAngle * Math.PI) / 180
  const slotFloorY = configuration.rearThickness - configuration.lockedSlotDepth
  // Installed Y of the rear compartment edge at the floor, the point
  // closest to the plate: y*cos(a) - z*sin(a) with y=-wall, z=bottom.
  const nearestCompartmentY =
    -parameters.wallThickness * Math.cos(radians) -
    parameters.bottomThickness * Math.sin(radians)
  return slotFloorY - nearestCompartmentY
}

/** Height of the front opening's lowest point in the flat build frame. */
function frontOpeningBottomZFor(
  parameters: Pick<
    OpenGridOpenConnectHolderParameters,
    'bottomThickness' | 'frontOpeningBottomMargin'
  >,
): number {
  return parameters.bottomThickness + parameters.frontOpeningBottomMargin
}

/**
 * The widest accepted front opening: each side keeps
 * `max(frontCornerRadius + 0.05, wallThickness)` of front wall, so the cut
 * clears the front fillets and never leaves a sliver of side wall. A `body`
 * taper narrows the front face toward the underside, so the rule uses its
 * width at the opening's lowest point, and a fillet along a slanted edge
 * reaches up to `frontCornerRadius / cos(taper angle X)` across that face.
 */
export function openGridOpenConnectHolderMaximumFrontOpeningWidthFor(
  layout: Pick<OpenGridOpenConnectHolderLayout, 'outerWidth' | 'bodyThickness'>,
  parameters: OpenGridOpenConnectHolderParameters,
): number {
  const taper = bottomTaperForUnchecked(parameters)
  let frontFaceWidth = layout.outerWidth
  let filletReach = parameters.frontCornerRadius
  if (taper?.mode === 'body') {
    const inset = openGridOpenConnectHolderTaperInsetAt(
      taper,
      layout.bodyThickness,
      frontOpeningBottomZFor(parameters),
    )
    frontFaceWidth -= 2 * inset.x
    filletReach *= Math.hypot(1, taper.slope.x)
  }
  const filletClearance =
    filletReach +
    OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION.frontCornerStraightLength
  const sideMargin = Math.max(filletClearance, parameters.wallThickness)
  return frontFaceWidth - 2 * sideMargin
}

/**
 * Where the opening cut ends behind the body front face. It reaches a
 * quarter of the compartment depth past the compartment front face; with a
 * taper both are taken at the opening's lowest point, where the compartment
 * is narrowest, so the cut goes through the front wall at every height.
 */
function frontOpeningRearYFor(
  parameters: OpenGridOpenConnectHolderParameters,
  layout: OpenGridOpenConnectHolderLayout,
): number {
  const fraction =
    OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION.frontOpeningRowDepthFraction
  const taper = bottomTaperForUnchecked(parameters)
  if (!taper) {
    const frontRowReach = layout.compartmentEnvelope.y * fraction
    return -layout.bodyDepth + parameters.wallThickness + frontRowReach
  }
  const inset = openGridOpenConnectHolderTaperInsetAt(
    taper,
    layout.bodyThickness,
    frontOpeningBottomZFor(parameters),
  )
  const narrowedDepth = layout.compartmentEnvelope.y - 2 * inset.y
  const compartmentFrontY =
    -layout.bodyDepth + parameters.wallThickness + inset.y
  return compartmentFrontY + narrowedDepth * fraction
}

function frontOpeningForUnchecked(
  parameters: OpenGridOpenConnectHolderParameters,
  layout: OpenGridOpenConnectHolderLayout,
): OpenGridOpenConnectHolderFrontOpening {
  const halfWidth = parameters.frontOpeningWidth / 2
  return {
    min: [-halfWidth, -layout.bodyDepth, frontOpeningBottomZFor(parameters)],
    max: [
      halfWidth,
      frontOpeningRearYFor(parameters, layout),
      layout.bodyThickness,
    ],
  }
}

/** The front-opening cut region, or null when the opening is disabled. */
export function openGridOpenConnectHolderFrontOpeningFor(
  parameters: OpenGridOpenConnectHolderParameters,
): OpenGridOpenConnectHolderFrontOpening | null {
  const validation = validateOpenGridOpenConnectHolderParameters(parameters)
  if (!validation.valid) {
    throw new Error('OPENGRID_OPENCONNECT_HOLDER_INVALID_INPUT')
  }
  if (!validation.value.frontOpeningEnabled) return null
  return frontOpeningForUnchecked(
    validation.value,
    layoutForUnchecked(validation.value),
  )
}

export function openGridOpenConnectHolderLayoutFor(
  parameters: OpenGridOpenConnectHolderParameters,
): OpenGridOpenConnectHolderLayout {
  const validation = validateOpenGridOpenConnectHolderParameters(parameters)
  if (!validation.valid) {
    throw new Error('OPENGRID_OPENCONNECT_HOLDER_INVALID_INPUT')
  }
  return layoutForUnchecked(validation.value)
}

export function openGridOpenConnectHolderTiltAxisFor(
  tiltAngle: number,
): OpenGridOpenConnectHolderPoint3D {
  return openConnectWallBodyTiltAxisFor(tiltAngle)
}

export function openGridOpenConnectHolderSlotOriginsFor(
  parameters: OpenGridOpenConnectHolderParameters,
): OpenGridOpenConnectHolderPoint3D[] {
  return openConnectWallBodySlotOriginsFor(
    openGridOpenConnectHolderLayoutFor(parameters),
    OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION,
    parameters,
  )
}

function installedBoundsForUnchecked(
  parameters: OpenGridOpenConnectHolderParameters,
) {
  return openConnectWallBodyBoundsForPoints(
    openConnectWallBodyInstalledPointsFor(
      layoutForUnchecked(parameters),
      parameters.tiltAngle,
      OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION,
    ),
  )
}

function printBoundsForUnchecked(
  parameters: OpenGridOpenConnectHolderParameters,
) {
  const layout = layoutForUnchecked(parameters)
  const points: OpenGridOpenConnectHolderPoint3D[] = []
  for (const x of [-layout.bodyWidth / 2, layout.bodyWidth / 2]) {
    for (const y of [-layout.bodyDepth, 0]) {
      for (const z of [0, layout.bodyThickness]) points.push([x, y, z])
    }
  }
  points.push(
    ...openConnectWallBodyPrintInterfaceCornersFor(
      layout,
      parameters.tiltAngle,
      OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION,
    ),
  )
  return openConnectWallBodyBoundsForPoints(points)
}

export function installedBoundsForOpenGridOpenConnectHolder(
  parameters: OpenGridOpenConnectHolderParameters,
) {
  const validation = validateOpenGridOpenConnectHolderParameters(parameters)
  if (!validation.valid) {
    throw new Error('MODEL_PARAMETERS_MISMATCH:opengrid-openconnect-holder')
  }
  return installedBoundsForUnchecked(validation.value)
}

export function boundsForOpenGridOpenConnectHolder(
  parameters: OpenGridOpenConnectHolderParameters,
) {
  const validation = validateOpenGridOpenConnectHolderParameters(parameters)
  if (!validation.valid) {
    throw new Error('MODEL_PARAMETERS_MISMATCH:opengrid-openconnect-holder')
  }
  return printBoundsForUnchecked(validation.value)
}

// Each axis that overflows names the field that drives it: X follows the
// column count, Y the row count, Z the compartment height.
const WORKSPACE_AXIS_FIELDS = [
  'columnCount',
  'rowCount',
  'compartmentHeight',
] as const satisfies readonly OpenGridOpenConnectHolderParameterKey[]

function workspaceIssuesFor(
  parameters: OpenGridOpenConnectHolderParameters,
): OpenGridOpenConnectHolderValidationIssue[] {
  const maximum =
    OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION.workspaceMaxDimension
  const overflowingAxes = new Set<number>()
  for (const bounds of [
    printBoundsForUnchecked(parameters),
    installedBoundsForUnchecked(parameters),
  ]) {
    bounds.max.forEach((value, axis) => {
      if (value - bounds.min[axis]! > maximum) overflowingAxes.add(axis)
    })
  }
  return [...overflowingAxes]
    .sort((first, second) => first - second)
    .map((axis) =>
      issue(WORKSPACE_AXIS_FIELDS[axis]!, 'validation.holderExceedsWorkspace'),
    )
}

function fieldIssuesFor(
  value: Record<string, unknown>,
): OpenGridOpenConnectHolderValidationIssue[] {
  const configuration = OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION
  const issues: OpenGridOpenConnectHolderValidationIssue[] = []
  if (!isShape(value.compartmentShape)) issues.push(issue('compartmentShape'))
  if (!isWidthMode(value.widthMode)) issues.push(issue('widthMode'))
  if (!isOpenConnectHorizontalAlignment(value.openConnectHorizontalAlignment)) {
    issues.push(issue('openConnectHorizontalAlignment'))
  }
  if (!isOpenConnectVerticalAlignment(value.openConnectVerticalAlignment)) {
    issues.push(issue('openConnectVerticalAlignment'))
  }
  for (const field of ['columnCount', 'rowCount'] as const) {
    if (
      !isSafeIntegerInRange(
        value[field],
        configuration.minCount,
        configuration.maxCount,
      )
    ) {
      issues.push(issue(field))
    }
  }
  for (const field of [
    'compartmentWidth',
    'compartmentDepth',
    'compartmentDiameter',
  ] as const) {
    if (
      !isFiniteInRange(
        value[field],
        configuration.minCompartmentExtent,
        configuration.maxCompartmentExtent,
      )
    ) {
      issues.push(issue(field))
    }
  }
  const rangeChecks = [
    [
      'compartmentHeight',
      configuration.minCompartmentHeight,
      configuration.maxCompartmentHeight,
    ],
    [
      'wallThickness',
      configuration.minWallThickness,
      configuration.maxWallThickness,
    ],
    [
      'bottomThickness',
      configuration.minBottomThickness,
      configuration.maxBottomThickness,
    ],
    [
      'frontCornerRadius',
      configuration.minFrontCornerRadius,
      configuration.maxFrontCornerRadius,
    ],
  ] as const
  for (const [field, minimum, maximum] of rangeChecks) {
    if (!isFiniteInRange(value[field], minimum, maximum)) {
      issues.push(issue(field))
    }
  }
  if (typeof value.frontOpeningEnabled !== 'boolean') {
    issues.push(issue('frontOpeningEnabled'))
  }
  const frontOpeningRangeChecks = [
    [
      'frontOpeningWidth',
      configuration.minFrontOpeningWidth,
      configuration.maxFrontOpeningWidth,
    ],
    [
      'frontOpeningBottomMargin',
      configuration.minFrontOpeningBottomMargin,
      configuration.maxFrontOpeningBottomMargin,
    ],
  ] as const
  for (const [field, minimum, maximum] of frontOpeningRangeChecks) {
    if (!isFiniteInRange(value[field], minimum, maximum)) {
      issues.push(issue(field))
    }
  }
  if (typeof value.bottomTaperEnabled !== 'boolean') {
    issues.push(issue('bottomTaperEnabled'))
  }
  if (!isBottomTaperMode(value.bottomTaperMode)) {
    issues.push(issue('bottomTaperMode'))
  }
  for (const field of [
    'bottomWidth',
    'bottomDepth',
    'bottomDiameter',
  ] as const) {
    if (
      !isFiniteInRange(
        value[field],
        configuration.minBottomExtent,
        configuration.maxBottomExtent,
      )
    ) {
      issues.push(issue(field))
    }
  }
  if (
    !isWholeStepInRange(
      value.tiltAngle,
      configuration.minTiltAngle,
      configuration.maxTiltAngle,
      configuration.tiltAngleStep,
    )
  ) {
    issues.push(issue('tiltAngle'))
  }
  return issues
}

function keyIssuesFor(
  value: Record<string, unknown>,
): OpenGridOpenConnectHolderValidationIssue[] {
  const allowed: readonly string[] = OPENGRID_OPENCONNECT_HOLDER_PARAMETER_KEYS
  const issues = OPENGRID_OPENCONNECT_HOLDER_PARAMETER_KEYS.filter(
    (key) => !Object.hasOwn(value, key),
  ).map((key) => issue(key))
  if (Object.keys(value).some((key) => !allowed.includes(key))) {
    issues.push(issue('parameters'))
  }
  return issues
}

// The fit rules run only while the opening is enabled, so a hidden control
// never reports a layout error.
function frontOpeningIssuesFor(
  parameters: OpenGridOpenConnectHolderParameters,
  layout: OpenGridOpenConnectHolderLayout,
): OpenGridOpenConnectHolderValidationIssue[] {
  if (!parameters.frontOpeningEnabled) return []
  const issues: OpenGridOpenConnectHolderValidationIssue[] = []
  const maximumWidth = openGridOpenConnectHolderMaximumFrontOpeningWidthFor(
    layout,
    parameters,
  )
  if (parameters.frontOpeningWidth - VALIDATION_TOLERANCE > maximumWidth) {
    issues.push(
      issue('frontOpeningWidth', 'validation.holderFrontOpeningTooWide'),
    )
  }
  const maximumBottomMargin =
    parameters.compartmentHeight -
    OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION.minFrontOpeningHeight
  if (
    parameters.frontOpeningBottomMargin - VALIDATION_TOLERANCE >
    maximumBottomMargin
  ) {
    issues.push(
      issue('frontOpeningBottomMargin', 'validation.holderFrontOpeningTooLow'),
    )
  }
  return issues
}

type BottomSizeFields = {
  x: 'bottomWidth' | 'bottomDiameter'
  y: 'bottomDepth' | 'bottomDiameter'
}

// A circle's one diameter field carries the errors of both axes.
function bottomSizeFieldsFor(
  parameters: OpenGridOpenConnectHolderParameters,
): BottomSizeFields {
  if (parameters.compartmentShape === 'circle') {
    return { x: 'bottomDiameter', y: 'bottomDiameter' }
  }
  return { x: 'bottomWidth', y: 'bottomDepth' }
}

// Several rules can point at one field; it reports only its first issue.
function uniqueFieldIssues(
  issues: readonly OpenGridOpenConnectHolderValidationIssue[],
): OpenGridOpenConnectHolderValidationIssue[] {
  const seen = new Set<string>()
  return issues.filter((candidate) => {
    if (seen.has(candidate.field)) return false
    seen.add(candidate.field)
    return true
  })
}

// The bottom must sit inside the top, visibly smaller on some axis, and an
// ellipse keeps its major axis so both sections share one parameterisation.
function bottomTaperFitIssuesFor(
  parameters: OpenGridOpenConnectHolderParameters,
  taper: OpenGridOpenConnectHolderBottomTaper,
  fields: BottomSizeFields,
): OpenGridOpenConnectHolderValidationIssue[] {
  const issues: OpenGridOpenConnectHolderValidationIssue[] = []
  const tooLarge = 'validation.holderBottomTaperLargerThanTop'
  if (taper.inset.x < -VALIDATION_TOLERANCE) {
    issues.push(issue(fields.x, tooLarge))
  }
  if (taper.inset.y < -VALIDATION_TOLERANCE) {
    issues.push(issue(fields.y, tooLarge))
  }
  if (issues.length > 0) return issues
  const minimumInset =
    OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION.minBottomTaperInset
  if (
    Math.max(taper.inset.x, taper.inset.y) + VALIDATION_TOLERANCE <
    minimumInset
  ) {
    issues.push(issue(fields.x, 'validation.holderBottomTaperTooSmall'))
  }
  if (parameters.compartmentShape !== 'ellipse') return issues
  const majorAlongX = openGridOpenConnectHolderEllipseMajorAlongX({
    x: parameters.compartmentWidth,
    y: parameters.compartmentDepth,
  })
  const bottomMajorAlongX = openGridOpenConnectHolderEllipseMajorAlongX(
    taper.bottomEnvelope,
  )
  // Exactly round only: a bottom that is a hair longer across the top's major
  // axis would give the cutter a minor radius above its major one.
  const bottomIsRound = taper.bottomEnvelope.x === taper.bottomEnvelope.y
  if (majorAlongX !== bottomMajorAlongX && !bottomIsRound) {
    issues.push(issue('bottomDepth', 'validation.holderBottomTaperOrientation'))
  }
  return issues
}

/**
 * `body` mode limits: printable outer overhangs, a thinned wall that keeps
 * the minimum, outer faces that never cut under a compartment floor, and a
 * bottom outer outline that neither collapses nor gets narrower than the two
 * slanted front fillets need.
 */
function bodyTaperIssuesFor(
  parameters: OpenGridOpenConnectHolderParameters,
  layout: OpenGridOpenConnectHolderLayout,
  taper: OpenGridOpenConnectHolderBottomTaper,
  fields: BottomSizeFields,
): OpenGridOpenConnectHolderValidationIssue[] {
  const configuration = OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION
  const issues: OpenGridOpenConnectHolderValidationIssue[] = []
  const angles = openGridOpenConnectHolderTaperAnglesFor(taper)
  const maximumAngle = configuration.maxBodyTaperAngle + VALIDATION_TOLERANCE
  const tooSteep = 'validation.holderBodyTaperTooSteep'
  if (angles.x > maximumAngle) issues.push(issue(fields.x, tooSteep))
  if (angles.y > maximumAngle) issues.push(issue(fields.y, tooSteep))
  if (issues.length > 0) return issues

  const steepestSlope = Math.max(taper.slope.x, taper.slope.y)
  const thinnedWall = parameters.wallThickness / Math.hypot(1, steepestSlope)
  if (thinnedWall + VALIDATION_TOLERANCE < configuration.minWallThickness) {
    issues.push(issue('wallThickness', 'validation.holderBodyTaperWallTooThin'))
  }

  const straight = configuration.frontCornerStraightLength
  const bottomOuterWidth = layout.bodyWidth - 2 * taper.bodyInset.x
  const bottomOuterDepth = layout.bodyDepth - taper.bodyInset.y
  const collapsed = 'validation.holderBodyTaperFootprintCollapsed'
  const footprintIssues: OpenGridOpenConnectHolderValidationIssue[] = []
  if (bottomOuterWidth + VALIDATION_TOLERANCE < 2 * straight) {
    footprintIssues.push(issue(fields.x, collapsed))
  }
  if (bottomOuterDepth + VALIDATION_TOLERANCE < straight) {
    footprintIssues.push(issue(fields.y, collapsed))
  }
  if (footprintIssues.length > 0) return [...issues, ...footprintIssues]

  // At the floor plane an outer face sits one wall outside the compartment
  // floor outline; below it the face moves in by another slope per mm of
  // floor, so it must not pass under the floor before the underside.
  const undercuts = 'validation.holderBodyTaperUndercutsFloor'
  const undercutLimit = parameters.wallThickness + VALIDATION_TOLERANCE
  if (taper.slope.x * parameters.bottomThickness > undercutLimit) {
    issues.push(issue(fields.x, undercuts))
  }
  if (taper.slope.y * parameters.bottomThickness > undercutLimit) {
    issues.push(issue(fields.y, undercuts))
  }

  // A constant-radius fillet on an edge slanted by θ reaches r / cos θ
  // across the underside.
  const radius = parameters.frontCornerRadius
  const widthReach = radius * Math.hypot(1, taper.slope.x)
  const depthReach = radius * Math.hypot(1, taper.slope.y)
  const fitsWidth =
    bottomOuterWidth + VALIDATION_TOLERANCE >= 2 * (widthReach + straight)
  const fitsDepth =
    bottomOuterDepth + VALIDATION_TOLERANCE >= depthReach + straight
  const keepsCorners = bodyTaperFilletKeepsCorners(parameters, layout, taper)
  if (!fitsWidth || !fitsDepth || !keepsCorners) {
    issues.push(
      issue(
        'frontCornerRadius',
        'validation.holderBodyTaperFrontCornerRadiusTooLarge',
      ),
    )
  }
  return issues
}

/**
 * Whether the slanted front fillets keep each front-row corner compartment's
 * floor corner inside the body. A fillet on an edge slanted by θ cuts every
 * horizontal section as an ellipse quadrant reaching `r / cos θ` along each
 * axis. The walls around that corner are thinnest at the underside, where
 * the outer faces have moved in by `slope · bottomThickness` past the floor,
 * so the corner must lie inside the quadrant there. With no taper this is
 * the Phase 1 limit `r ≤ wall · (2 + √2)`.
 */
function bodyTaperFilletKeepsCorners(
  parameters: OpenGridOpenConnectHolderParameters,
  layout: OpenGridOpenConnectHolderLayout,
  taper: OpenGridOpenConnectHolderBottomTaper,
): boolean {
  const radius = parameters.frontCornerRadius
  if (radius <= 0) return true
  const reachX = radius * Math.hypot(1, taper.slope.x)
  const reachY = radius * Math.hypot(1, taper.slope.y)
  const sideWall = (layout.bodyWidth - layout.spanX) / 2
  const wallX = sideWall - taper.slope.x * parameters.bottomThickness
  const wallY =
    parameters.wallThickness - taper.slope.y * parameters.bottomThickness
  if (wallX >= reachX || wallY >= reachY) return true
  const across = (reachX - wallX) / reachX
  const along = (reachY - wallY) / reachY
  return across * across + along * along <= 1 + VALIDATION_TOLERANCE
}

// The taper rules run only while the taper is enabled, so a hidden control
// never reports a layout error.
function bottomTaperIssuesFor(
  parameters: OpenGridOpenConnectHolderParameters,
  layout: OpenGridOpenConnectHolderLayout,
): OpenGridOpenConnectHolderValidationIssue[] {
  const taper = bottomTaperForUnchecked(parameters)
  if (!taper) return []
  const fields = bottomSizeFieldsFor(parameters)
  const fitIssues = bottomTaperFitIssuesFor(parameters, taper, fields)
  if (fitIssues.length > 0 || taper.mode !== 'body') {
    return uniqueFieldIssues(fitIssues)
  }
  return uniqueFieldIssues(
    bodyTaperIssuesFor(parameters, layout, taper, fields),
  )
}

function layoutIssuesFor(
  parameters: OpenGridOpenConnectHolderParameters,
): OpenGridOpenConnectHolderValidationIssue[] {
  const layout = layoutForUnchecked(parameters)
  const issues: OpenGridOpenConnectHolderValidationIssue[] = []
  const maximumRadius = openGridOpenConnectHolderMaximumFrontCornerRadiusFor(
    layout,
    parameters.wallThickness,
  )
  if (parameters.frontCornerRadius - VALIDATION_TOLERANCE > maximumRadius) {
    issues.push(
      issue('frontCornerRadius', 'validation.holderFrontCornerRadiusTooLarge'),
    )
  }
  const skin = openGridOpenConnectHolderSlotSkinFor(parameters)
  if (
    skin + VALIDATION_TOLERANCE <
    OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION.minimumInterfaceSeparation
  ) {
    issues.push(issue('wallThickness', 'validation.holderSkinTooThin'))
  }
  return [
    ...issues,
    ...bottomTaperIssuesFor(parameters, layout),
    ...frontOpeningIssuesFor(parameters, layout),
    ...workspaceIssuesFor(parameters),
  ]
}

const FRONT_OPENING_KEYS = [
  'frontOpeningEnabled',
  'frontOpeningWidth',
  'frontOpeningBottomMargin',
] as const satisfies readonly OpenGridOpenConnectHolderParameterKey[]

const BOTTOM_TAPER_KEYS = [
  'bottomTaperEnabled',
  'bottomTaperMode',
  'bottomWidth',
  'bottomDepth',
  'bottomDiameter',
] as const satisfies readonly OpenGridOpenConnectHolderParameterKey[]

/**
 * A snapshot saved before a feature existed has none of that feature's keys;
 * it loads with the feature disabled at its defaults. A snapshot with only
 * some of them keeps its missing keys, which validation then reports.
 */
function withLegacyKeys(
  value: Record<string, unknown>,
  keys: readonly OpenGridOpenConnectHolderParameterKey[],
): Record<string, unknown> {
  if (keys.some((key) => Object.hasOwn(value, key))) return value
  const defaults = OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS
  return {
    ...value,
    ...Object.fromEntries(keys.map((key) => [key, defaults[key]])),
  }
}

export function validateOpenGridOpenConnectHolderParameters(
  value: unknown,
): OpenGridOpenConnectHolderValidation {
  if (!isRecord(value)) return { valid: false, issues: [issue('parameters')] }
  const snapshot = withLegacyKeys(
    withLegacyKeys(value, FRONT_OPENING_KEYS),
    BOTTOM_TAPER_KEYS,
  )
  const keyIssues = keyIssuesFor(snapshot)
  if (keyIssues.length > 0) return { valid: false, issues: keyIssues }
  const fieldIssues = fieldIssuesFor(snapshot)
  if (fieldIssues.length > 0) return { valid: false, issues: fieldIssues }

  const parameters = { ...snapshot } as OpenGridOpenConnectHolderParameters
  const layoutIssues = layoutIssuesFor(parameters)
  if (layoutIssues.length > 0) return { valid: false, issues: layoutIssues }
  return { valid: true, value: parameters }
}

export function isOpenGridOpenConnectHolderParameters(
  value: unknown,
): value is OpenGridOpenConnectHolderParameters {
  return validateOpenGridOpenConnectHolderParameters(value).valid
}

function shapeTokenFor(
  parameters: OpenGridOpenConnectHolderParameters,
): string {
  if (parameters.compartmentShape === 'circle') {
    return `circle-d${parameters.compartmentDiameter}`
  }
  return `${parameters.compartmentShape}-w${parameters.compartmentWidth}-d${parameters.compartmentDepth}`
}

// Mode and bottom sizes change the geometry only while the taper is enabled.
function bottomTaperTokensFor(
  parameters: OpenGridOpenConnectHolderParameters,
): string[] {
  if (!parameters.bottomTaperEnabled) return []
  const prefix = ['taper', parameters.bottomTaperMode]
  if (parameters.compartmentShape === 'circle') {
    return [...prefix, `d${parameters.bottomDiameter}`]
  }
  return [...prefix, `w${parameters.bottomWidth}`, `d${parameters.bottomDepth}`]
}

// Width and margin change the geometry only while the opening is enabled.
function frontOpeningTokensFor(
  parameters: OpenGridOpenConnectHolderParameters,
): string[] {
  if (!parameters.frontOpeningEnabled) return []
  return [
    `fow${parameters.frontOpeningWidth}`,
    `fob${parameters.frontOpeningBottomMargin}`,
  ]
}

function fileStem(parameters: OpenGridOpenConnectHolderParameters): string {
  return [
    'opengrid-openconnect-holder',
    `x${parameters.columnCount}`,
    `y${parameters.rowCount}`,
    shapeTokenFor(parameters),
    `h${parameters.compartmentHeight}`,
    `b${parameters.bottomThickness}`,
    `t${parameters.wallThickness}`,
    `fr${parameters.frontCornerRadius}`,
    parameters.widthMode,
    `a${parameters.tiltAngle}`,
    `oh${parameters.openConnectHorizontalAlignment}`,
    `ov${parameters.openConnectVerticalAlignment}`,
    ...frontOpeningTokensFor(parameters),
    ...bottomTaperTokensFor(parameters),
  ].join('-')
}

export function openGridOpenConnectHolderFileName(
  parameters: OpenGridOpenConnectHolderParameters,
): string {
  if (!isOpenGridOpenConnectHolderParameters(parameters)) {
    throw new Error('MODEL_PARAMETERS_MISMATCH:opengrid-openconnect-holder')
  }
  return `${fileStem(parameters)}.step`
}

export function openGridOpenConnectHolderStlFileName(
  parameters: OpenGridOpenConnectHolderParameters,
): string {
  return openGridOpenConnectHolderFileName(parameters).replace(
    /\.step$/,
    '.stl',
  )
}
