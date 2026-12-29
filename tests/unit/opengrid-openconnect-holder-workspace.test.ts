import { describe, expect, it } from 'vitest'
import { OPENCONNECT_ALIGNMENT_DEFAULTS } from '../../src/cad-contract/units/openconnect-alignment'
import {
  OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS,
  validateModelParameters,
  type OpenGridOpenConnectHolderParameters,
} from '../../src/cad-contract/units'
import {
  parseRawParameters,
  rawFromParameters,
} from '../../src/components/cad/workspace/validation'
import {
  COMPONENT_PARAMETER_STORAGE_KEY,
  createComponentParameterStore,
} from '../../src/features/cad/parameters'
import { initialCadState } from '../../src/features/cad/state'
import { holderLayoutForRawParameters } from '../../src/components/cad/component-panels/opengrid-openconnect-holder/holder-parameters'

type MemoryStorage = {
  getItem: (key: string) => string | null
  setItem: (key: string, value: string) => void
}

function createMemoryStorage(): MemoryStorage {
  let value: string | null = null
  return {
    getItem: () => value,
    setItem: (_key, nextValue) => {
      value = nextValue
    },
  }
}

function holder(
  overrides: Partial<OpenGridOpenConnectHolderParameters> = {},
): OpenGridOpenConnectHolderParameters {
  return { ...OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS, ...overrides }
}

function parseHolder(raw: Record<string, string>) {
  return parseRawParameters(raw, 'opengrid-openconnect-holder')
}

describe('OpenGrid OpenConnect holder workspace integration', () => {
  it('round-trips the complete typed snapshot used for generation', () => {
    const value = holder({
      compartmentShape: 'ellipse',
      columnCount: 3,
      rowCount: 2,
      compartmentWidth: 30.5,
      compartmentDepth: 20.25,
      compartmentHeight: 55,
      wallThickness: 1.6,
      bottomThickness: 0,
      frontCornerRadius: 1.5,
      widthMode: 'tile-multiple',
      tiltAngle: 15,
      openConnectHorizontalAlignment: 'left',
    })
    const raw = rawFromParameters(value)

    expect(raw).toEqual({
      ...OPENCONNECT_ALIGNMENT_DEFAULTS,
      openConnectHorizontalAlignment: 'left',
      compartmentShape: 'ellipse',
      columnCount: '3',
      rowCount: '2',
      compartmentWidth: '30.5',
      compartmentDepth: '20.25',
      compartmentDiameter: '30',
      compartmentHeight: '55',
      wallThickness: '1.6',
      bottomThickness: '0',
      frontCornerRadius: '1.5',
      widthMode: 'tile-multiple',
      tiltAngle: '15',
    })
    expect(parseHolder(raw)).toEqual({ valid: true, value })
    expect(
      validateModelParameters('opengrid-openconnect-holder', value),
    ).toEqual({
      valid: true,
      value: { modelId: 'opengrid-openconnect-holder', parameters: value },
    })
  })

  it.each([
    ['compartmentShape', 'hexagon'],
    ['widthMode', 'rounded'],
    ['tiltAngle', '12.5'],
    ['columnCount', '0'],
    ['frontCornerRadius', '30'],
    ['compartmentHeight', ''],
  ])('rejects %s = %j on its own field', (field, value) => {
    expect(
      parseHolder({ ...rawFromParameters(holder()), [field]: value }),
    ).toMatchObject({ valid: false, field })
  })

  it('rejects a radius the walls cannot hold on the radius field', () => {
    expect(
      parseHolder({
        ...rawFromParameters(holder()),
        wallThickness: '0.5',
        frontCornerRadius: '2.5',
      }),
    ).toMatchObject({ valid: false, field: 'frontCornerRadius' })
  })

  it('rejects an organizer raw snapshot instead of reading it as a holder', () => {
    const organizer = initialCadState('opengrid-openconnect-organizer').input
    expect(parseHolder(rawFromParameters(organizer as never)).valid).toBe(false)
  })

  it('summarizes the interface only for input that would generate', () => {
    const raw = rawFromParameters(holder({ widthMode: 'tile-multiple' }))
    expect(holderLayoutForRawParameters(raw)).toMatchObject({
      outerWidth: 56,
      connectorColumns: 2,
    })
    for (const [field, value] of [
      ['bottomThickness', ''],
      ['tiltAngle', '  '],
      ['compartmentShape', 'hexagon'],
      ['widthMode', 'rounded'],
      ['openConnectHorizontalAlignment', 'middle'],
      ['frontCornerRadius', '30'],
    ] as const) {
      expect(holderLayoutForRawParameters({ ...raw, [field]: value })).toBe(
        null,
      )
    }
  })

  it('starts from a fresh copy of the canonical defaults', () => {
    const first = initialCadState('opengrid-openconnect-holder').input
    const second = initialCadState('opengrid-openconnect-holder').input

    expect(first).toEqual(OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS)
    expect(second).not.toBe(first)
  })

  it('persists Wall values without leaking them into another system scope', () => {
    const storage = createMemoryStorage()
    const custom = holder({ compartmentShape: 'circle', tiltAngle: 30 })
    const store = createComponentParameterStore({
      storage,
      systemContext: 'wall',
    })

    expect(store.set('opengrid-openconnect-holder', custom)).toBe(true)
    expect(store.get('opengrid-openconnect-holder')).toEqual(custom)
    store.setSystemContext('desk')
    expect(store.get('opengrid-openconnect-holder')).toEqual(
      OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS,
    )
    store.dispose()

    const restored = createComponentParameterStore({
      storage,
      systemContext: 'wall',
    })
    expect(restored.get('opengrid-openconnect-holder')).toEqual(custom)
    expect(storage.getItem(COMPONENT_PARAMETER_STORAGE_KEY)).toContain(
      'opengrid-openconnect-holder',
    )
    restored.dispose()
  })
})
