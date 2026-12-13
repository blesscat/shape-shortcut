import { DEFAULT_MODEL_COLORS } from '../../../cad-contract/model-colors'
import type { ComponentThreeMfMeta } from '../../../cad-contract/three-mf'

/**
 * The 3MF package metadata of the Card Box component. The exporter fills in
 * the source file name of the package it is writing.
 */
export const threeMfMeta: ComponentThreeMfMeta = {
  modelId: 'card-box',
  modelSettingsName: 'card-box',
  platerName: 'Card Box',
  baseMaterialName: 'Card Box Body',
  baseMaterialColor: DEFAULT_MODEL_COLORS.primary,
  accentMaterialName: 'Card Box Accent',
  accentMaterialColor: DEFAULT_MODEL_COLORS.secondary,
  accentPartName: 'accent',
}
