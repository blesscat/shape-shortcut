import {
  OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION,
  OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS,
  isOpenGridOpenConnectHolderParameters,
  parseFiniteDecimalInput,
  openGridOpenConnectHolderLayoutFor,
  type OpenGridOpenConnectHolderBottomTaperMode,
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
  | 'bottomWidth'
  | 'bottomDepth'
  | 'bottomDiameter'

type HolderBottomSizeKey = 'bottomWidth' | 'bottomDepth' | 'bottomDiameter'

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

export const HOLDER_BOTTOM_TAPER_MODE_OPTIONS: ReadonlyArray<{
  value: OpenGridOpenConnectHolderBottomTaperMode
  labelKey: string
  descriptionKey: string
}> = [
  {
    value: 'cavity',
    labelKey: 'panel.openConnectHolder.bottomTaperMode.cavity',
    descriptionKey: 'panel.openConnectHolder.bottomTaperMode.cavityDescription',
  },
  {
    value: 'body',
    labelKey: 'panel.openConnectHolder.bottomTaperMode.body',
    descriptionKey: 'panel.openConnectHolder.bottomTaperMode.bodyDescription',
  },
]

export function holderBottomTaperEnabledForRawParameters(
  rawParameters: RawParameters,
): boolean {
  return rawParameters.bottomTaperEnabled === 'true'
}

export function holderBottomTaperModeForRawParameters(
  rawParameters: RawParameters,
): OpenGridOpenConnectHolderBottomTaperMode {
  const option = HOLDER_BOTTOM_TAPER_MODE_OPTIONS.find(
    (candidate) => candidate.value === rawParameters.bottomTaperMode,
  )
  return (
    option?.value ??
    OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS.bottomTaperMode
  )
}

const TOP_SIZE_KEY_FOR_BOTTOM = {
  bottomWidth: 'compartmentWidth',
  bottomDepth: 'compartmentDepth',
  bottomDiameter: 'compartmentDiameter',
} as const satisfies Record<HolderBottomSizeKey, HolderNumericKey>

/** Only the bottom size controls of the selected shape are shown. */
export function holderBottomTaperFieldKeysForRawParameters(
  rawParameters: RawParameters,
): ReadonlyArray<HolderBottomSizeKey> {
  if (holderShapeForRawParameters(rawParameters) === 'circle') {
    return ['bottomDiameter']
  }
  return ['bottomWidth', 'bottomDepth']
}

/**
 * The bottom sizes to set when the taper is turned on: each shown bottom
 * field becomes the seed share of its top size, rounded to 0.01 mm. A top
 * size that does not parse leaves its bottom field as it is.
 */
export function holderBottomTaperSeedForRawParameters(
  rawParameters: RawParameters,
): ReadonlyArray<[HolderBottomSizeKey, string]> {
  const { bottomTaperSeedRatio: ratio, minBottomExtent } =
    OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION
  const seeds: [HolderBottomSizeKey, string][] = []
  for (const key of holderBottomTaperFieldKeysForRawParameters(rawParameters)) {
    const top = parseFiniteDecimalInput(
      holderValueFor(
        rawParameters,
        holderFieldFor(TOP_SIZE_KEY_FOR_BOTTOM[key]),
      ),
    )
    if (top === null) continue
    // A tiny top seeds the smallest bottom size rather than an invalid one.
    const seed = Math.max(minBottomExtent, Math.round(top * ratio * 100) / 100)
    seeds.push([key, String(seed)])
  }
  return seeds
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
