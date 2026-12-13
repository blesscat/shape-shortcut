import { DEFAULT_MODEL_COLORS } from '../../../cad-contract/model-colors'
import type { ComponentThreeMfMeta } from '../../../cad-contract/three-mf'

/**
 * The 3MF package metadata of the OpenGrid Stackable Cylinder component. The exporter fills in
 * the source file name of the package it is writing.
 */
export const threeMfMeta: ComponentThreeMfMeta = {
  modelId: 'opengrid-stackable-cylinder',
  modelSettingsName: 'opengrid-stackable-cylinder',
  platerName: 'OpenGrid Stackable Cylinder',
  baseMaterialName: 'Cylinder Body',
  baseMaterialColor: DEFAULT_MODEL_COLORS.primary,
  accentMaterialName: 'Cylinder Rim',
  accentMaterialColor: DEFAULT_MODEL_COLORS.secondary,
  accentPartName: 'rim',
}
