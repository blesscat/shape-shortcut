import { describe, expect, it } from 'vitest'
import {
  activeModuleCount,
  addModuleGroup,
  deleteModuleGroup,
  dividerAndCoverRawValues,
  listOperationValues,
  moduleSnapshot,
  moveModuleGroup,
  readModuleGroups,
  resetInactiveDividerValues,
  snapshotRawValues,
} from '../../src/components/cad/component-panels/game-box/module-list'
import {
  GAME_BOX_CONFIGURATION,
  GAME_BOX_PARAMETER_KEYS,
  gameBoxDividerStyleKey,
  gameBoxDividerTabPositionKey,
  gameBoxDividerTextKey,
  gameBoxLayout,
  validateGameBoxParameters,
  type GameBoxParameters,
} from '../../src/cad-contract/units'
import type { RawParameters } from '../../src/components/cad/workspace/types'

function rawFromGroups(
  types: readonly ('cards' | 'dice' | 'miniCard')[],
  depths: readonly number[] = [],
): RawParameters {
  const raw: Record<string, string> = {}
  types.forEach((type, position) => {
    raw[`module${position + 1}Type`] = type
    if (depths[position] !== undefined) {
      raw[`module${position + 1}CardDepth`] = String(depths[position])
    }
  })
  return raw as RawParameters
}

describe('game-box module list', () => {
  it('reads the six groups from the raw snapshot', () => {
    const groups = readModuleGroups(
      rawFromGroups(['cards', 'dice', 'cards'], [30, 30, 20]),
    )
    expect(groups).toHaveLength(6)
    expect(groups.map((group) => group.type)).toEqual([
      'cards',
      'dice',
      'cards',
      'none',
      'none',
      'none',
    ])
    expect(groups[2]?.cardDepth).toBe('20')
    expect(activeModuleCount(groups)).toBe(3)
  })

  it('appends a module with the contract defaults', () => {
    const groups = readModuleGroups(rawFromGroups(['cards']))
    const next = addModuleGroup(groups, 'dice')
    expect(activeModuleCount(next)).toBe(2)
    expect(next[1]).toEqual({
      type: 'dice',
      cardDepth: String(GAME_BOX_CONFIGURATION.defaults.cardDepth),
      diceSize: String(GAME_BOX_CONFIGURATION.defaults.diceSize),
      diceCount: String(GAME_BOX_CONFIGURATION.defaults.diceCount),
      miniCardWidth: String(GAME_BOX_CONFIGURATION.defaults.miniCardWidth),
      miniCardHeight: String(GAME_BOX_CONFIGURATION.defaults.miniCardHeight),
      miniCardStackThickness: String(
        GAME_BOX_CONFIGURATION.defaults.miniCardStackThickness,
      ),
    })
  })

  it('refuses to grow past six modules', () => {
    const groups = readModuleGroups(
      rawFromGroups(['cards', 'cards', 'cards', 'cards', 'cards', 'cards']),
    )
    expect(activeModuleCount(groups)).toBe(6)
    expect(activeModuleCount(addModuleGroup(groups, 'dice'))).toBe(6)
  })

  it('keeps the last module when a middle module is deleted', () => {
    const groups = readModuleGroups(
      rawFromGroups(['cards', 'dice', 'cards'], [30, 30, 20]),
    )
    const next = deleteModuleGroup(groups, 1)
    expect(next.map((group) => group.type)).toEqual([
      'cards',
      'cards',
      'none',
      'none',
      'none',
      'none',
    ])
    expect(next[1]?.cardDepth).toBe('20')
  })

  it('keeps the only module when the last one would be deleted', () => {
    const groups = readModuleGroups(rawFromGroups(['cards']))
    expect(activeModuleCount(deleteModuleGroup(groups, 0))).toBe(1)
  })

  it('keeps an unfinished field entry when the list changes', () => {
    const groups = readModuleGroups({
      ...rawFromGroups(['cards']),
      module1CardDepth: 'abc',
    } as RawParameters)
    const next = addModuleGroup(groups, 'dice')
    expect(next[0]?.cardDepth).toBe('abc')
    expect(snapshotRawValues(next, 'assembly', 70, 120).module1CardDepth).toBe(
      'abc',
    )
  })

  it('swaps the type and the field values when a module moves', () => {
    const groups = readModuleGroups(rawFromGroups(['cards', 'dice'], [30]))
    groups[1]!.diceSize = '16'
    groups[1]!.diceCount = '9'
    const next = moveModuleGroup(groups, 1, -1)
    expect(next[0]?.type).toBe('dice')
    expect(next[0]?.diceSize).toBe('16')
    expect(next[0]?.diceCount).toBe('9')
    expect(next[1]?.type).toBe('cards')
    expect(next[1]?.cardDepth).toBe('30')
  })

  it('writes a complete and contiguous snapshot', () => {
    const groups = readModuleGroups(
      rawFromGroups(['cards', 'dice', 'cards'], [30, 30, 20]),
    )
    const values = snapshotRawValues(groups, 'assembly', 70, 120)
    expect(Object.keys(values).sort()).toEqual(
      [...GAME_BOX_PARAMETER_KEYS].sort(),
    )
    const enumSuffixes = ['Type', 'TabPosition', 'Style']
    const textKeys = [
      'coverTitle',
      'coverSubtitle',
      'coverSvgFingerprint',
      ...[1, 2, 3, 4, 5].map((divider) => `divider${divider}Text`),
    ]
    const validation = validateGameBoxParameters(
      Object.fromEntries(
        Object.entries(values).map(([key, value]) => {
          if (key === 'usesCoverSvg') return [key, value === 'true']
          if (key === 'part' || enumSuffixes.some((s) => key.endsWith(s)))
            return [key, value]
          if (textKeys.includes(key)) return [key, value]
          return [key, Number(value)]
        }),
      ),
    )
    expect(validation.valid).toBe(true)
  })

  it('resets the trailing groups to inactive when a module is deleted', () => {
    const groups = readModuleGroups(
      rawFromGroups(['cards', 'dice', 'cards'], [30, 30, 20]),
    )
    const next = deleteModuleGroup(groups, 0)
    const snapshot = moduleSnapshot(next, 'assembly', 70, 120)
    expect(snapshot.module1Type).toBe('dice')
    expect(snapshot.module2Type).toBe('cards')
    expect(snapshot.module3Type).toBe('none')
    expect(snapshot.module6Type).toBe('none')
  })

  it('keeps a valid snapshot after every list operation', () => {
    let groups = readModuleGroups(rawFromGroups(['cards']))
    groups = addModuleGroup(groups, 'dice')
    groups = addModuleGroup(groups, 'cards')
    const validation = validateGameBoxParameters(
      moduleSnapshot(groups, 'assembly', 70, 120),
    )
    expect(validation.valid).toBe(true)
    const parameters = validation.valid
      ? (validation.value as GameBoxParameters)
      : null
    expect(parameters?.module3Type).toBe('cards')
  })

  it('falls back to the default of the position for an empty field', () => {
    const groups = readModuleGroups({
      module1Type: 'cards',
      module1CardDepth: '',
      module2Type: 'cards',
      module2CardDepth: '',
    } as RawParameters)
    const snapshot = moduleSnapshot(groups, 'assembly', 70, 120)
    // The first module keeps its thicker default, every other module the
    // plain one: an empty field is unfinished, never a zero.
    expect(snapshot.module1CardDepth).toBe(
      GAME_BOX_CONFIGURATION.defaults.firstModuleCardDepth,
    )
    expect(snapshot.module2CardDepth).toBe(
      GAME_BOX_CONFIGURATION.defaults.cardDepth,
    )
    // The read-only storage depth follows the fallback, not the empty field.
    const filled = moduleSnapshot(
      readModuleGroups({
        module1Type: 'cards',
        module1CardDepth: String(
          GAME_BOX_CONFIGURATION.defaults.firstModuleCardDepth,
        ),
        module2Type: 'cards',
        module2CardDepth: String(GAME_BOX_CONFIGURATION.defaults.cardDepth),
      } as RawParameters),
      'assembly',
      70,
      120,
    )
    expect(gameBoxLayout(snapshot).storageDepth).toBe(
      gameBoxLayout(filled).storageDepth,
    )
  })

  it('falls back to the default of the position for an unreadable field', () => {
    const groups = readModuleGroups({
      module1Type: 'dice',
      module1DiceSize: 'abc',
      module1DiceCount: '',
      module2Type: 'cards',
      module2CardDepth: 'abc',
    } as RawParameters)
    const snapshot = moduleSnapshot(groups, 'assembly', 70, 120)
    expect(snapshot.module1DiceSize).toBe(
      GAME_BOX_CONFIGURATION.defaults.diceSize,
    )
    expect(snapshot.module1DiceCount).toBe(
      GAME_BOX_CONFIGURATION.defaults.diceCount,
    )
    expect(snapshot.module2CardDepth).toBe(
      GAME_BOX_CONFIGURATION.defaults.cardDepth,
    )
  })
})

describe('game-box divider settings across list operations', () => {
  function rawWithDividerSettings(
    types: readonly ('cards' | 'dice' | 'miniCard')[],
  ): RawParameters {
    const raw = rawFromGroups(types, [30, 30, 30, 30, 30, 30]) as Record<
      string,
      string
    >
    raw['divider1Text'] = 'RED'
    raw['divider1TabPosition'] = 'center'
    raw['divider1Style'] = 'flat'
    raw['divider2Text'] = 'BLUE'
    raw['coverTitle'] = 'GO FISH'
    return raw as RawParameters
  }

  it('keeps the divider and cover values through a list operation', () => {
    const groups = readModuleGroups(rawWithDividerSettings(['cards', 'cards']))
    const values = listOperationValues(
      groups,
      'assembly',
      70,
      120,
      rawWithDividerSettings(['cards', 'cards']),
    )
    expect(values.divider1Text).toBe('RED')
    expect(values.divider1TabPosition).toBe('center')
    expect(values.divider1Style).toBe('flat')
    expect(values.coverTitle).toBe('GO FISH')
  })

  it('defaults the divider and cover values when no raw snapshot exists', () => {
    const groups = readModuleGroups(rawFromGroups(['cards']))
    const values = snapshotRawValues(groups, 'assembly', 70, 120)
    expect(values.divider1Text).toBe('')
    expect(values.divider1TabPosition).toBe('left')
    expect(values.divider1Style).toBe('raised')
    expect(values.coverTitle).toBe(GAME_BOX_CONFIGURATION.defaultCoverTitle)
    expect(values.usesCoverSvg).toBe('false')
  })

  it('resets the vanished ordinal and keeps the surviving ones by index', () => {
    const values = resetInactiveDividerValues(
      dividerAndCoverRawValues(rawWithDividerSettings(['cards', 'cards'])),
      1,
    )
    expect(values[gameBoxDividerTextKey(1)]).toBe('RED')
    expect(values[gameBoxDividerTabPositionKey(1)]).toBe('center')
    expect(values[gameBoxDividerStyleKey(1)]).toBe('flat')
    expect(values[gameBoxDividerTextKey(2)]).toBe('')
    expect(values[gameBoxDividerTabPositionKey(2)]).toBe('left')
    expect(values[gameBoxDividerStyleKey(2)]).toBe('raised')
    // The vanished boundary reset does not touch the cover fields.
    expect(values.coverTitle).toBe('GO FISH')
  })

  it('keeps every existing ordinal when the pair count is unchanged', () => {
    const values = resetInactiveDividerValues(
      dividerAndCoverRawValues(
        rawWithDividerSettings(['cards', 'cards', 'cards']),
      ),
      2,
    )
    expect(values[gameBoxDividerTextKey(1)]).toBe('RED')
    expect(values[gameBoxDividerTextKey(2)]).toBe('BLUE')
  })

  it('drives the real panel path: a dice module in the list counts no pair', () => {
    // cards/dice has no cards pair, so divider 1 does not exist: the values
    // a list operation writes back must have it reset.
    const groups = readModuleGroups(rawWithDividerSettings(['cards', 'dice']))
    const values = listOperationValues(
      groups,
      'assembly',
      70,
      120,
      rawWithDividerSettings(['cards', 'dice']),
    )
    expect(values[gameBoxDividerTextKey(1)]).toBe('')
    expect(values[gameBoxDividerTabPositionKey(1)]).toBe('left')
    expect(values[gameBoxDividerStyleKey(1)]).toBe('raised')
    expect(values[gameBoxDividerTextKey(2)]).toBe('')
  })

  it('a delete that joins two cards modules resets the joined boundary', () => {
    // cards/dice/cards -> delete the dice: the two cards modules join and
    // the new pair starts from defaults, even though divider 1 had text.
    const raw = rawWithDividerSettings(['cards', 'dice', 'cards'])
    const groups = readModuleGroups(raw)
    const afterDelete = deleteModuleGroup(groups, 1)
    const values = listOperationValues(afterDelete, 'assembly', 70, 120, raw)
    expect(values[gameBoxDividerTextKey(1)]).toBe('')
    expect(values[gameBoxDividerStyleKey(1)]).toBe('raised')
  })

  it('a delete that lowers the pair count resets the vanished ordinal', () => {
    // cards/cards/cards -> delete the last: pair count drops 2 -> 1, so
    // divider 2 resets and divider 1 keeps its fields.
    const raw = rawWithDividerSettings(['cards', 'cards', 'cards'])
    const groups = readModuleGroups(raw)
    const afterDelete = deleteModuleGroup(groups, 2)
    const values = listOperationValues(afterDelete, 'assembly', 70, 120, raw)
    expect(values[gameBoxDividerTextKey(1)]).toBe('RED')
    expect(values[gameBoxDividerTextKey(2)]).toBe('')
  })

  it('a delete behind a dice module leaves the pair count unchanged', () => {
    // cards/cards/dice -> delete the dice: the pair count is unchanged, so
    // divider 1 keeps its fields.
    const raw = rawWithDividerSettings(['cards', 'cards', 'dice'])
    const groups = readModuleGroups(raw)
    const afterDelete = deleteModuleGroup(groups, 2)
    const values = listOperationValues(afterDelete, 'assembly', 70, 120, raw)
    expect(values[gameBoxDividerTextKey(1)]).toBe('RED')
  })

  it('a move that creates a pair starts the new ordinal from defaults', () => {
    // cards/dice/cards -> move the dice later: cards/cards/dice. The moved
    // pair (between modules 1|2) is new, so it starts from defaults even
    // though a previous plate had text.
    const raw = rawWithDividerSettings(['cards', 'dice', 'cards'])
    const groups = readModuleGroups(raw)
    const moved = moveModuleGroup(groups, 1, 1)
    const values = listOperationValues(moved, 'assembly', 70, 120, raw)
    expect(values[gameBoxDividerTextKey(1)]).toBe('')
    expect(values[gameBoxDividerStyleKey(1)]).toBe('raised')
  })

  it('a move that relocates a pair keeps that ordinal fields', () => {
    // The lead decision's example: cards/dice/cards/cards -> move the dice
    // later: cards/cards/dice/cards. The pair count stays 1, but divider 1
    // now sits between modules 1|2 instead of 3|4 - and keeps its fields.
    const raw = rawWithDividerSettings(['cards', 'dice', 'cards', 'cards'])
    const groups = readModuleGroups(raw)
    const moved = moveModuleGroup(groups, 1, 1)
    const values = listOperationValues(moved, 'assembly', 70, 120, raw)
    expect(values[gameBoxDividerTextKey(1)]).toBe('RED')
    expect(values[gameBoxDividerTabPositionKey(1)]).toBe('center')
    expect(values[gameBoxDividerStyleKey(1)]).toBe('flat')
  })

  it('a move that lowers the pair count resets the vanished ordinal', () => {
    // cards/cards/dice -> move the dice earlier: cards/dice/cards. The
    // pair count drops 1 -> 0, so divider 1 resets.
    const raw = rawWithDividerSettings(['cards', 'cards', 'dice'])
    const groups = readModuleGroups(raw)
    const moved = moveModuleGroup(groups, 2, -1)
    const values = listOperationValues(moved, 'assembly', 70, 120, raw)
    expect(values[gameBoxDividerTextKey(1)]).toBe('')
  })

  it('a state with no pair keeps every ordinal reset', () => {
    // cards/dice/dice has no cards pair at all, so every divider ordinal
    // stays at its defaults no matter what was stored.
    const raw = rawWithDividerSettings(['cards', 'dice', 'dice'])
    const groups = readModuleGroups(raw)
    const values = listOperationValues(groups, 'assembly', 70, 120, raw)
    expect(values[gameBoxDividerTextKey(1)]).toBe('')
    expect(values[gameBoxDividerTextKey(2)]).toBe('')
  })

  it('a miniCard module in the list counts no pair', () => {
    // cards/miniCard has no cards pair, so divider 1 does not exist: the
    // values a list operation writes back must have it reset.
    const raw = rawWithDividerSettings(['cards', 'miniCard'])
    const groups = readModuleGroups(raw)
    const values = listOperationValues(groups, 'assembly', 70, 120, raw)
    expect(values[gameBoxDividerTextKey(1)]).toBe('')
    expect(values[gameBoxDividerTabPositionKey(1)]).toBe('left')
    expect(values[gameBoxDividerStyleKey(1)]).toBe('raised')
  })

  it('a delete that joins two cards modules across a miniCard resets the joined boundary', () => {
    // cards/miniCard/cards -> delete the adapter: the two cards modules
    // join and the new pair starts from defaults, even though divider 1
    // had text.
    const raw = rawWithDividerSettings(['cards', 'miniCard', 'cards'])
    const groups = readModuleGroups(raw)
    const afterDelete = deleteModuleGroup(groups, 1)
    const values = listOperationValues(afterDelete, 'assembly', 70, 120, raw)
    expect(values[gameBoxDividerTextKey(1)]).toBe('')
    expect(values[gameBoxDividerStyleKey(1)]).toBe('raised')
  })

  it('a move that breaks a pair with a miniCard resets the vanished ordinal', () => {
    // cards/cards -> cards/miniCard/cards: the pair is broken, so the
    // pair count drops 1 -> 0 and divider 1 resets.
    const raw = rawWithDividerSettings(['cards', 'cards'])
    const groups = readModuleGroups(raw)
    const withAdapter = addModuleGroup(groups, 'miniCard')
    const moved = moveModuleGroup(withAdapter, 2, -1)
    expect(activeModuleCount(moved)).toBe(3)
    const values = listOperationValues(moved, 'assembly', 70, 120, raw)
    expect(values[gameBoxDividerTextKey(1)]).toBe('')
    expect(values[gameBoxDividerStyleKey(1)]).toBe('raised')
  })

  it('a move that restores a pair with a miniCard starts the ordinal from defaults', () => {
    // cards/miniCard/cards -> move the adapter later: cards/cards/miniCard.
    // The pair count grows 0 -> 1 and the new ordinal starts from the
    // defaults, never from the fields of a vanished boundary.
    const raw = rawWithDividerSettings(['cards', 'miniCard', 'cards'])
    const groups = readModuleGroups(raw)
    const moved = moveModuleGroup(groups, 1, 1)
    const values = listOperationValues(moved, 'assembly', 70, 120, raw)
    expect(values[gameBoxDividerTextKey(1)]).toBe('')
    expect(values[gameBoxDividerStyleKey(1)]).toBe('raised')
  })

  it('keeps the adapter fields through a list operation', () => {
    const raw = rawWithDividerSettings(['cards', 'miniCard'])
    raw['module2MiniCardWidth'] = '41'
    raw['module2MiniCardHeight'] = '63'
    raw['module2MiniCardStackThickness'] = '12'
    const groups = readModuleGroups(raw)
    const values = listOperationValues(groups, 'assembly', 70, 120, raw)
    expect(values.module2MiniCardWidth).toBe('41')
    expect(values.module2MiniCardHeight).toBe('63')
    expect(values.module2MiniCardStackThickness).toBe('12')
  })

  it('a delete that lowers the count with a dice module behind the pair (round-3 e2e-2)', () => {
    // cards/cards/dice/cards/cards with RED on divider 1 and BLUE on
    // divider 2 -> delete module 5 (the trailing cards): the pair count
    // drops 2 -> 1, so divider 2 resets while divider 1 keeps RED.
    const raw = rawWithDividerSettings([
      'cards',
      'cards',
      'dice',
      'cards',
      'cards',
    ])
    const groups = readModuleGroups(raw)
    const afterDelete = deleteModuleGroup(groups, 4)
    const values = listOperationValues(afterDelete, 'assembly', 70, 120, raw)
    expect(values[gameBoxDividerTextKey(1)]).toBe('RED')
    expect(values[gameBoxDividerTextKey(2)]).toBe('')
  })

  it('an add behind a dice module keeps the existing ordinal and resets the rest', () => {
    // addModuleGroup appends at the end: cards/cards/dice -> cards/cards/
    // dice/cards adds no cards pair, so divider 1 keeps its fields and
    // divider 2 stays reset.
    const raw = rawWithDividerSettings(['cards', 'cards', 'dice'])
    const groups = readModuleGroups(raw)
    const afterAdd = addModuleGroup(groups, 'cards')
    expect(activeModuleCount(afterAdd)).toBe(4)
    const values = listOperationValues(afterAdd, 'assembly', 70, 120, raw)
    expect(values[gameBoxDividerTextKey(1)]).toBe('RED')
    expect(values[gameBoxDividerTextKey(2)]).toBe('')

    // Appending a cards module to a list that already ends in cards grows
    // the pair count: cards/cards -> cards/cards/cards. The new ordinal
    // starts from defaults and the existing one keeps its fields.
    const rawPair = rawWithDividerSettings(['cards', 'cards'])
    const pairGroups = readModuleGroups(rawPair)
    const afterAddPair = addModuleGroup(pairGroups, 'cards')
    expect(activeModuleCount(afterAddPair)).toBe(3)
    const pairValues = listOperationValues(
      afterAddPair,
      'assembly',
      70,
      120,
      rawPair,
    )
    expect(pairValues[gameBoxDividerTextKey(1)]).toBe('RED')
    expect(pairValues[gameBoxDividerTextKey(2)]).toBe('')
  })
})
