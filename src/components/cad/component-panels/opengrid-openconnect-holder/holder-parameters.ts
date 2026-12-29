import {
  OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS,
  openGridOpenConnectHolderLayoutFor,
  validateOpenGridOpenConnectHolderParameters,
  type OpenGridOpenConnectHolderLayout,
  type OpenGridOpenConnectHolderParameters,
  type OpenGridOpenConnectHolderShape,
  type OpenGridOpenConnectHolderWidthMode,
} from '../../../../cad-contract/units'
import {
  opengridOpenConnectHolderDefinition,
  type ParameterField as ParameterFieldDefinition,
} from '../../../../features/cad/model-catalog'
import type { RawParameters } from '../../workspace/types'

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

export function holderLayoutForRawParameters(
  rawParameters: RawParameters,
): OpenGridOpenConnectHolderLayout | null {
  const defaults = OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS
  const numberFor = (key: HolderNumericKey): number =>
    Number(rawParameters[key] ?? String(defaults[key]))
  const candidate = {
    compartmentShape: holderShapeForRawParameters(rawParameters),
    columnCount: numberFor('columnCount'),
    rowCount: numberFor('rowCount'),
    compartmentWidth: numberFor('compartmentWidth'),
    compartmentDepth: numberFor('compartmentDepth'),
    compartmentDiameter: numberFor('compartmentDiameter'),
    compartmentHeight: numberFor('compartmentHeight'),
    wallThickness: numberFor('wallThickness'),
    bottomThickness: numberFor('bottomThickness'),
    frontCornerRadius: numberFor('frontCornerRadius'),
    widthMode: holderWidthModeForRawParameters(rawParameters),
    tiltAngle: numberFor('tiltAngle'),
    openConnectHorizontalAlignment: defaults.openConnectHorizontalAlignment,
    openConnectVerticalAlignment: defaults.openConnectVerticalAlignment,
  } satisfies OpenGridOpenConnectHolderParameters
  const validation = validateOpenGridOpenConnectHolderParameters(candidate)
  return validation.valid
    ? openGridOpenConnectHolderLayoutFor(validation.value)
    : null
}
