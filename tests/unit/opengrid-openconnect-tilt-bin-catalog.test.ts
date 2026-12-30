import { describe, expect, it } from 'vitest'
import {
  OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION,
  OPENGRID_OPENCONNECT_TILT_BIN_DEFAULT_PARAMETERS,
  OPENGRID_OPENCONNECT_TILT_BIN_PARTS,
  boundsForModel,
  type OpenGridOpenConnectTiltBinParameters,
  type OpenGridOpenConnectTiltBinPart,
} from '../../src/cad-contract/units'
import {
  getModelDefinition,
  groupModelDefinitions,
} from '../../src/features/cad/model-catalog'
import { translate } from '../../src/i18n'
import { localizedCadPathFor } from '../../src/i18n/routes'

const MODEL_ID = 'opengrid-openconnect-tilt-bin'
const definition = getModelDefinition(MODEL_ID)!
const SINGLE_PARTS = OPENGRID_OPENCONNECT_TILT_BIN_PARTS.filter(
  (part) => part !== 'assembly',
)

function tiltBin(
  overrides: Partial<OpenGridOpenConnectTiltBinParameters> = {},
): OpenGridOpenConnectTiltBinParameters {
  return { ...OPENGRID_OPENCONNECT_TILT_BIN_DEFAULT_PARAMETERS, ...overrides }
}

function stepName(parameters: OpenGridOpenConnectTiltBinParameters): string {
  return definition.exportFileName(parameters)
}

describe('OpenGrid OpenConnect tilt bin catalog entry', () => {
  it('resolves one independent component under a single identity', () => {
    expect(definition).toMatchObject({
      id: MODEL_ID,
      buildKey: MODEL_ID,
      family: 'opengrid',
      supportedSystemContexts: ['wall'],
    })
    expect(localizedCadPathFor('en', MODEL_ID)).toBe(`/en/cad/${MODEL_ID}`)
    for (const locale of ['en', 'zh-Hant'] as const) {
      expect(translate(locale, definition.displayName)).toMatch(/^OpenGrid /)
    }
  })

  it('appears in the Wall subgroup only', () => {
    const subgroups = groupModelDefinitions().find(
      (group) => group.key === 'opengrid',
    )!.subgroups!
    const idsIn = (key: 'desk' | 'wall') =>
      subgroups
        .find((subgroup) => subgroup.key === key)!
        .definitions.map((entry) => entry.id)
    expect(idsIn('wall')).toContain(MODEL_ID)
    expect(idsIn('desk')).not.toContain(MODEL_ID)
    const wallEntry = subgroups
      .find((subgroup) => subgroup.key === 'wall')!
      .definitions.find((entry) => entry.id === MODEL_ID)!
    expect(wallEntry.previewImage).toMatchObject({
      src: '/model-previews/opengrid-openconnect-tilt-bin-wall.webp',
      darkSrc: '/model-previews/opengrid-openconnect-tilt-bin-wall-dark.webp',
    })
  })

  it('starts from the contract defaults and its numeric ranges', () => {
    expect(definition.defaultParameters).toEqual(
      OPENGRID_OPENCONNECT_TILT_BIN_DEFAULT_PARAMETERS,
    )
    const configuration = OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION
    for (const field of definition.parameterSchema) {
      const range = configuration[field.key as keyof typeof configuration] as {
        min: number
        max: number
        default: number
      }
      expect(field).toMatchObject({
        min: range.min,
        max: range.max,
        defaultValue: range.default,
      })
    }
    expect(definition.parameterSchema.map((field) => field.key)).toEqual([
      'cols',
      'rows',
      'depth',
      'wallThickness',
      'clearance',
      'tiltAngle',
    ])
  })

  it('validates through the contract and reports the offending field', () => {
    expect(definition.validateParameters(tiltBin())).toEqual({
      valid: true,
      value: { modelId: MODEL_ID, parameters: tiltBin() },
    })
    expect(
      definition.validateParameters({
        ...tiltBin(),
        topSurface: 'opengrid-full',
      }),
    ).toMatchObject({ valid: false, issues: [{ field: 'topSurface' }] })
  })

  it('blocks every download for the assembly with the pick-a-part hint', () => {
    for (const assemblyPose of ['closed', 'slid', 'tilted'] as const) {
      const assembly = tiltBin({ part: 'assembly', assemblyPose })
      const hintKey = definition.exportBlockedHintKey?.(assembly)
      expect(hintKey).toBe('panel.tiltBin.pickPartToDownload')
      for (const locale of ['en', 'zh-Hant'] as const) {
        expect(translate(locale, hintKey!)).not.toMatch(/^⟦/)
      }
    }
  })

  it('enables STEP and STL for every single part and never offers 3MF', () => {
    for (const part of OPENGRID_OPENCONNECT_TILT_BIN_PARTS) {
      expect(definition.threeMfFileName?.(tiltBin({ part }))).toBeNull()
    }
    for (const part of SINGLE_PARTS) {
      const parameters = tiltBin({ part })
      expect(definition.exportBlockedHintKey?.(parameters)).toBeNull()
      expect(stepName(parameters)).toMatch(
        new RegExp(`^opengrid-openconnect-tilt-bin-${part}-.+\\.step$`),
      )
      expect(definition.stlFileName(parameters)).toBe(
        stepName(parameters).replace(/\.step$/, '.stl'),
      )
    }
  })

  it('keeps names stable for the pose and the bin tilt angle', () => {
    for (const part of SINGLE_PARTS) {
      expect(stepName(tiltBin({ part, assemblyPose: 'closed' }))).toBe(
        stepName(tiltBin({ part, assemblyPose: 'tilted' })),
      )
    }
    expect(stepName(tiltBin({ part: 'bin', tiltAngle: 30 }))).toBe(
      stepName(tiltBin({ part: 'bin', tiltAngle: 45 })),
    )
  })

  it.each([
    ['backplate', { clearance: 0.45 }],
    ['backplate', { openConnectDirection: 'left' }],
    ['backplate', { rows: 3 }],
    ['housing', { clearance: 0.45 }],
    ['housing', { tiltAngle: 35 }],
    ['housing', { topSurface: 'flat' }],
    ['housing', { openConnectDirection: 'left' }],
    ['housing', { depth: 80 }],
    ['bin', { clearance: 0.45 }],
    ['bin', { topSurface: 'flat' }],
    ['bin', { wallThickness: 2.0 }],
  ] as const)(
    'renames the %s when %o changes its geometry',
    (part, overrides) => {
      const base = tiltBin({ part: part as OpenGridOpenConnectTiltBinPart })
      expect(stepName({ ...base, ...overrides })).not.toBe(stepName(base))
    },
  )

  it('reports the same bounds as the shared model contract', () => {
    for (const part of OPENGRID_OPENCONNECT_TILT_BIN_PARTS) {
      const parameters = tiltBin({ part, assemblyPose: 'tilted' })
      expect(definition.boundsForParameters(parameters)).toEqual(
        boundsForModel({ modelId: MODEL_ID, parameters }),
      )
    }
  })
})
