import type { RawParameters } from '../../types'
import type { DiagnosticParams } from '../../../../../cad-contract/diagnostics'
import {
  OPENGRID_OPENCONNECT_TILT_BIN_ASSEMBLY_POSES,
  OPENGRID_OPENCONNECT_TILT_BIN_DIRECTIONS,
  OPENGRID_OPENCONNECT_TILT_BIN_PARAMETER_KEYS,
  OPENGRID_OPENCONNECT_TILT_BIN_PARTS,
  OPENGRID_OPENCONNECT_TILT_BIN_TOP_SURFACES,
  parseDimensionInput,
  parseFiniteDecimalInput,
  validateModelParameters,
  type ModelParameterKey,
  type ModelParameterValues,
  type OpenGridOpenConnectTiltBinParameters,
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

const INTEGER_KEYS = ['cols', 'rows'] as const
const DECIMAL_KEYS = [
  'depth',
  'wallThickness',
  'clearance',
  'tiltAngle',
] as const
const CHOICES = {
  part: OPENGRID_OPENCONNECT_TILT_BIN_PARTS,
  assemblyPose: OPENGRID_OPENCONNECT_TILT_BIN_ASSEMBLY_POSES,
  topSurface: OPENGRID_OPENCONNECT_TILT_BIN_TOP_SURFACES,
  openConnectDirection: OPENGRID_OPENCONNECT_TILT_BIN_DIRECTIONS,
} as const

function invalid(field: ModelParameterKey): ParseResult {
  return { valid: false, messageId: 'validation.invalid', field }
}

/** Parses the panel's raw strings, then runs the contract validation. */
export function parseOpenGridOpenConnectTiltBinRawParameters(
  raw: RawParameters,
): ParseResult {
  const missingField = OPENGRID_OPENCONNECT_TILT_BIN_PARAMETER_KEYS.find(
    (field) => raw[field] === undefined,
  )
  if (missingField) return invalid(missingField)

  const values: Partial<Record<ModelParameterKey, number | string>> = {}
  for (const field of INTEGER_KEYS) {
    const parsed = parseDimensionInput(raw[field] ?? '')
    if (parsed === null) return invalid(field)
    values[field] = parsed
  }
  for (const field of DECIMAL_KEYS) {
    const parsed = parseFiniteDecimalInput(raw[field] ?? '')
    if (parsed === null) return invalid(field)
    values[field] = parsed
  }
  for (const [field, options] of Object.entries(CHOICES)) {
    const value = raw[field as keyof typeof CHOICES] ?? ''
    if (!(options as readonly string[]).includes(value)) {
      return invalid(field as keyof typeof CHOICES)
    }
    values[field as keyof typeof CHOICES] = value
  }

  const validation = validateModelParameters(
    'opengrid-openconnect-tilt-bin',
    values as OpenGridOpenConnectTiltBinParameters,
  )
  if (!validation.valid) {
    const issue = validation.issues[0]
    return {
      valid: false,
      messageId: issue?.messageId ?? 'validation.invalid',
      field: modelParameterFieldFromDiagnostic(issue?.field),
      ...(issue?.params ? { params: issue.params } : {}),
    }
  }
  return { valid: true, value: validation.value.parameters }
}
