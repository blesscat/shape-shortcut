import type { RawParameters } from '../../types'
import type { DiagnosticParams } from '../../../../../cad-contract/diagnostics'
import {
  isOpenConnectHorizontalAlignment,
  isOpenConnectVerticalAlignment,
} from '../../../../../cad-contract/units/openconnect-alignment'
import {
  OPENGRID_OPENCONNECT_HOLDER_BOTTOM_TAPER_MODES,
  OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION,
  OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS,
  OPENGRID_OPENCONNECT_HOLDER_PARAMETER_KEYS,
  OPENGRID_OPENCONNECT_HOLDER_SHAPES,
  OPENGRID_OPENCONNECT_HOLDER_WIDTH_MODES,
  parseDimensionInput,
  parseFiniteDecimalInput,
  validateModelParameters,
  type ModelParameterKey,
  type ModelParameterValues,
  type OpenGridOpenConnectHolderBottomTaperMode,
  type OpenGridOpenConnectHolderParameters,
  type OpenGridOpenConnectHolderShape,
  type OpenGridOpenConnectHolderWidthMode,
} from '../../../../../cad-contract/units'
import { modelParameterFieldFromDiagnostic } from '../raw-input-parsers'

type ParseResult =
  | { valid: true; value: ModelParameterValues }
  | {
      valid: false
      messageId: string
      field?: ModelParameterKey
      params?: DiagnosticParams
    }

const INTEGER_KEYS = ['columnCount', 'rowCount'] as const
const DECIMAL_KEYS = [
  'compartmentWidth',
  'compartmentDepth',
  'compartmentDiameter',
  'compartmentHeight',
  'wallThickness',
  'bottomThickness',
  'frontCornerRadius',
  'tiltAngle',
] as const
// Raw input saved before the front opening existed has none of these keys;
// it reads as the default, disabled opening.
const FRONT_OPENING_DECIMAL_KEYS = [
  'frontOpeningWidth',
  'frontOpeningBottomMargin',
] as const
// Raw input saved before the bottom taper existed has none of these keys;
// it reads as the default, disabled taper.
const BOTTOM_TAPER_DECIMAL_KEYS = [
  'bottomWidth',
  'bottomDepth',
  'bottomDiameter',
] as const
const OPTIONAL_KEYS: readonly ModelParameterKey[] = [
  'frontOpeningEnabled',
  ...FRONT_OPENING_DECIMAL_KEYS,
  'bottomTaperEnabled',
  'bottomTaperMode',
  ...BOTTOM_TAPER_DECIMAL_KEYS,
]

type HiddenDecimalKey =
  | (typeof FRONT_OPENING_DECIMAL_KEYS)[number]
  | (typeof BOTTOM_TAPER_DECIMAL_KEYS)[number]

const BOTTOM_EXTENT_RANGE = [
  OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION.minBottomExtent,
  OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION.maxBottomExtent,
] as const

const HIDDEN_DECIMAL_RANGES = {
  frontOpeningWidth: [
    OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION.minFrontOpeningWidth,
    OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION.maxFrontOpeningWidth,
  ],
  frontOpeningBottomMargin: [
    OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION.minFrontOpeningBottomMargin,
    OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION.maxFrontOpeningBottomMargin,
  ],
  bottomWidth: BOTTOM_EXTENT_RANGE,
  bottomDepth: BOTTOM_EXTENT_RANGE,
  bottomDiameter: BOTTOM_EXTENT_RANGE,
} as const satisfies Record<HiddenDecimalKey, readonly [number, number]>

/**
 * A value of an optional feature (front opening or bottom taper), or null
 * when it is invalid. An absent key reads as its default. While its control
 * is hidden (the feature is off, or the field belongs to another shape), an
 * unparseable or out-of-range value also falls back to the default rather
 * than blocking generation with an error the user cannot see.
 */
function hiddenDecimalValueFor(
  raw: RawParameters,
  field: HiddenDecimalKey,
  shown: boolean,
): number | null {
  const fallback = OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS[field]
  const rawValue = raw[field]
  if (rawValue === undefined) return fallback
  const parsed = parseFiniteDecimalInput(rawValue)
  if (shown) return parsed
  const [minimum, maximum] = HIDDEN_DECIMAL_RANGES[field]
  if (parsed === null || parsed < minimum || parsed > maximum) return fallback
  return parsed
}

function isBottomTaperMode(
  value: unknown,
): value is OpenGridOpenConnectHolderBottomTaperMode {
  return (
    OPENGRID_OPENCONNECT_HOLDER_BOTTOM_TAPER_MODES as readonly unknown[]
  ).includes(value)
}

/** The taper mode, falling back to the default while the taper is off. */
function bottomTaperModeFor(
  raw: RawParameters,
  enabled: boolean,
): OpenGridOpenConnectHolderBottomTaperMode | null {
  const fallback =
    OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS.bottomTaperMode
  const rawValue = raw.bottomTaperMode
  if (rawValue === undefined) return fallback
  if (isBottomTaperMode(rawValue)) return rawValue
  return enabled ? null : fallback
}

// The panel shows only the bottom size fields of the selected shape.
function isBottomSizeShown(
  raw: RawParameters,
  field: (typeof BOTTOM_TAPER_DECIMAL_KEYS)[number],
): boolean {
  const isCircle = raw.compartmentShape === 'circle'
  return isCircle === (field === 'bottomDiameter')
}

/** A boolean toggle; an absent key reads as its default. */
function toggleValueFor(
  raw: RawParameters,
  field: 'frontOpeningEnabled' | 'bottomTaperEnabled',
): boolean | null {
  const rawValue =
    raw[field] ?? String(OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS[field])
  if (rawValue !== 'true' && rawValue !== 'false') return null
  return rawValue === 'true'
}

function invalid(field: ModelParameterKey): ParseResult {
  return { valid: false, messageId: 'validation.invalid', field }
}

function isShape(value: unknown): value is OpenGridOpenConnectHolderShape {
  return (OPENGRID_OPENCONNECT_HOLDER_SHAPES as readonly unknown[]).includes(
    value,
  )
}

function isWidthMode(
  value: unknown,
): value is OpenGridOpenConnectHolderWidthMode {
  return (
    OPENGRID_OPENCONNECT_HOLDER_WIDTH_MODES as readonly unknown[]
  ).includes(value)
}

export function parseOpenGridOpenConnectHolderRawParameters(
  raw: RawParameters,
): ParseResult {
  const missingField = OPENGRID_OPENCONNECT_HOLDER_PARAMETER_KEYS.find(
    (field) => !OPTIONAL_KEYS.includes(field) && raw[field] === undefined,
  )
  if (missingField) return invalid(missingField)

  const numbers: Partial<Record<ModelParameterKey, number>> = {}
  for (const field of INTEGER_KEYS) {
    const parsed = parseDimensionInput(raw[field] ?? '')
    if (parsed === null) return invalid(field)
    numbers[field] = parsed
  }
  for (const field of DECIMAL_KEYS) {
    const parsed = parseFiniteDecimalInput(raw[field] ?? '')
    if (parsed === null) return invalid(field)
    numbers[field] = parsed
  }
  const frontOpeningEnabled = toggleValueFor(raw, 'frontOpeningEnabled')
  if (frontOpeningEnabled === null) return invalid('frontOpeningEnabled')
  for (const field of FRONT_OPENING_DECIMAL_KEYS) {
    const parsed = hiddenDecimalValueFor(raw, field, frontOpeningEnabled)
    if (parsed === null) return invalid(field)
    numbers[field] = parsed
  }
  const bottomTaperEnabled = toggleValueFor(raw, 'bottomTaperEnabled')
  if (bottomTaperEnabled === null) return invalid('bottomTaperEnabled')
  const bottomTaperMode = bottomTaperModeFor(raw, bottomTaperEnabled)
  if (bottomTaperMode === null) return invalid('bottomTaperMode')
  for (const field of BOTTOM_TAPER_DECIMAL_KEYS) {
    const shown = bottomTaperEnabled && isBottomSizeShown(raw, field)
    const parsed = hiddenDecimalValueFor(raw, field, shown)
    if (parsed === null) return invalid(field)
    numbers[field] = parsed
  }

  const {
    compartmentShape,
    widthMode,
    openConnectHorizontalAlignment,
    openConnectVerticalAlignment,
  } = raw
  if (!isShape(compartmentShape)) return invalid('compartmentShape')
  if (!isWidthMode(widthMode)) return invalid('widthMode')
  if (!isOpenConnectHorizontalAlignment(openConnectHorizontalAlignment)) {
    return invalid('openConnectHorizontalAlignment')
  }
  if (!isOpenConnectVerticalAlignment(openConnectVerticalAlignment)) {
    return invalid('openConnectVerticalAlignment')
  }

  const parameters = {
    ...numbers,
    compartmentShape,
    widthMode,
    frontOpeningEnabled,
    bottomTaperEnabled,
    bottomTaperMode,
    openConnectHorizontalAlignment,
    openConnectVerticalAlignment,
  } as OpenGridOpenConnectHolderParameters
  const validation = validateModelParameters(
    'opengrid-openconnect-holder',
    parameters,
  )
  if (!validation.valid) {
    const issue = validation.issues[0]
    const invalidResult = {
      valid: false as const,
      messageId: issue?.messageId ?? 'validation.invalid',
      field: modelParameterFieldFromDiagnostic(issue?.field),
    }
    if (!issue?.params) return invalidResult
    return { ...invalidResult, params: issue.params }
  }
  return { valid: true, value: validation.value.parameters }
}
