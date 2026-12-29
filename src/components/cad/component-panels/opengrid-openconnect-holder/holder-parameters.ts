import {
  OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS,
  isOpenGridOpenConnectHolderParameters,
  openGridOpenConnectHolderLayoutFor,
  type OpenGridOpenConnectHolderLayout,
  type OpenGridOpenConnectHolderShape,
  type OpenGridOpenConnectHolderWidthMode,
} from '../../../../cad-contract/units'
import {
  opengridOpenConnectHolderDefinition,
  type ParameterField as ParameterFieldDefinition,
} from '../../../../features/cad/model-catalog'
import type { RawParameters } from '../../workspace/types'
import { parseOpenGridOpenConnectHolderRawParameters } from '../../workspace/validation/model-raw-parsers/openconnect-holder'

export type HolderNumericKey =
  | 'columnCount'
  | 'rowCount'
  | 'compartmentWidth'
  | 'compartmentDepth'
  | 'compartmentDiameter'
  | 'compartmentHeight'
  | 'wallThickness'
  | 'bottomThickness'
  | 'frontCornerRadius'
  | 'tiltAngle'
  | 'frontOpeningWidth'
  | 'frontOpeningBottomMargin'

export const HOLDER_SHAPE_OPTIONS: ReadonlyArray<{
  value: OpenGridOpenConnectHolderShape
  labelKey: string
}> = [
  { value: 'rectangle', labelKey: 'panel.organizerBox.shape.rectangle' },
  { value: 'circle', labelKey: 'panel.organizerBox.shape.circle' },
  { value: 'ellipse', labelKey: 'panel.organizerBox.shape.ellipse' },
]

export const HOLDER_WIDTH_MODE_OPTIONS: ReadonlyArray<{
  value: OpenGridOpenConnectHolderWidthMode
  labelKey: string
  descriptionKey: string
}> = [
  {
    value: 'minimum',
    labelKey: 'panel.openConnectHolder.widthMode.minimum',
    descriptionKey: 'panel.openConnectHolder.widthMode.minimumDescription',
  },
  {
    value: 'tile-multiple',
    labelKey: 'panel.openConnectHolder.widthMode.tileMultiple',
    descriptionKey: 'panel.openConnectHolder.widthMode.tileMultipleDescription',
  },
]

export const HOLDER_BODY_FIELD_KEYS = [
  'compartmentHeight',
  'wallThickness',
  'bottomThickness',
  'frontCornerRadius',
] as const satisfies readonly HolderNumericKey[]

/** Shown only while the front opening is enabled. */
export const HOLDER_FRONT_OPENING_FIELD_KEYS = [
  'frontOpeningWidth',
  'frontOpeningBottomMargin',
] as const satisfies readonly HolderNumericKey[]

export function holderFrontOpeningEnabledForRawParameters(
  rawParameters: RawParameters,
): boolean {
  return rawParameters.frontOpeningEnabled === 'true'
}

export function holderFieldFor(
  key: HolderNumericKey,
): ParameterFieldDefinition {
  const field = opengridOpenConnectHolderDefinition.parameterSchema.find(
    (candidate) => candidate.key === key,
  )
  if (!field) throw new Error(`OPENCONNECT_HOLDER_FIELD_MISSING:${key}`)
  return field
}

export function holderValueFor(
  rawParameters: RawParameters,
  field: ParameterFieldDefinition,
): string {
  return rawParameters[field.key] ?? String(field.defaultValue)
}

export function holderShapeForRawParameters(
  rawParameters: RawParameters,
): OpenGridOpenConnectHolderShape {
  const option = HOLDER_SHAPE_OPTIONS.find(
    (candidate) => candidate.value === rawParameters.compartmentShape,
  )
  return (
    option?.value ??
    OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS.compartmentShape
  )
}

export function holderWidthModeForRawParameters(
  rawParameters: RawParameters,
): OpenGridOpenConnectHolderWidthMode {
  const option = HOLDER_WIDTH_MODE_OPTIONS.find(
    (candidate) => candidate.value === rawParameters.widthMode,
  )
  return (
    option?.value ?? OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS.widthMode
  )
}

/** Only the dimension controls of the selected shape are shown. */
export function holderShapeFieldKeysForRawParameters(
  rawParameters: RawParameters,
): ReadonlyArray<HolderNumericKey> {
  if (holderShapeForRawParameters(rawParameters) === 'circle') {
    return ['compartmentDiameter']
  }
  return ['compartmentWidth', 'compartmentDepth']
}

/**
 * The derived layout for the interface summary, or null while the raw input
 * would not generate (an empty field, an unknown shape, or a layout the
 * contract rejects), so the panel never shows a layout it will not build.
 */
export function holderLayoutForRawParameters(
  rawParameters: RawParameters,
): OpenGridOpenConnectHolderLayout | null {
  const parsed = parseOpenGridOpenConnectHolderRawParameters(rawParameters)
  if (!parsed.valid) return null
  if (!isOpenGridOpenConnectHolderParameters(parsed.value)) return null
  return openGridOpenConnectHolderLayoutFor(parsed.value)
}
