import { DEFAULT_MODEL_COLORS } from '../../../cad-contract/model-colors'
import type { ComponentThreeMfMeta } from '../../../cad-contract/three-mf'

/**
 * The 3MF package metadata of the OpenGrid Stackable Box component. The exporter fills in
 * the source file name of the package it is writing.
 */
export const threeMfMeta: ComponentThreeMfMeta = {
  modelId: 'opengrid-stackable-box',
  modelSettingsName: 'opengrid-stackable-box',
  platerName: 'OpenGrid Stackable Box',
  baseMaterialName: 'Box Body',
  baseMaterialColor: DEFAULT_MODEL_COLORS.primary,
  accentMaterialName: 'Box Rim',
  accentMaterialColor: DEFAULT_MODEL_COLORS.secondary,
  accentPartName: 'rim',
}
