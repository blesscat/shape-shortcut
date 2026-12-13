import {
  GAME_BOX_CONFIGURATION,
  gameBoxModuleCardDepthKey,
  gameBoxModuleDiceCountKey,
  gameBoxModuleDiceSizeKey,
  gameBoxModuleMiniCardHeightKey,
  gameBoxModuleMiniCardStackThicknessKey,
  gameBoxModuleMiniCardWidthKey,
  type GameBoxModuleIndex,
  type ModelParameterKey,
} from '../../../../cad-contract/units'
import type { ParameterField } from '../../../../features/cad/model-catalog'
import { moduleNumber } from './module-list'

/**
 * The default card depth of a module: the first module of the list carries
 * the thicker default card compartment, every other module the plain one.
 */
export function gameBoxModuleCardDepthDefault(
  index: GameBoxModuleIndex,
): number {
  return index === 1
    ? GAME_BOX_CONFIGURATION.defaults.firstModuleCardDepth
    : GAME_BOX_CONFIGURATION.defaults.cardDepth
}

function moduleField(
  key: ModelParameterKey,
  label: string,
  range: { min: number; max: number; step: number },
  defaultValue: number,
  unit: ParameterField['unit'],
): ParameterField {
  return {
    key,
    label,
    labelFormat: 'label',
    axis: 'Y',
    unit,
    control: 'range-text',
    defaultValue,
    min: range.min,
    max: range.max,
    step: range.step,
    sliderMin: range.min,
    sliderMax: range.max,
  }
}

/** The card depth of a module; the default depends on the module's slot. */
export function cardDepthField(index: GameBoxModuleIndex): ParameterField {
  const range = GAME_BOX_CONFIGURATION.ranges.cardDepth
  return moduleField(
    gameBoxModuleCardDepthKey(index),
    'parameters.gameBoxCardDepth',
    { min: range.min, max: range.max, step: 1 },
    gameBoxModuleCardDepthDefault(index),
    'mm',
  )
}

/** The die size of a dice module, in millimetres. */
export function diceSizeField(index: GameBoxModuleIndex): ParameterField {
  const range = GAME_BOX_CONFIGURATION.ranges.diceSize
  return moduleField(
    gameBoxModuleDiceSizeKey(index),
    'parameters.gameBoxDiceSize',
    { min: range.min, max: range.max, step: range.step },
    GAME_BOX_CONFIGURATION.defaults.diceSize,
    'mm',
  )
}

/** The number of dice of a dice module; a count is not a length. */
export function diceCountField(index: GameBoxModuleIndex): ParameterField {
  const range = GAME_BOX_CONFIGURATION.ranges.diceCount
  return moduleField(
    gameBoxModuleDiceCountKey(index),
    'parameters.gameBoxDiceCount',
    { min: range.min, max: range.max, step: 1 },
    GAME_BOX_CONFIGURATION.defaults.diceCount,
    'dice',
  )
}

/**
 * Whether the raw text of a module field differs from the default of its
 * field; an unfinished entry falls back to the default, so it is not
 * reported as edited.
 */
export function moduleFieldChanged(
  text: string,
  field: ParameterField,
): boolean {
  return moduleNumber(text, field.defaultValue) !== field.defaultValue
}

/** The small card width of a miniCard module, in millimetres. */
export function miniCardWidthField(index: GameBoxModuleIndex): ParameterField {
  const range = GAME_BOX_CONFIGURATION.ranges.miniCardWidth
  return moduleField(
    gameBoxModuleMiniCardWidthKey(index),
    'parameters.gameBoxMiniCardWidth',
    { min: range.min, max: range.max, step: 1 },
    GAME_BOX_CONFIGURATION.defaults.miniCardWidth,
    'mm',
  )
}

/** The small card height of a miniCard module, in millimetres. */
export function miniCardHeightField(index: GameBoxModuleIndex): ParameterField {
  const range = GAME_BOX_CONFIGURATION.ranges.miniCardHeight
  return moduleField(
    gameBoxModuleMiniCardHeightKey(index),
    'parameters.gameBoxMiniCardHeight',
    { min: range.min, max: range.max, step: 1 },
    GAME_BOX_CONFIGURATION.defaults.miniCardHeight,
    'mm',
  )
}

/** The card stack thickness of a miniCard module, in millimetres. */
export function miniCardStackThicknessField(
  index: GameBoxModuleIndex,
): ParameterField {
  const range = GAME_BOX_CONFIGURATION.ranges.miniCardStackThickness
  return moduleField(
    gameBoxModuleMiniCardStackThicknessKey(index),
    'parameters.gameBoxMiniCardStackThickness',
    { min: range.min, max: range.max, step: 1 },
    GAME_BOX_CONFIGURATION.defaults.miniCardStackThickness,
    'mm',
  )
}

/**
 * The small-card size quick picks of a `miniCard` module item: the same
 * three small decks the model presets carry. A quick pick writes only the
 * small card width and height of its module — model presets cannot set
 * per-module fields, so these buttons live in the module item.
 */
export const GAME_BOX_MINI_CARD_QUICK_PICKS = [
  {
    id: 'japanese-small-59x86',
    labelKey: 'cad.presets.game-box.japanese-small-59x86',
    width: 59,
    height: 86,
  },
  {
    id: 'mini-american-41x63',
    labelKey: 'cad.presets.game-box.mini-american-41x63',
    width: 41,
    height: 63,
  },
  {
    id: 'mini-euro-44x68',
    labelKey: 'cad.presets.game-box.mini-euro-44x68',
    width: 44,
    height: 68,
  },
] as const
