import type { RawParameters } from '../../types'
import type { DiagnosticParams } from '../../../../../cad-contract/diagnostics'
import {
  isOpenConnectHorizontalAlignment,
  isOpenConnectVerticalAlignment,
} from '../../../../../cad-contract/units/openconnect-alignment'
import {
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
    (field) => raw[field] === undefined,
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
