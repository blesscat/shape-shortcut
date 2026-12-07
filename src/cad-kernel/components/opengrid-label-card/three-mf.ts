import { DEFAULT_MODEL_COLORS } from '../../../cad-contract/model-colors'
import type { ComponentThreeMfMeta } from '../../../cad-contract/three-mf'

/**
 * The 3MF package metadata of the OpenGrid Label Card component. The exporter fills in
 * the source file name of the package it is writing.
 */
export const threeMfMeta: ComponentThreeMfMeta = {
  modelId: 'opengrid-label-card',
  modelSettingsName: 'opengrid-label-card',
  platerName: 'OpenGrid Label Card',
  baseMaterialName: 'Label Card Body',
  baseMaterialColor: DEFAULT_MODEL_COLORS.primary,
  accentMaterialName: 'Label Card Accent',
  accentMaterialColor: DEFAULT_MODEL_COLORS.secondary,
  accentPartName: 'accent',
}
