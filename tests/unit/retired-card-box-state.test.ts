import { describe, expect, it } from 'vitest'

import {
  COMPONENT_PARAMETER_STORAGE_KEY,
  createComponentParameterStore,
} from '../../src/features/cad/parameters'
import {
  GAME_BOX_CONFIGURATION,
  OPENGRID_STACKABLE_BOX_DEFAULT_PARAMETERS,
} from '../../src/cad-contract/units'
import {
  SCENE_FILE_KIND,
  SCENE_FILE_SCHEMA_VERSION,
} from '../../src/cad-contract/scene'
import { parsePlaygroundSceneFile } from '../../src/features/cad/playground/scene-file'

/**
 * The saved state of a retired component.
 *
 * `card-box` left the catalog, so the state a browser still carries for it
 * must not break anything: the persisted parameters are ignored and dropped,
 * a shared scene names it as an unknown model, and the old cover-SVG key is
 * never read.
 */

type MemoryStorage = {
  data: Map<string, string>
  getItem: (key: string) => string | null
  setItem: (key: string, value: string) => void
}

function createMemoryStorage(initial: Record<string, string>): MemoryStorage {
  const data = new Map(Object.entries(initial))
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value)
    },
  }
}

/** The persisted payload a browser still holds from before the retirement. */
function payloadWithRetiredEntry(): string {
  return JSON.stringify({
    version: 2,
    values: {
      legacy: {
        'card-box': {
          part: 'assembly',
          cardWidth: 70,
          cardHeight: 120,
          storageDepth: 72,
          dividerTabPosition: 'left',
          dividerText: '',
          dividerStyle: 'raised',
          coverTitle: 'CARDS',
          coverTitleTextHeight: 6,
          coverSubtitle: '',
          coverSubtitleTextHeight: 5,
          coverSvgWidth: 40,
          coverVerticalPosition: 30,
          coverStyle: 'raised',
          usesCoverSvg: false,
          coverSvgFingerprint: '',
        },
        'opengrid-stackable-box': {
          ...OPENGRID_STACKABLE_BOX_DEFAULT_PARAMETERS,
          x: 2,
        },
      },
    },
  })
}

describe('the saved state of a retired card-box', () => {
  it('ignores the persisted card-box parameters and drops them on the next write', () => {
    const storage = createMemoryStorage({
      [COMPONENT_PARAMETER_STORAGE_KEY]: payloadWithRetiredEntry(),
    })
    const store = createComponentParameterStore({ storage })

    try {
      // The retired entry never reaches the store.
      const persisted = storage.getItem(COMPONENT_PARAMETER_STORAGE_KEY)
      expect(persisted).toContain('card-box')

      let entries: Record<string, unknown> = {}
      const unsubscribe = store.subscribe((value) => {
        entries = value as Record<string, unknown>
      })
      try {
        expect(Object.keys(entries)).not.toContain('card-box')
        // The other components keep their saved values.
        expect(Object.keys(entries)).toContain('opengrid-stackable-box')
      } finally {
        unsubscribe()
      }

      // Writing another component rewrites the record from the catalog only.
      store.set('game-box', { ...GAME_BOX_CONFIGURATION.defaultParameters })

      const rewritten = storage.getItem(COMPONENT_PARAMETER_STORAGE_KEY)
      expect(rewritten).not.toContain('card-box')
      expect(rewritten).toContain('game-box')
      // The other components keep their saved values.
      expect(rewritten).toContain('opengrid-stackable-box')
    } finally {
      store.dispose()
    }
  })

  it('rejects a shared scene that names card-box as an unknown model', () => {
    const result = parsePlaygroundSceneFile({
      schemaVersion: SCENE_FILE_SCHEMA_VERSION,
      kind: SCENE_FILE_KIND,
      grid: { system: 'opengrid' },
      colors: { primary: '#112233', secondary: '#445566' },
      instances: [
        {
          modelId: 'card-box',
          parameters: {},
          wallPlacement: { cellX: 0, cellY: 0, rotation: 0, supportedBy: null },
        },
      ],
    })

    expect(result.valid).toBe(false)
    if (result.valid) return
    expect(result.error.messageId).toBe('diagnostic.sceneUnknownModel')
    expect(result.error.params).toEqual({ modelId: 'card-box' })
  })

  it('leaves the old card-box cover-SVG key unread', () => {
    const storage = createMemoryStorage({
      'shape-shortcut:card-box-cover-svg:v1': JSON.stringify({
        fingerprint: 'abc12345',
        outlines: {
          fingerprint: 'abc12345',
          width: 40,
          height: 40,
          groups: [],
        },
      }),
    })

    // The game-box store uses its own key, so the retired one is never read
    // and never migrated.
    const store = createComponentParameterStore({ storage })
    try {
      store.set('game-box', { ...GAME_BOX_CONFIGURATION.defaultParameters })
    } finally {
      store.dispose()
    }

    expect(
      storage.data.get('shape-shortcut:card-box-cover-svg:v1'),
    ).toBeDefined()
    expect(storage.data.has('shape-shortcut:game-box-cover-svg:v1')).toBe(false)
  })
})
