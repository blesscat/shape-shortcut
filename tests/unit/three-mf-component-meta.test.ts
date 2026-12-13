import { describe, expect, it } from 'vitest'

import type { ComponentThreeMfMeta } from '../../src/cad-contract/three-mf'
import {
  THREE_MF_WALL_COVER_META,
  threeMfMetaFor,
  type ThreeMfPackageMeta,
} from '../../src/cad-kernel/export'
import {
  collectComponentThreeMfMetas,
  type ComponentThreeMfMetaModule,
} from '../../src/cad-kernel/export/three-mf-collect'

/**
 * The per-component metadata modules the shared 3MF writer collects. This
 * glob mirrors the production one in `src/cad-kernel/export/three-mf.ts`.
 */
const metaModules = import.meta.glob<ComponentThreeMfMetaModule>(
  '../../src/cad-kernel/components/*/three-mf.ts',
  { eager: true },
)

const FILE_NAME = 'exported-package.3mf'

/**
 * The shared palette as it was before the metadata moved, pinned as
 * literals. This file is the compatibility baseline that proves every
 * two-colour 3MF stays byte-for-byte the same, so it has to pin the colours
 * that were in use before the move rather than read the current palette
 * constant: reading the constant would move the baseline with every palette
 * change and the test would stop proving anything. That makes this file the
 * deliberate exception to "do not copy configuration values into a test".
 */
const HISTORICAL_BASE_COLOR = '#4e7cff'
const HISTORICAL_ACCENT_COLOR = '#f59e0b'

/**
 * The metadata every model id resolved to before the metadata moved into the
 * component folders. The colours are the shared default palette, except for
 * the Wall Cover fallback, which keeps its historical contract colours.
 */
const EXPECTED_METAS: ReadonlyArray<
  readonly [ComponentThreeMfMeta['modelId'], ThreeMfPackageMeta]
> = [
  [
    'opengrid-label-card',
    {
      modelSettingsName: 'opengrid-label-card',
      sourceFileName: FILE_NAME,
      platerName: 'OpenGrid Label Card',
      baseMaterialName: 'Label Card Body',
      baseMaterialColor: HISTORICAL_BASE_COLOR,
      accentMaterialName: 'Label Card Accent',
      accentMaterialColor: HISTORICAL_ACCENT_COLOR,
      accentPartName: 'accent',
    },
  ],
  [
    'card-box',
    {
      modelSettingsName: 'card-box',
      sourceFileName: FILE_NAME,
      platerName: 'Card Box',
      baseMaterialName: 'Card Box Body',
      baseMaterialColor: HISTORICAL_BASE_COLOR,
      accentMaterialName: 'Card Box Accent',
      accentMaterialColor: HISTORICAL_ACCENT_COLOR,
      accentPartName: 'accent',
    },
  ],
  [
    'game-box',
    {
      modelSettingsName: 'game-box',
      sourceFileName: FILE_NAME,
      platerName: 'Game Box',
      baseMaterialName: 'Game Box Body',
      baseMaterialColor: HISTORICAL_BASE_COLOR,
      accentMaterialName: 'Game Box Accent',
      accentMaterialColor: HISTORICAL_ACCENT_COLOR,
      accentPartName: 'accent',
    },
  ],
  [
    'opengrid-stackable-cylinder',
    {
      modelSettingsName: 'opengrid-stackable-cylinder',
      sourceFileName: FILE_NAME,
      platerName: 'OpenGrid Stackable Cylinder',
      baseMaterialName: 'Cylinder Body',
      baseMaterialColor: HISTORICAL_BASE_COLOR,
      accentMaterialName: 'Cylinder Rim',
      accentMaterialColor: HISTORICAL_ACCENT_COLOR,
      accentPartName: 'rim',
    },
  ],
  [
    'opengrid-stackable-box',
    {
      modelSettingsName: 'opengrid-stackable-box',
      sourceFileName: FILE_NAME,
      platerName: 'OpenGrid Stackable Box',
      baseMaterialName: 'Box Body',
      baseMaterialColor: HISTORICAL_BASE_COLOR,
      accentMaterialName: 'Box Rim',
      accentMaterialColor: HISTORICAL_ACCENT_COLOR,
      accentPartName: 'rim',
    },
  ],
  [
    'opengrid-organizer-box',
    {
      modelSettingsName: 'opengrid-organizer-box',
      sourceFileName: FILE_NAME,
      platerName: 'OpenGrid Organizer Box',
      baseMaterialName: 'Organizer Body',
      baseMaterialColor: HISTORICAL_BASE_COLOR,
      accentMaterialName: 'Organizer Rim',
      accentMaterialColor: HISTORICAL_ACCENT_COLOR,
      accentPartName: 'rim',
    },
  ],
  [
    'opengrid-divider',
    {
      modelSettingsName: 'opengrid-divider',
      sourceFileName: FILE_NAME,
      platerName: 'OpenGrid Divider',
      baseMaterialName: 'Divider Body',
      baseMaterialColor: HISTORICAL_BASE_COLOR,
      accentMaterialName: 'Divider Rim',
      accentMaterialColor: HISTORICAL_ACCENT_COLOR,
      accentPartName: 'rim',
    },
  ],
  [
    'opengrid-openconnect-organizer',
    {
      modelSettingsName: 'opengrid-openconnect-organizer',
      sourceFileName: FILE_NAME,
      platerName: 'OpenGrid OpenConnect Organizer',
      baseMaterialName: 'Organizer Body',
      baseMaterialColor: HISTORICAL_BASE_COLOR,
      accentMaterialName: 'Organizer Rim',
      accentMaterialColor: HISTORICAL_ACCENT_COLOR,
      accentPartName: 'rim',
    },
  ],
]

const EXPECTED_FALLBACK_META: ThreeMfPackageMeta = {
  modelSettingsName: 'opengrid-wall-cover',
  sourceFileName: 'opengrid-wall-cover.3mf',
  platerName: 'OpenGrid Wall Cover',
  baseMaterialName: 'Wall Cover Body',
  baseMaterialColor: '#657080',
  accentMaterialName: 'Wall Cover Text',
  accentMaterialColor: '#F4C542',
  accentPartName: 'text',
}

describe('per-component 3MF package metadata', () => {
  it.each(EXPECTED_METAS)(
    'resolves the unchanged metadata of %s',
    (modelId, expected) => {
      expect(threeMfMetaFor(modelId, FILE_NAME)).toEqual(expected)
    },
  )

  it('resolves the unchanged metadata of the retired label tag model', () => {
    expect(threeMfMetaFor('opengrid-label-tag', FILE_NAME)).toEqual({
      modelSettingsName: 'opengrid-label-tag',
      sourceFileName: FILE_NAME,
      platerName: 'OpenGrid Label Tag',
      baseMaterialName: 'Label Tag Body',
      baseMaterialColor: HISTORICAL_BASE_COLOR,
      accentMaterialName: 'Label Tag Icon',
      accentMaterialColor: HISTORICAL_ACCENT_COLOR,
      accentPartName: 'icon',
    })
  })

  it('falls back to the unchanged Wall Cover package for a model without metadata', () => {
    expect(threeMfMetaFor('box', FILE_NAME)).toEqual(EXPECTED_FALLBACK_META)
    expect(threeMfMetaFor('box', FILE_NAME)).toBe(THREE_MF_WALL_COVER_META)
  })

  it('keeps the Wall Cover on the unchanged fallback package', () => {
    expect(threeMfMetaFor('opengrid-wall-cover', FILE_NAME)).toEqual(
      EXPECTED_FALLBACK_META,
    )
    expect(threeMfMetaFor('opengrid-wall-cover', FILE_NAME)).toBe(
      THREE_MF_WALL_COVER_META,
    )
  })

  it('collects every component metadata module exactly once', () => {
    const metas = collectComponentThreeMfMetas(metaModules)

    expect(metas.map((meta) => meta.modelId).sort()).toEqual(
      EXPECTED_METAS.map(([modelId]) => modelId).sort(),
    )
  })
})

describe('the 3MF metadata collector', () => {
  const validMeta: ComponentThreeMfMeta = {
    modelId: 'card-box',
    modelSettingsName: 'card-box',
    platerName: 'Card Box',
    baseMaterialName: 'Card Box Body',
    baseMaterialColor: HISTORICAL_BASE_COLOR,
    accentMaterialName: 'Card Box Accent',
    accentMaterialColor: HISTORICAL_ACCENT_COLOR,
    accentPartName: 'accent',
  }

  it('collects one metadata record per module', () => {
    const metas = collectComponentThreeMfMetas({
      'src/cad-kernel/components/card-box/three-mf.ts': {
        threeMfMeta: validMeta,
      },
    })

    expect(metas).toEqual([validMeta])
  })

  it('fails loudly for a malformed module', () => {
    expect(() =>
      collectComponentThreeMfMetas({
        'src/cad-kernel/components/card-box/three-mf.ts':
          {} as ComponentThreeMfMetaModule,
      }),
    ).toThrow(
      'THREE_MF_META_MODULE_INVALID:src/cad-kernel/components/card-box/three-mf.ts',
    )
  })

  it('fails loudly for a module without a model id', () => {
    expect(() =>
      collectComponentThreeMfMetas({
        'src/cad-kernel/components/card-box/three-mf.ts': {
          threeMfMeta: {
            ...validMeta,
            modelId: '' as ComponentThreeMfMeta['modelId'],
          },
        },
      }),
    ).toThrow(
      'THREE_MF_META_MODEL_ID_INVALID:src/cad-kernel/components/card-box/three-mf.ts',
    )
  })

  it('fails loudly for a module with an incomplete metadata field', () => {
    expect(() =>
      collectComponentThreeMfMetas({
        'src/cad-kernel/components/card-box/three-mf.ts': {
          threeMfMeta: { ...validMeta, accentPartName: '' },
        },
      }),
    ).toThrow(
      'THREE_MF_META_FIELD_INVALID:src/cad-kernel/components/card-box/three-mf.ts:accentPartName',
    )
  })

  it('fails loudly for a duplicated model id', () => {
    expect(() =>
      collectComponentThreeMfMetas({
        'src/cad-kernel/components/card-box/three-mf.ts': {
          threeMfMeta: validMeta,
        },
        'src/cad-kernel/components/game-box/three-mf.ts': {
          threeMfMeta: { ...validMeta },
        },
      }),
    ).toThrow('THREE_MF_META_MODEL_ID_DUPLICATED:card-box')
  })
})
