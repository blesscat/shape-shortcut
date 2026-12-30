import { describe, expect, it } from 'vitest'
import {
  OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION,
  OPENGRID_OPENCONNECT_TILT_BIN_DEFAULT_PARAMETERS,
  OPENGRID_OPENCONNECT_TILT_BIN_DIRECTIONS,
  type OpenGridOpenConnectTiltBinParameters,
} from '../../src/cad-contract/units'
import { rawFromParameters } from '../../src/components/cad/workspace/validation'
import {
  TILT_BIN_CHOICE_OPTIONS,
  TILT_BIN_FIT_FIELD_KEYS,
  TILT_BIN_SIZE_FIELD_KEYS,
  tiltBinChoiceDescriptionKeyFor,
  tiltBinFieldFor,
  tiltBinKeepOutReadoutFor,
  tiltBinLiteTopReadoutFor,
  tiltBinPoseControlDisabledFor,
  tiltBinRawValueFor,
  tiltBinSlotRotationDegreesFor,
} from '../../src/components/cad/component-panels/opengrid-openconnect-tilt-bin/tilt-bin-parameters'
import {
  TILT_BIN_KEEP_OUT_ASSUMPTIONS,
  TILT_BIN_KEEP_OUT_DEPTHS,
  tiltBinKeepOutRows,
} from '../../src/features/docs/tilt-bin-guide'
import { translate } from '../../src/i18n'

function rawTiltBin(
  overrides: Partial<OpenGridOpenConnectTiltBinParameters> = {},
): Record<string, string> {
  return rawFromParameters({
    ...OPENGRID_OPENCONNECT_TILT_BIN_DEFAULT_PARAMETERS,
    ...overrides,
  })
}

describe('tilt bin panel', () => {
  it('reads the keep-out from the contract formulas for each depth', () => {
    const lite = [40, 60, 80, 100].map((depth) =>
      tiltBinKeepOutReadoutFor(
        rawTiltBin({ depth, tiltAngle: 40, topSurface: 'opengrid-lite' }),
      ),
    )
    expect(lite).toEqual([
      { drop: '12.7', reach: '44.1' },
      { drop: '25.5', reach: '59.5' },
      { drop: '38.4', reach: '74.8' },
      { drop: '51.2', reach: '90.1' },
    ])
    expect(
      tiltBinKeepOutReadoutFor(
        rawTiltBin({ depth: 60, tiltAngle: 40, topSurface: 'flat' }),
      )?.reach,
    ).toBe('60.5')
  })

  it('hides the keep-out and Lite readouts while an input is invalid', () => {
    const invalid = { ...rawTiltBin(), depth: '35' }
    expect(tiltBinKeepOutReadoutFor(invalid)).toBeNull()
    expect(tiltBinLiteTopReadoutFor(invalid)).toBeNull()
  })

  it('summarizes the Lite cells and front strip, and nothing for a flat top', () => {
    expect(
      [40, 60, 80, 100].map((depth) =>
        tiltBinLiteTopReadoutFor(rawTiltBin({ depth, cols: 2 })),
      ),
    ).toEqual([
      { cells: 2, frontStrip: '14.7' },
      { cells: 4, frontStrip: '6.7' },
      { cells: 4, frontStrip: '26.7' },
      { cells: 6, frontStrip: '18.7' },
    ])
    expect(tiltBinLiteTopReadoutFor(rawTiltBin({ topSurface: 'flat' }))).toBe(
      null,
    )
  })

  it('enables the pose only for the assembly', () => {
    expect(
      tiltBinPoseControlDisabledFor(rawTiltBin({ part: 'assembly' })),
    ).toBe(false)
    for (const part of ['backplate', 'housing', 'bin'] as const) {
      expect(tiltBinPoseControlDisabledFor(rawTiltBin({ part }))).toBe(true)
    }
    expect(tiltBinPoseControlDisabledFor({})).toBe(false)
  })

  it('offers every contract choice with a translated label and description', () => {
    for (const options of Object.values(TILT_BIN_CHOICE_OPTIONS)) {
      expect(options.length).toBeGreaterThan(1)
      for (const option of options) {
        for (const locale of ['en', 'zh-Hant'] as const) {
          expect(translate(locale, option.labelKey)).not.toMatch(/^⟦/)
          expect(translate(locale, option.descriptionKey)).not.toMatch(/^⟦/)
        }
      }
    }
    expect(
      TILT_BIN_CHOICE_OPTIONS.openConnectDirection.map(
        (option) => option.value,
      ),
    ).toEqual([...OPENGRID_OPENCONNECT_TILT_BIN_DIRECTIONS])
  })

  it('describes the selected choice and falls back to the first one', () => {
    expect(
      tiltBinChoiceDescriptionKeyFor(
        'topSurface',
        rawTiltBin({ topSurface: 'flat' }),
      ),
    ).toBe('panel.tiltBin.topSurface.flat.description')
    expect(tiltBinChoiceDescriptionKeyFor('part', { part: 'lid' })).toBe(
      TILT_BIN_CHOICE_OPTIONS.part[0]!.descriptionKey,
    )
  })

  it('turns the lock arrow with the slot rotation, and not for an unknown direction', () => {
    const rotations = OPENGRID_OPENCONNECT_TILT_BIN_DIRECTIONS.map(
      (openConnectDirection) =>
        tiltBinSlotRotationDegreesFor(rawTiltBin({ openConnectDirection })),
    )
    expect(new Set(rotations).size).toBe(rotations.length)
    expect(tiltBinSlotRotationDegreesFor({ openConnectDirection: 'up' })).toBe(
      rotations[OPENGRID_OPENCONNECT_TILT_BIN_DIRECTIONS.indexOf('up')],
    )
    expect(
      tiltBinSlotRotationDegreesFor({ openConnectDirection: 'diagonal' }),
    ).toBe(0)
  })

  it('groups every numeric field once and falls back to defaults before an edit', () => {
    const keys = [...TILT_BIN_SIZE_FIELD_KEYS, ...TILT_BIN_FIT_FIELD_KEYS]
    expect(new Set(keys).size).toBe(keys.length)
    for (const key of keys) {
      expect(tiltBinFieldFor(key).key).toBe(key)
      expect(tiltBinRawValueFor({}, key)).toBe(
        String(OPENGRID_OPENCONNECT_TILT_BIN_DEFAULT_PARAMETERS[key]),
      )
    }
  })
})

describe('tilt bin docs keep-out table', () => {
  it('lists the formula values at the documented defaults', () => {
    // The spec scenario values below hold at a 40° stop: the table's default.
    expect(TILT_BIN_KEEP_OUT_ASSUMPTIONS).toEqual({
      tiltAngle: OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION.tiltAngle.default,
      wallThickness:
        OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION.wallThickness.default,
      clearance: OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION.clearance.default,
    })
    expect(tiltBinKeepOutRows()).toEqual(
      TILT_BIN_KEEP_OUT_DEPTHS.map((depth, index) => ({
        depth,
        drop: ['12.7', '25.5', '38.4', '51.2'][index],
        reachLite: ['44.1', '59.5', '74.8', '90.1'][index],
        reachFlat: tiltBinKeepOutReadoutFor(
          rawTiltBin({ depth, topSurface: 'flat' }),
        )!.reach,
      })),
    )
    expect(tiltBinKeepOutRows()[1]?.reachFlat).toBe('60.5')
  })
})
