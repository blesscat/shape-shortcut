import { describe, expect, it } from 'vitest'
import { OPENCONNECT_ALIGNMENT_DEFAULTS } from '../../src/cad-contract/units/openconnect-alignment'
import {
  OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION,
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
import {
  HOLDER_FRONT_OPENING_FIELD_KEYS,
  holderBottomTaperEnabledForRawParameters,
  holderBottomTaperFieldKeysForRawParameters,
  holderBottomTaperModeForRawParameters,
  holderBottomTaperSeedForRawParameters,
  holderFieldFor,
  holderFrontOpeningEnabledForRawParameters,
  holderLayoutForRawParameters,
} from '../../src/components/cad/component-panels/opengrid-openconnect-holder/holder-parameters'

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

const TAPER_KEYS = [
  'bottomTaperEnabled',
  'bottomTaperMode',
  'bottomWidth',
  'bottomDepth',
  'bottomDiameter',
] as const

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
      frontOpeningEnabled: 'false',
      frontOpeningWidth: '20',
      frontOpeningBottomMargin: '10',
      bottomTaperEnabled: 'false',
      bottomTaperMode: 'cavity',
      bottomWidth: '32',
      bottomDepth: '20',
      bottomDiameter: '24',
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

  it('round-trips an enabled front opening', () => {
    const value = holder({
      frontOpeningEnabled: true,
      frontOpeningWidth: 24.5,
      frontOpeningBottomMargin: 8,
    })
    const raw = rawFromParameters(value)
    expect(raw).toMatchObject({
      frontOpeningEnabled: 'true',
      frontOpeningWidth: '24.5',
      frontOpeningBottomMargin: '8',
    })
    expect(parseHolder(raw)).toEqual({ valid: true, value })
  })

  it('reads raw input without the opening keys as a disabled opening', () => {
    const raw: Record<string, string> = rawFromParameters(holder())
    delete raw.frontOpeningEnabled
    delete raw.frontOpeningWidth
    delete raw.frontOpeningBottomMargin
    expect(parseHolder(raw)).toEqual({ valid: true, value: holder() })
  })

  it('writes the default, disabled opening for a Phase 1 snapshot', () => {
    const phaseOne: Record<string, unknown> = { ...holder() }
    delete phaseOne.frontOpeningEnabled
    delete phaseOne.frontOpeningWidth
    delete phaseOne.frontOpeningBottomMargin
    expect(rawFromParameters(phaseOne as never)).toEqual(
      rawFromParameters(holder()),
    )
  })

  it.each([
    ['frontOpeningEnabled', 'yes'],
    ['frontOpeningWidth', ''],
    // Wider than the 37.3 mm the default body accepts.
    ['frontOpeningWidth', '40'],
    // A margin as tall as the compartment leaves no opening.
    [
      'frontOpeningBottomMargin',
      String(OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS.compartmentHeight),
    ],
  ])(
    'rejects an enabled opening with %s = %j on its own field',
    (field, value) => {
      const raw = rawFromParameters(holder({ frontOpeningEnabled: true }))
      expect(parseHolder({ ...raw, [field]: value })).toMatchObject({
        valid: false,
        field,
      })
    },
  )

  it('reads each absent opening value as its default', () => {
    const raw: Record<string, string> = rawFromParameters(
      holder({ frontOpeningEnabled: true, frontOpeningBottomMargin: 8 }),
    )
    delete raw.frontOpeningWidth
    expect(parseHolder(raw)).toEqual({
      valid: true,
      value: holder({ frontOpeningEnabled: true, frontOpeningBottomMargin: 8 }),
    })
  })

  it.each([
    ['frontOpeningWidth', ''],
    ['frontOpeningWidth', 'abc'],
    [
      'frontOpeningWidth',
      String(
        OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION.maxFrontOpeningWidth + 1,
      ),
    ],
    ['frontOpeningBottomMargin', ''],
  ] as const)(
    'never blocks generation on the hidden %s = %j of a disabled opening',
    (field, value) => {
      const saved = holder({
        frontOpeningWidth: 24,
        frontOpeningBottomMargin: 8,
      })
      // The unusable hidden value falls back to its default; the other
      // opening value is kept.
      const expected = holder({
        ...saved,
        [field]: OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS[field],
      })
      const raw = { ...rawFromParameters(saved), [field]: value }
      expect(parseHolder(raw)).toEqual({ valid: true, value: expected })
    },
  )

  it('round-trips an enabled body taper', () => {
    const value = holder({
      bottomTaperEnabled: true,
      bottomTaperMode: 'body',
      bottomWidth: 30.5,
      bottomDepth: 19,
    })
    const raw = rawFromParameters(value)
    expect(raw).toMatchObject({
      bottomTaperEnabled: 'true',
      bottomTaperMode: 'body',
      bottomWidth: '30.5',
      bottomDepth: '19',
    })
    expect(parseHolder(raw)).toEqual({ valid: true, value })
  })

  it('reads raw input without the taper keys as a disabled taper', () => {
    const raw: Record<string, string> = rawFromParameters(holder())
    for (const key of TAPER_KEYS) delete raw[key]
    expect(parseHolder(raw)).toEqual({ valid: true, value: holder() })
  })

  it('writes the default, disabled taper for a Phase 2 snapshot', () => {
    const phaseTwo: Record<string, unknown> = { ...holder() }
    for (const key of TAPER_KEYS) delete phaseTwo[key]
    expect(rawFromParameters(phaseTwo as never)).toEqual(
      rawFromParameters(holder()),
    )
  })

  it.each([
    ['bottomTaperEnabled', 'yes'],
    ['bottomTaperMode', 'wall'],
    ['bottomWidth', ''],
    // Wider than the 40 mm top.
    ['bottomWidth', '41'],
  ])(
    'rejects an enabled taper with %s = %j on its own field',
    (field, value) => {
      const raw = rawFromParameters(holder({ bottomTaperEnabled: true }))
      expect(parseHolder({ ...raw, [field]: value })).toMatchObject({
        valid: false,
        field,
      })
    },
  )

  it.each([
    ['bottomTaperMode', ''],
    ['bottomWidth', ''],
    ['bottomDepth', 'abc'],
    [
      'bottomDiameter',
      String(OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION.maxBottomExtent + 1),
    ],
  ] as const)(
    'never blocks generation on the hidden %s = %j of a disabled taper',
    (field, value) => {
      const saved = holder({ bottomWidth: 30, bottomDepth: 18 })
      const expected = holder({
        ...saved,
        [field]: OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS[field],
      })
      const raw = { ...rawFromParameters(saved), [field]: value }
      expect(parseHolder(raw)).toEqual({ valid: true, value: expected })
    },
  )

  it('never blocks an enabled taper on the bottom size of another shape', () => {
    const rectangle = holder({ bottomTaperEnabled: true })
    expect(
      parseHolder({ ...rawFromParameters(rectangle), bottomDiameter: '' }),
    ).toEqual({ valid: true, value: rectangle })
    const circle = holder({
      bottomTaperEnabled: true,
      compartmentShape: 'circle',
    })
    expect(
      parseHolder({ ...rawFromParameters(circle), bottomWidth: 'abc' }),
    ).toEqual({ valid: true, value: circle })
  })

  it('restores a saved Phase 2 snapshot with the taper disabled', () => {
    const storage = createMemoryStorage()
    const saved = holder({ frontOpeningEnabled: true, tiltAngle: 20 })
    const store = createComponentParameterStore({
      storage,
      systemContext: 'wall',
    })
    expect(store.set('opengrid-openconnect-holder', saved)).toBe(true)
    store.dispose()

    const stored = JSON.parse(storage.getItem(COMPONENT_PARAMETER_STORAGE_KEY)!)
    const entry = stored.values.wall['opengrid-openconnect-holder']
    for (const key of TAPER_KEYS) delete entry[key]
    storage.setItem(COMPONENT_PARAMETER_STORAGE_KEY, JSON.stringify(stored))

    const restored = createComponentParameterStore({
      storage,
      systemContext: 'wall',
    })
    expect(restored.get('opengrid-openconnect-holder')).toEqual(saved)
    restored.dispose()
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

  it('restores a saved Phase 1 snapshot with the opening disabled', () => {
    const storage = createMemoryStorage()
    const saved = holder({ compartmentShape: 'circle', tiltAngle: 30 })
    const store = createComponentParameterStore({
      storage,
      systemContext: 'wall',
    })
    expect(store.set('opengrid-openconnect-holder', saved)).toBe(true)
    store.dispose()

    // Strip the Phase 2 keys from the stored entry, as Phase 1 wrote it.
    const stored = JSON.parse(storage.getItem(COMPONENT_PARAMETER_STORAGE_KEY)!)
    const entry = stored.values.wall['opengrid-openconnect-holder']
    delete entry.frontOpeningEnabled
    delete entry.frontOpeningWidth
    delete entry.frontOpeningBottomMargin
    storage.setItem(COMPONENT_PARAMETER_STORAGE_KEY, JSON.stringify(stored))

    const restored = createComponentParameterStore({
      storage,
      systemContext: 'wall',
    })
    expect(restored.get('opengrid-openconnect-holder')).toEqual(saved)
    restored.dispose()
  })
})

describe('OpenGrid OpenConnect holder front-opening panel helpers', () => {
  it('backs each opening control with a millimetre catalog field', () => {
    for (const key of HOLDER_FRONT_OPENING_FIELD_KEYS) {
      expect(holderFieldFor(key)).toMatchObject({ key, unit: 'mm' })
    }
  })

  it.each([
    ['true', true],
    ['false', false],
    [undefined, false],
    ['yes', false],
  ] as const)(
    'reads frontOpeningEnabled = %j as an enabled opening: %s',
    (value, enabled) => {
      const raw: Record<string, string> = rawFromParameters(holder())
      if (value === undefined) delete raw.frontOpeningEnabled
      else raw.frontOpeningEnabled = value
      expect(holderFrontOpeningEnabledForRawParameters(raw)).toBe(enabled)
    },
  )
})

describe('OpenGrid OpenConnect holder bottom-taper panel helpers', () => {
  it('reads the taper toggle and mode from raw input', () => {
    const raw = rawFromParameters(
      holder({ bottomTaperEnabled: true, bottomTaperMode: 'body' }),
    )
    expect(holderBottomTaperEnabledForRawParameters(raw)).toBe(true)
    expect(holderBottomTaperModeForRawParameters(raw)).toBe('body')
    const unknown = { ...raw, bottomTaperEnabled: 'yes', bottomTaperMode: '' }
    expect(holderBottomTaperEnabledForRawParameters(unknown)).toBe(false)
    expect(holderBottomTaperModeForRawParameters(unknown)).toBe('cavity')
  })

  it('shows only the bottom sizes of the selected shape', () => {
    expect(
      holderBottomTaperFieldKeysForRawParameters(rawFromParameters(holder())),
    ).toEqual(['bottomWidth', 'bottomDepth'])
    expect(
      holderBottomTaperFieldKeysForRawParameters(
        rawFromParameters(holder({ compartmentShape: 'circle' })),
      ),
    ).toEqual(['bottomDiameter'])
    for (const key of ['bottomWidth', 'bottomDepth', 'bottomDiameter']) {
      expect(holderFieldFor(key as never)).toMatchObject({ key, unit: 'mm' })
    }
  })

  it('seeds the shown bottom sizes with 80 % of the top size', () => {
    const raw = rawFromParameters(
      holder({ compartmentWidth: 50, compartmentDepth: 30 }),
    )
    expect(holderBottomTaperSeedForRawParameters(raw)).toEqual([
      ['bottomWidth', '40'],
      ['bottomDepth', '24'],
    ])
    expect(
      holderBottomTaperSeedForRawParameters(
        rawFromParameters(
          holder({ compartmentShape: 'circle', compartmentDiameter: 33.3 }),
        ),
      ),
    ).toEqual([['bottomDiameter', '26.64']])
  })

  it('seeds a tiny top with the smallest valid bottom size', () => {
    const raw = rawFromParameters(
      holder({ compartmentWidth: 1.2, compartmentDepth: 1 }),
    )
    const minimum = String(
      OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION.minBottomExtent,
    )
    expect(holderBottomTaperSeedForRawParameters(raw)).toEqual([
      ['bottomWidth', minimum],
      ['bottomDepth', minimum],
    ])
  })

  it('leaves a bottom size unseeded while its top size does not parse', () => {
    const raw = { ...rawFromParameters(holder()), compartmentWidth: '' }
    expect(holderBottomTaperSeedForRawParameters(raw)).toEqual([
      ['bottomDepth', '20'],
    ])
  })
})
