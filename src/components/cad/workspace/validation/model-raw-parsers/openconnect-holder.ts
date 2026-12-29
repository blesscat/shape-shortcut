import type { RawParameters } from '../../types'
import type { DiagnosticParams } from '../../../../../cad-contract/diagnostics'
import {
  isOpenConnectHorizontalAlignment,
  isOpenConnectVerticalAlignment,
} from '../../../../../cad-contract/units/openconnect-alignment'
import {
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
const OPTIONAL_KEYS: readonly ModelParameterKey[] = [
  'frontOpeningEnabled',
  ...FRONT_OPENING_DECIMAL_KEYS,
]

const FRONT_OPENING_RANGES = {
  frontOpeningWidth: [
    OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION.minFrontOpeningWidth,
    OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION.maxFrontOpeningWidth,
  ],
  frontOpeningBottomMargin: [
    OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION.minFrontOpeningBottomMargin,
    OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION.maxFrontOpeningBottomMargin,
  ],
} as const satisfies Record<
  (typeof FRONT_OPENING_DECIMAL_KEYS)[number],
  readonly [number, number]
>

/**
 * A front-opening value, or null when it is invalid. An absent key reads as
 * its default. While the opening is off its controls are hidden, so an
 * unparseable or out-of-range hidden value also falls back to the default
 * rather than blocking generation with an error the user cannot see.
 */
function frontOpeningValueFor(
  raw: RawParameters,
  field: (typeof FRONT_OPENING_DECIMAL_KEYS)[number],
  enabled: boolean,
): number | null {
  const fallback = OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS[field]
  const rawValue = raw[field]
  if (rawValue === undefined) return fallback
  const parsed = parseFiniteDecimalInput(rawValue)
  if (enabled) return parsed
  const [minimum, maximum] = FRONT_OPENING_RANGES[field]
  if (parsed === null || parsed < minimum || parsed > maximum) return fallback
  return parsed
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
  const frontOpeningRaw =
    raw.frontOpeningEnabled ??
    String(OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS.frontOpeningEnabled)
  if (frontOpeningRaw !== 'true' && frontOpeningRaw !== 'false') {
    return invalid('frontOpeningEnabled')
  }
  const frontOpeningEnabled = frontOpeningRaw === 'true'
  for (const field of FRONT_OPENING_DECIMAL_KEYS) {
    const parsed = frontOpeningValueFor(raw, field, frontOpeningEnabled)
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
