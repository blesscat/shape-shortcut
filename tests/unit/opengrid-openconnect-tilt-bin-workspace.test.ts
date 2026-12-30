import { describe, expect, it } from 'vitest'
import {
  OPENGRID_OPENCONNECT_TILT_BIN_DEFAULT_PARAMETERS,
  OPENGRID_OPENCONNECT_TILT_BIN_PARAMETER_KEYS,
  validateModelParameters,
  type OpenGridOpenConnectTiltBinParameters,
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
import { systemContextForModel } from '../../src/features/cad/system-entry-context'

const MODEL_ID = 'opengrid-openconnect-tilt-bin'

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

function tiltBin(
  overrides: Partial<OpenGridOpenConnectTiltBinParameters> = {},
): OpenGridOpenConnectTiltBinParameters {
  return { ...OPENGRID_OPENCONNECT_TILT_BIN_DEFAULT_PARAMETERS, ...overrides }
}

function parseTiltBin(raw: Record<string, string>) {
  return parseRawParameters(raw, MODEL_ID)
}

describe('OpenGrid OpenConnect tilt bin workspace integration', () => {
  it('round-trips a complete typed snapshot through the raw panel strings', () => {
    const value = tiltBin({
      part: 'housing',
      assemblyPose: 'tilted',
      cols: 4,
      rows: 3,
      depth: 85,
      wallThickness: 2.6,
      clearance: 0.45,
      tiltAngle: 33,
      topSurface: 'flat',
      openConnectDirection: 'left',
    })
    const raw = rawFromParameters(value)

    expect(raw).toEqual({
      part: 'housing',
      assemblyPose: 'tilted',
      cols: '4',
      rows: '3',
      depth: '85',
      wallThickness: '2.6',
      clearance: '0.45',
      tiltAngle: '33',
      topSurface: 'flat',
      openConnectDirection: 'left',
    })
    expect(Object.keys(raw)).toEqual([
      ...OPENGRID_OPENCONNECT_TILT_BIN_PARAMETER_KEYS,
    ])
    expect(parseTiltBin(raw)).toEqual({ valid: true, value })
    expect(validateModelParameters(MODEL_ID, value)).toEqual({
      valid: true,
      value: { modelId: MODEL_ID, parameters: value },
    })
  })

  it.each([
    ['part', 'lid'],
    ['assemblyPose', 'open'],
    ['cols', '5'],
    ['cols', '2.5'],
    ['rows', '1'],
    ['depth', '35'],
    ['depth', '62'],
    ['wallThickness', '1.9'],
    ['clearance', '0.7'],
    ['tiltAngle', '50'],
    ['tiltAngle', ''],
    ['topSurface', 'opengrid-full'],
    ['openConnectDirection', 'diagonal'],
  ])('reports %s = %j on its own field', (field, value) => {
    expect(
      parseTiltBin({ ...rawFromParameters(tiltBin()), [field]: value }),
    ).toMatchObject({ valid: false, field })
  })

  it('rejects a snapshot that is missing a field or carries an unknown one', () => {
    const { depth: _depth, ...withoutDepth } = rawFromParameters(tiltBin())
    expect(parseTiltBin(withoutDepth)).toMatchObject({
      valid: false,
      field: 'depth',
    })
    expect(
      parseTiltBin({ ...rawFromParameters(tiltBin()), holeCountX: '2' }),
    ).toMatchObject({ valid: false })
  })

  it('starts from a fresh copy of the canonical defaults', () => {
    const first = initialCadState(MODEL_ID).input
    const second = initialCadState(MODEL_ID).input
    expect(first).toEqual(OPENGRID_OPENCONNECT_TILT_BIN_DEFAULT_PARAMETERS)
    expect(second).not.toBe(first)
  })

  it('keeps the Wall entry context and drops the Desk one', () => {
    expect(systemContextForModel(MODEL_ID, 'wall')).toBe('wall')
    expect(systemContextForModel(MODEL_ID, 'desk')).toBeUndefined()
  })

  it('persists Wall values without leaking them into another system scope', () => {
    const storage = createMemoryStorage()
    const custom = tiltBin({
      part: 'bin',
      depth: 80,
      topSurface: 'flat',
      openConnectDirection: 'right',
    })
    const store = createComponentParameterStore({
      storage,
      systemContext: 'wall',
    })

    expect(store.set(MODEL_ID, custom)).toBe(true)
    expect(store.get(MODEL_ID)).toEqual(custom)
    store.setSystemContext('desk')
    expect(store.get(MODEL_ID)).toEqual(
      OPENGRID_OPENCONNECT_TILT_BIN_DEFAULT_PARAMETERS,
    )
    store.dispose()

    const restored = createComponentParameterStore({
      storage,
      systemContext: 'wall',
    })
    expect(restored.get(MODEL_ID)).toEqual(custom)
    expect(storage.getItem(COMPONENT_PARAMETER_STORAGE_KEY)).toContain(MODEL_ID)
    restored.dispose()
  })
})
