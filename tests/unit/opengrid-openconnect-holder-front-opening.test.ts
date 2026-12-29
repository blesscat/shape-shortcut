import { describe, expect, it } from 'vitest'
import {
  openGridOpenConnectHolderFileName,
  openGridOpenConnectHolderFrontOpeningFor,
  openGridOpenConnectHolderLayoutFor,
  openGridOpenConnectHolderMaximumFrontOpeningWidthFor,
  OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION,
  OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS,
  OPENGRID_OPENCONNECT_HOLDER_PARAMETER_KEYS,
  validateOpenGridOpenConnectHolderParameters,
  type OpenGridOpenConnectHolderParameters,
} from '../../src/cad-contract/units/opengrid-openconnect-holder'

const FRONT_OPENING_KEYS = [
  'frontOpeningEnabled',
  'frontOpeningWidth',
  'frontOpeningBottomMargin',
] as const

function holder(
  overrides: Partial<OpenGridOpenConnectHolderParameters> = {},
): OpenGridOpenConnectHolderParameters {
  return { ...OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS, ...overrides }
}

function opened(
  overrides: Partial<OpenGridOpenConnectHolderParameters> = {},
): OpenGridOpenConnectHolderParameters {
  return holder({ frontOpeningEnabled: true, ...overrides })
}

// A snapshot saved by Phase 1, before the front-opening keys existed.
function phaseOneSnapshot(
  overrides: Partial<OpenGridOpenConnectHolderParameters> = {},
): Record<string, unknown> {
  const value: Record<string, unknown> = { ...holder(overrides) }
  for (const key of FRONT_OPENING_KEYS) delete value[key]
  return value
}

function issuesFor(value: unknown) {
  const validation = validateOpenGridOpenConnectHolderParameters(value)
  return validation.valid ? [] : validation.issues
}

function issueFieldsFor(value: unknown): string[] {
  return issuesFor(value).map(({ field }) => field)
}

describe('OpenGrid OpenConnect holder front opening contract', () => {
  it('starts disabled at a 20 mm width and a 10 mm bottom margin', () => {
    expect(OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS).toMatchObject({
      frontOpeningEnabled: false,
      frontOpeningWidth: 20,
      frontOpeningBottomMargin: 10,
    })
    expect(OPENGRID_OPENCONNECT_HOLDER_PARAMETER_KEYS).toEqual(
      expect.arrayContaining([...FRONT_OPENING_KEYS]),
    )
    expect(openGridOpenConnectHolderFrontOpeningFor(holder())).toBeNull()
  })

  it('loads a Phase 1 snapshot with the opening disabled', () => {
    const legacy = phaseOneSnapshot({ columnCount: 2, tiltAngle: 15 })
    expect(validateOpenGridOpenConnectHolderParameters(legacy)).toEqual({
      valid: true,
      value: holder({ columnCount: 2, tiltAngle: 15 }),
    })
  })

  it('reports each missing opening key when only some are present', () => {
    const partial = { ...phaseOneSnapshot(), frontOpeningEnabled: true }
    expect(issueFieldsFor(partial)).toEqual([
      'frontOpeningWidth',
      'frontOpeningBottomMargin',
    ])
  })

  const configuration = OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION

  it.each([
    ['frontOpeningEnabled', 'true'],
    ['frontOpeningEnabled', 1],
    ['frontOpeningWidth', configuration.minFrontOpeningWidth - 0.5],
    ['frontOpeningWidth', configuration.maxFrontOpeningWidth + 0.5],
    ['frontOpeningWidth', Number.NaN],
    [
      'frontOpeningBottomMargin',
      configuration.minFrontOpeningBottomMargin - 0.5,
    ],
    [
      'frontOpeningBottomMargin',
      configuration.maxFrontOpeningBottomMargin + 0.5,
    ],
  ] as const)('rejects %s = %s on its own field', (field, value) => {
    expect(issueFieldsFor({ ...holder(), [field]: value })).toEqual([field])
  })

  it('rejects an opening that reaches the front fillets of the default body', () => {
    // 42.4 mm body, 2.5 mm radius: each side keeps at least 2.55 mm.
    const layout = openGridOpenConnectHolderLayoutFor(holder())
    expect(
      openGridOpenConnectHolderMaximumFrontOpeningWidthFor(layout, holder()),
    ).toBeCloseTo(37.3, 9)
    expect(issuesFor(opened({ frontOpeningWidth: 37.3 }))).toEqual([])
    expect(issuesFor(opened({ frontOpeningWidth: 37.4 }))).toEqual([
      {
        field: 'frontOpeningWidth',
        messageId: 'validation.holderFrontOpeningTooWide',
      },
    ])
  })

  it('keeps at least one wall of front material at each side of a sharp body', () => {
    // r = 0, 1.2 mm walls: the opening may span the 40 mm group, no wider.
    const sharp = { frontCornerRadius: 0 }
    expect(issueFieldsFor(opened({ ...sharp, frontOpeningWidth: 40 }))).toEqual(
      [],
    )
    expect(
      issueFieldsFor(opened({ ...sharp, frontOpeningWidth: 40.5 })),
    ).toEqual(['frontOpeningWidth'])
  })

  it('rejects a bottom margin that leaves an opening under 1 mm tall', () => {
    const highestMargin =
      holder().compartmentHeight - configuration.minFrontOpeningHeight
    expect(
      issueFieldsFor(opened({ frontOpeningBottomMargin: highestMargin })),
    ).toEqual([])
    expect(
      issuesFor(opened({ frontOpeningBottomMargin: highestMargin + 0.5 })),
    ).toEqual([
      {
        field: 'frontOpeningBottomMargin',
        messageId: 'validation.holderFrontOpeningTooLow',
      },
    ])
  })

  it('ignores the fit of a disabled opening', () => {
    expect(
      issueFieldsFor(
        holder({
          frontOpeningWidth: configuration.maxFrontOpeningWidth,
          frontOpeningBottomMargin: configuration.maxFrontOpeningBottomMargin,
        }),
      ),
    ).toEqual([])
  })

  it('cuts one centred notch through the front wall and a quarter of the front row', () => {
    const value = opened({
      columnCount: 3,
      rowCount: 2,
      compartmentWidth: 20,
      compartmentDepth: 16,
      frontOpeningWidth: 30,
      frontOpeningBottomMargin: 5,
    })
    const layout = openGridOpenConnectHolderLayoutFor(value)
    const region = openGridOpenConnectHolderFrontOpeningFor(value)!
    expect(region.min[0]).toBeCloseTo(-15, 9)
    expect(region.max[0]).toBeCloseTo(15, 9)
    expect(region.min[1]).toBeCloseTo(-layout.bodyDepth, 9)
    expect(region.max[1]).toBeCloseTo(-layout.bodyDepth + 1.2 + 16 / 4, 9)
    // The cut ends inside the front row, well ahead of the wall between rows.
    const frontRowRearEdge = -layout.bodyDepth + 1.2 + 16
    expect(region.max[1]).toBeLessThan(frontRowRearEdge)
    expect(region.min[2]).toBeCloseTo(1.2 + 5, 9)
    expect(region.max[2]).toBeCloseTo(layout.bodyThickness, 9)
  })

  it('names the opening in the export only when it is enabled', () => {
    const phaseOneName =
      'opengrid-openconnect-holder-x1-y1-rectangle-w40-d25-h40-b1.2-t1.2-fr2.5-minimum-a0-ohcenter-ovtop'
    expect(openGridOpenConnectHolderFileName(holder())).toBe(
      `${phaseOneName}.step`,
    )
    expect(
      openGridOpenConnectHolderFileName(
        holder({ frontOpeningWidth: 12, frontOpeningBottomMargin: 4 }),
      ),
    ).toBe(`${phaseOneName}.step`)
    expect(openGridOpenConnectHolderFileName(opened())).toBe(
      `${phaseOneName}-fow20-fob10.step`,
    )
  })

  it('keeps the derived layout of a Phase 1 snapshot', () => {
    expect(
      openGridOpenConnectHolderLayoutFor(opened({ frontOpeningWidth: 12 })),
    ).toEqual(openGridOpenConnectHolderLayoutFor(holder()))
  })

  it('accepts the smallest opening at the configured minimums', () => {
    const value = opened({
      frontOpeningWidth: configuration.minFrontOpeningWidth,
      frontOpeningBottomMargin:
        holder().compartmentHeight - configuration.minFrontOpeningHeight,
    })
    expect(issueFieldsFor(value)).toEqual([])
  })
})
