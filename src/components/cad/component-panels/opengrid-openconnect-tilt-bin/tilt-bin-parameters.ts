import {
  OPENGRID_OPENCONNECT_TILT_BIN_ASSEMBLY_POSES,
  OPENGRID_OPENCONNECT_TILT_BIN_DEFAULT_PARAMETERS,
  OPENGRID_OPENCONNECT_TILT_BIN_DIRECTIONS,
  OPENGRID_OPENCONNECT_TILT_BIN_PARTS,
  OPENGRID_OPENCONNECT_TILT_BIN_TOP_SURFACES,
  openGridOpenConnectTiltBinLayoutFor,
  openGridOpenConnectTiltBinSlotRotationDegreesFor,
  type OpenGridOpenConnectTiltBinDirection,
  type OpenGridOpenConnectTiltBinLayout,
  type OpenGridOpenConnectTiltBinParameters,
} from '../../../../cad-contract/units'
import {
  opengridOpenConnectTiltBinDefinition,
  type ParameterField as ParameterFieldDefinition,
} from '../../../../features/cad/model-catalog'
import type { RawParameters } from '../../workspace/types'
import { parseOpenGridOpenConnectTiltBinRawParameters } from '../../workspace/validation/model-raw-parsers/openconnect-tilt-bin'

export type TiltBinNumericKey =
  'cols' | 'rows' | 'depth' | 'wallThickness' | 'clearance' | 'tiltAngle'

export type TiltBinChoiceKey =
  'part' | 'assemblyPose' | 'topSurface' | 'openConnectDirection'

export type TiltBinChoiceOption = {
  value: string
  labelKey: string
  descriptionKey: string
}

function optionsFor(
  values: readonly string[],
  keyPrefix: string,
): ReadonlyArray<TiltBinChoiceOption> {
  return values.map((value) => ({
    value,
    labelKey: `${keyPrefix}.${value}`,
    descriptionKey: `${keyPrefix}.${value}.description`,
  }))
}

export const TILT_BIN_CHOICE_OPTIONS: Readonly<
  Record<TiltBinChoiceKey, ReadonlyArray<TiltBinChoiceOption>>
> = {
  part: optionsFor(OPENGRID_OPENCONNECT_TILT_BIN_PARTS, 'panel.tiltBin.part'),
  assemblyPose: optionsFor(
    OPENGRID_OPENCONNECT_TILT_BIN_ASSEMBLY_POSES,
    'panel.tiltBin.pose',
  ),
  topSurface: optionsFor(
    OPENGRID_OPENCONNECT_TILT_BIN_TOP_SURFACES,
    'panel.tiltBin.topSurface',
  ),
  openConnectDirection: optionsFor(
    OPENGRID_OPENCONNECT_TILT_BIN_DIRECTIONS,
    'panel.tiltBin.direction',
  ),
}

export const TILT_BIN_SIZE_FIELD_KEYS = [
  'cols',
  'rows',
  'depth',
] as const satisfies readonly TiltBinNumericKey[]

export const TILT_BIN_FIT_FIELD_KEYS = [
  'wallThickness',
  'clearance',
  'tiltAngle',
] as const satisfies readonly TiltBinNumericKey[]

export function tiltBinFieldFor(
  key: TiltBinNumericKey,
): ParameterFieldDefinition {
  const field = opengridOpenConnectTiltBinDefinition.parameterSchema.find(
    (candidate) => candidate.key === key,
  )
  if (!field) throw new Error(`TILT_BIN_FIELD_MISSING:${key}`)
  return field
}

/** The raw value of a field, or its default before the first edit. */
export function tiltBinRawValueFor(
  rawParameters: RawParameters,
  key: TiltBinNumericKey | TiltBinChoiceKey,
): string {
  return (
    rawParameters[key] ??
    String(OPENGRID_OPENCONNECT_TILT_BIN_DEFAULT_PARAMETERS[key])
  )
}

function parametersForRawParameters(
  rawParameters: RawParameters,
): OpenGridOpenConnectTiltBinParameters | null {
  const parsed = parseOpenGridOpenConnectTiltBinRawParameters(rawParameters)
  if (!parsed.valid) return null
  return parsed.value as OpenGridOpenConnectTiltBinParameters
}

function layoutForRawParameters(
  rawParameters: RawParameters,
): OpenGridOpenConnectTiltBinLayout | null {
  const parameters = parametersForRawParameters(rawParameters)
  if (!parameters) return null
  return openGridOpenConnectTiltBinLayoutFor(parameters)
}

function oneDecimal(value: number): string {
  return value.toFixed(1)
}

export type TiltBinKeepOutReadout = {
  drop: string
  reach: string
}

/**
 * The tilted swing envelope from the contract's keep-out formulas, in mm to
 * one decimal, or null while the input is invalid.
 */
export function tiltBinKeepOutReadoutFor(
  rawParameters: RawParameters,
): TiltBinKeepOutReadout | null {
  const layout = layoutForRawParameters(rawParameters)
  if (!layout) return null
  return {
    drop: oneDecimal(layout.keepOut.drop),
    reach: oneDecimal(layout.keepOut.reach),
  }
}

export type TiltBinLiteTopReadout = {
  cells: number
  frontStrip: string
}

/** Whole Lite cells on the housing top and the solid strip in front of them. */
export function tiltBinLiteTopReadoutFor(
  rawParameters: RawParameters,
): TiltBinLiteTopReadout | null {
  const layout = layoutForRawParameters(rawParameters)
  if (!layout || layout.lite.cellCount === 0) return null
  return {
    cells: layout.lite.cellCount,
    frontStrip: oneDecimal(layout.lite.frontStrip),
  }
}

/** The pose only shapes the preview-only assembly. */
export function tiltBinPoseControlDisabledFor(
  rawParameters: RawParameters,
): boolean {
  return tiltBinRawValueFor(rawParameters, 'part') !== 'assembly'
}

export function tiltBinChoiceDescriptionKeyFor(
  key: TiltBinChoiceKey,
  rawParameters: RawParameters,
): string {
  const current = tiltBinRawValueFor(rawParameters, key)
  const options = TILT_BIN_CHOICE_OPTIONS[key]
  const selected = options.find((option) => option.value === current)
  return (selected ?? options[0]!).descriptionKey
}

/**
 * The slot rotation about the plate normal for the chosen direction, which
 * the panel's plate sketch turns its lock arrow by; 0 for an unknown value.
 */
export function tiltBinSlotRotationDegreesFor(
  rawParameters: RawParameters,
): number {
  const direction = tiltBinRawValueFor(rawParameters, 'openConnectDirection')
  const known = (
    OPENGRID_OPENCONNECT_TILT_BIN_DIRECTIONS as readonly string[]
  ).includes(direction)
  if (!known) return 0
  return openGridOpenConnectTiltBinSlotRotationDegreesFor(
    direction as OpenGridOpenConnectTiltBinDirection,
  )
}
