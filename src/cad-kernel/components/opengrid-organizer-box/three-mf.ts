import { DEFAULT_MODEL_COLORS } from '../../../cad-contract/model-colors'
import type { ComponentThreeMfMeta } from '../../../cad-contract/three-mf'

/**
 * The 3MF package metadata of the OpenGrid Organizer Box component. The exporter fills in
 * the source file name of the package it is writing.
 */
export const threeMfMeta: ComponentThreeMfMeta = {
  modelId: 'opengrid-organizer-box',
  modelSettingsName: 'opengrid-organizer-box',
  platerName: 'OpenGrid Organizer Box',
  baseMaterialName: 'Organizer Body',
  baseMaterialColor: DEFAULT_MODEL_COLORS.primary,
  accentMaterialName: 'Organizer Rim',
  accentMaterialColor: DEFAULT_MODEL_COLORS.secondary,
  accentPartName: 'rim',
}
