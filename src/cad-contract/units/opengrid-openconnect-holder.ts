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
  maxCount: 20,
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

/**
 * The widest accepted front opening: each side keeps
 * `max(frontCornerRadius + 0.05, wallThickness)` of front wall, so the cut
 * clears the front fillets and never leaves a sliver of side wall.
 */
export function openGridOpenConnectHolderMaximumFrontOpeningWidthFor(
  layout: Pick<OpenGridOpenConnectHolderLayout, 'outerWidth'>,
  parameters: Pick<
    OpenGridOpenConnectHolderParameters,
    'frontCornerRadius' | 'wallThickness'
  >,
): number {
  const filletClearance =
    parameters.frontCornerRadius +
    OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION.frontCornerStraightLength
  const sideMargin = Math.max(filletClearance, parameters.wallThickness)
  return layout.outerWidth - 2 * sideMargin
}

function frontOpeningForUnchecked(
  parameters: OpenGridOpenConnectHolderParameters,
  layout: OpenGridOpenConnectHolderLayout,
): OpenGridOpenConnectHolderFrontOpening {
  const configuration = OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION
  const halfWidth = parameters.frontOpeningWidth / 2
  const frontRowReach =
    layout.compartmentEnvelope.y * configuration.frontOpeningRowDepthFraction
  return {
    min: [
      -halfWidth,
      -layout.bodyDepth,
      parameters.bottomThickness + parameters.frontOpeningBottomMargin,
    ],
    max: [
      halfWidth,
      -layout.bodyDepth + parameters.wallThickness + frontRowReach,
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
    ...frontOpeningIssuesFor(parameters, layout),
    ...workspaceIssuesFor(parameters),
  ]
}

const FRONT_OPENING_KEYS = [
  'frontOpeningEnabled',
  'frontOpeningWidth',
  'frontOpeningBottomMargin',
] as const satisfies readonly OpenGridOpenConnectHolderParameterKey[]

/**
 * A Phase 1 snapshot has none of the front-opening keys; it loads with the
 * opening disabled at the default width and margin. A snapshot with only
 * some of them keeps its missing keys, which validation then reports.
 */
function withLegacyFrontOpening(
  value: Record<string, unknown>,
): Record<string, unknown> {
  if (FRONT_OPENING_KEYS.some((key) => Object.hasOwn(value, key))) return value
  const defaults = OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS
  return {
    ...value,
    frontOpeningEnabled: defaults.frontOpeningEnabled,
    frontOpeningWidth: defaults.frontOpeningWidth,
    frontOpeningBottomMargin: defaults.frontOpeningBottomMargin,
  }
}

export function validateOpenGridOpenConnectHolderParameters(
  value: unknown,
): OpenGridOpenConnectHolderValidation {
  if (!isRecord(value)) return { valid: false, issues: [issue('parameters')] }
  const snapshot = withLegacyFrontOpening(value)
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
