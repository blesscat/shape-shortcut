import { DEFAULT_MODEL_COLORS } from '../../../cad-contract/model-colors'
import type { ComponentThreeMfMeta } from '../../../cad-contract/three-mf'

/**
 * The 3MF package metadata of the OpenGrid Divider component. The exporter fills in
 * the source file name of the package it is writing.
 */
export const threeMfMeta: ComponentThreeMfMeta = {
  modelId: 'opengrid-divider',
  modelSettingsName: 'opengrid-divider',
  platerName: 'OpenGrid Divider',
  baseMaterialName: 'Divider Body',
  baseMaterialColor: DEFAULT_MODEL_COLORS.primary,
  accentMaterialName: 'Divider Rim',
  accentMaterialColor: DEFAULT_MODEL_COLORS.secondary,
  accentPartName: 'rim',
}
