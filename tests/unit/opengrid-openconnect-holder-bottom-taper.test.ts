import { describe, expect, it } from 'vitest'
import {
  openGridOpenConnectHolderBottomTaperFor,
  openGridOpenConnectHolderFileName,
  openGridOpenConnectHolderFrontOpeningFor,
  openGridOpenConnectHolderLayoutFor,
  openGridOpenConnectHolderMaximumFrontOpeningWidthFor,
  openGridOpenConnectHolderTaperAnglesFor,
  openGridOpenConnectHolderTaperInsetAt,
  OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION,
  OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS,
  OPENGRID_OPENCONNECT_HOLDER_PARAMETER_KEYS,
  validateOpenGridOpenConnectHolderParameters,
  type OpenGridOpenConnectHolderParameters,
} from '../../src/cad-contract/units/opengrid-openconnect-holder'

const BOTTOM_TAPER_KEYS = [
  'bottomTaperEnabled',
  'bottomTaperMode',
  'bottomWidth',
  'bottomDepth',
  'bottomDiameter',
] as const

const configuration = OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION

function holder(
  overrides: Partial<OpenGridOpenConnectHolderParameters> = {},
): OpenGridOpenConnectHolderParameters {
  return { ...OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS, ...overrides }
}

function tapered(
  overrides: Partial<OpenGridOpenConnectHolderParameters> = {},
): OpenGridOpenConnectHolderParameters {
  return holder({ bottomTaperEnabled: true, ...overrides })
}

function bodyTapered(
  overrides: Partial<OpenGridOpenConnectHolderParameters> = {},
): OpenGridOpenConnectHolderParameters {
  return tapered({ bottomTaperMode: 'body', ...overrides })
}

// A snapshot saved by Phase 2, before the bottom-taper keys existed.
function phaseTwoSnapshot(
  overrides: Partial<OpenGridOpenConnectHolderParameters> = {},
): Record<string, unknown> {
  const value: Record<string, unknown> = { ...holder(overrides) }
  for (const key of BOTTOM_TAPER_KEYS) delete value[key]
  return value
}

function issuesFor(value: unknown) {
  const validation = validateOpenGridOpenConnectHolderParameters(value)
  return validation.valid ? [] : validation.issues
}

function issueFieldsFor(value: unknown): string[] {
  return issuesFor(value).map(({ field }) => field)
}

// The bottom size that tapers one side by `degrees` over the height.
function bottomExtentAt(top: number, height: number, degrees: number) {
  return top - 2 * height * Math.tan((degrees * Math.PI) / 180)
}

describe('OpenGrid OpenConnect holder bottom taper contract', () => {
  it('starts disabled in cavity mode at 80 % of the default top', () => {
    expect(OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS).toMatchObject({
      bottomTaperEnabled: false,
      bottomTaperMode: 'cavity',
      bottomWidth: 32,
      bottomDepth: 20,
      bottomDiameter: 24,
    })
    expect(OPENGRID_OPENCONNECT_HOLDER_PARAMETER_KEYS).toEqual(
      expect.arrayContaining([...BOTTOM_TAPER_KEYS]),
    )
    expect(openGridOpenConnectHolderBottomTaperFor(holder())).toBeNull()
  })

  it('loads a Phase 2 snapshot with the taper disabled', () => {
    const legacy = phaseTwoSnapshot({ frontOpeningEnabled: true })
    expect(validateOpenGridOpenConnectHolderParameters(legacy)).toEqual({
      valid: true,
      value: holder({ frontOpeningEnabled: true }),
    })
  })

  it('reports each missing taper key when only some are present', () => {
    const partial = { ...phaseTwoSnapshot(), bottomTaperEnabled: true }
    expect(issueFieldsFor(partial)).toEqual([
      'bottomTaperMode',
      'bottomWidth',
      'bottomDepth',
      'bottomDiameter',
    ])
  })

  it.each([
    ['bottomTaperEnabled', 'true'],
    ['bottomTaperMode', 'wall'],
    ['bottomWidth', configuration.minBottomExtent - 0.5],
    ['bottomDepth', configuration.maxBottomExtent + 0.5],
    ['bottomDiameter', Number.NaN],
  ] as const)('rejects %s = %s on its own field', (field, value) => {
    expect(issueFieldsFor({ ...holder(), [field]: value })).toEqual([field])
  })

  it('derives the per-side inset and slope from the top and bottom sizes', () => {
    const taper = openGridOpenConnectHolderBottomTaperFor(tapered())!
    expect(taper.mode).toBe('cavity')
    expect(taper.bottomEnvelope).toEqual({ x: 32, y: 20 })
    expect(taper.inset.x).toBeCloseTo(4, 9)
    expect(taper.inset.y).toBeCloseTo(2.5, 9)
    expect(taper.slope.x).toBeCloseTo(4 / 40, 9)
    expect(taper.bodyInset).toEqual({ x: 0, y: 0 })
    // At the floor the face sits a full inset in; at the rim it is flush.
    const thickness = 1.2 + 40
    expect(
      openGridOpenConnectHolderTaperInsetAt(taper, thickness, 1.2).x,
    ).toBeCloseTo(4, 9)
    expect(
      openGridOpenConnectHolderTaperInsetAt(taper, thickness, thickness).x,
    ).toBeCloseTo(0, 9)
  })

  it('insets a body taper by the slope over the whole body thickness', () => {
    const taper = openGridOpenConnectHolderBottomTaperFor(bodyTapered())!
    expect(taper.bodyInset.x).toBeCloseTo((4 / 40) * 41.2, 9)
    expect(taper.bodyInset.y).toBeCloseTo((2.5 / 40) * 41.2, 9)
  })

  it('takes a circle bottom from its diameter alone', () => {
    const taper = openGridOpenConnectHolderBottomTaperFor(
      tapered({ compartmentShape: 'circle', bottomWidth: 300 }),
    )!
    expect(taper.bottomEnvelope).toEqual({ x: 24, y: 24 })
  })

  it('rejects a bottom larger than the top on that axis', () => {
    expect(issuesFor(tapered({ bottomDepth: 26 }))).toEqual([
      {
        field: 'bottomDepth',
        messageId: 'validation.holderBottomTaperLargerThanTop',
      },
    ])
    expect(
      issuesFor(tapered({ compartmentShape: 'circle', bottomDiameter: 31 })),
    ).toEqual([
      {
        field: 'bottomDiameter',
        messageId: 'validation.holderBottomTaperLargerThanTop',
      },
    ])
  })

  it('needs at least the minimum inset on some axis', () => {
    const smallest = 40 - 2 * configuration.minBottomTaperInset
    expect(
      issueFieldsFor(tapered({ bottomWidth: smallest, bottomDepth: 25 })),
    ).toEqual([])
    expect(issuesFor(tapered({ bottomWidth: 39.9, bottomDepth: 25 }))).toEqual([
      {
        field: 'bottomWidth',
        messageId: 'validation.holderBottomTaperTooSmall',
      },
    ])
  })

  it('keeps the major axis of a tapered ellipse, allowing a round bottom', () => {
    const ellipse = { compartmentShape: 'ellipse' as const }
    expect(
      issuesFor(tapered({ ...ellipse, bottomWidth: 18, bottomDepth: 20 })),
    ).toEqual([
      {
        field: 'bottomDepth',
        messageId: 'validation.holderBottomTaperOrientation',
      },
    ])
    expect(
      issueFieldsFor(tapered({ ...ellipse, bottomWidth: 20, bottomDepth: 20 })),
    ).toEqual([])
    // Only an exactly round bottom may differ from the top's orientation.
    expect(
      issueFieldsFor(
        tapered({ ...ellipse, bottomWidth: 20, bottomDepth: 20.0000000001 }),
      ),
    ).toEqual(['bottomDepth'])
  })

  it('ignores the fit of a disabled taper', () => {
    expect(
      issueFieldsFor(holder({ bottomWidth: 300, bottomTaperMode: 'body' })),
    ).toEqual([])
  })

  it('caps the body taper angle but leaves a cavity taper uncapped', () => {
    // A 1 mm radius, so the slanted fillets clear the thinner underside
    // walls of a 30 degree taper.
    const height = {
      compartmentHeight: 10,
      compartmentDepth: 25,
      frontCornerRadius: 1,
    }
    const atCap = bottomExtentAt(40, 10, configuration.maxBodyTaperAngle)
    expect(
      issueFieldsFor(bodyTapered({ ...height, bottomWidth: atCap + 0.01 })),
    ).toEqual([])
    expect(
      issuesFor(bodyTapered({ ...height, bottomWidth: atCap - 0.5 })),
    ).toEqual([
      { field: 'bottomWidth', messageId: 'validation.holderBodyTaperTooSteep' },
    ])
    expect(
      issueFieldsFor(tapered({ ...height, bottomWidth: atCap - 0.5 })),
    ).toEqual([])
  })

  it('keeps the thinned outer wall of a body taper at the minimum', () => {
    // 30 degrees thins a wall by cos 30, about 0.866.
    // A sharp body, so the thin wall still holds the front corners, and a
    // 0.9 mm floor, so the slope moves the outer faces less than the wall in
    // below it.
    const steep = {
      frontCornerRadius: 0,
      bottomThickness: 0.9,
      compartmentHeight: 10,
      bottomWidth:
        bottomExtentAt(40, 10, configuration.maxBodyTaperAngle) + 0.01,
    }
    expect(
      issueFieldsFor(bodyTapered({ ...steep, wallThickness: 0.6 })),
    ).toEqual([])
    expect(issuesFor(bodyTapered({ ...steep, wallThickness: 0.55 }))).toEqual([
      {
        field: 'wallThickness',
        messageId: 'validation.holderBodyTaperWallTooThin',
      },
    ])
  })

  it('rejects a body taper whose bottom outer outline collapses', () => {
    // A thick floor carries the slope further below the compartments.
    expect(
      issuesFor(bodyTapered({ bottomThickness: 10, bottomWidth: 1 })),
    ).toEqual([
      {
        field: 'bottomWidth',
        messageId: 'validation.holderBodyTaperFootprintCollapsed',
      },
    ])
  })

  it('rejects a body taper whose outer faces cut under the compartment floors', () => {
    // 40 x 10 x 10 to 29 x 1 slopes 0.55 in X and 0.45 in Y, so a 10 mm
    // floor moves the outer faces 5.5 and 4.5 mm in below the floor plane.
    const value = {
      compartmentDepth: 10,
      compartmentHeight: 10,
      bottomThickness: 10,
      frontCornerRadius: 0,
      bottomWidth: 29,
      bottomDepth: 1,
    }
    const undercuts = 'validation.holderBodyTaperUndercutsFloor'
    expect(issuesFor(bodyTapered(value))).toEqual([
      { field: 'bottomWidth', messageId: undercuts },
      { field: 'bottomDepth', messageId: undercuts },
    ])
    expect(issueFieldsFor(tapered(value))).toEqual([])
  })

  it('accepts a body taper that moves the outer faces exactly one wall in below the floor', () => {
    // Slope 0.1 over a 12 mm floor is 1.2 mm, the wall thickness.
    const atLimit = {
      compartmentHeight: 40,
      bottomWidth: 32,
      bottomDepth: 25,
      frontCornerRadius: 0,
    }
    expect(
      issueFieldsFor(bodyTapered({ ...atLimit, bottomThickness: 12 })),
    ).toEqual([])
    expect(
      issueFieldsFor(bodyTapered({ ...atLimit, bottomThickness: 12.1 })),
    ).toEqual(['bottomWidth'])
  })

  it('keeps the front-row compartment corners inside the slanted fillets', () => {
    // A 0.455 X slope over a 1.2 mm floor leaves 0.65 mm of side wall at the
    // underside, so the fillet may be at most about 2.99 mm.
    const value = bodyTapered({
      compartmentWidth: 26,
      compartmentHeight: 20,
      bottomWidth: 7.8,
      bottomDepth: 25,
    })
    const tooLarge = 'validation.holderBodyTaperFrontCornerRadiusTooLarge'
    expect(issueFieldsFor({ ...value, frontCornerRadius: 2.98 })).toEqual([])
    expect(issuesFor({ ...value, frontCornerRadius: 3.05 })).toEqual([
      { field: 'frontCornerRadius', messageId: tooLarge },
    ])
    expect(issuesFor({ ...value, frontCornerRadius: 4.09 })).toEqual([
      { field: 'frontCornerRadius', messageId: tooLarge },
    ])
    // The Phase 1 limit still holds for the same top in cavity mode.
    expect(
      issueFieldsFor(
        tapered({
          compartmentWidth: 26,
          compartmentHeight: 20,
          bottomWidth: 7.8,
          bottomDepth: 25,
          frontCornerRadius: 4.09,
        }),
      ),
    ).toEqual([])
    // A 0.5 slope on both axes leaves 0.6 mm walls on both sides of the
    // corner at the underside, so the limit drops to about 1.83 mm.
    const twoAxis = bodyTapered({
      compartmentWidth: 26,
      compartmentDepth: 26,
      compartmentHeight: 12,
      bottomWidth: 14,
      bottomDepth: 14,
    })
    expect(issueFieldsFor({ ...twoAxis, frontCornerRadius: 1.8 })).toEqual([])
    expect(issuesFor({ ...twoAxis, frontCornerRadius: 1.86 })).toEqual([
      { field: 'frontCornerRadius', messageId: tooLarge },
    ])
    // A thick floor at the undercut limit leaves no side wall under the
    // outer floor corners, so a large radius would cut into the floor.
    expect(
      issuesFor(
        bodyTapered({
          columnCount: 2,
          compartmentWidth: 12,
          compartmentDepth: 10,
          compartmentHeight: 10,
          wallThickness: 2,
          bottomThickness: 4,
          frontCornerRadius: 6.5,
          bottomWidth: 2,
          bottomDepth: 1,
        }),
      ),
    ).toEqual([{ field: 'frontCornerRadius', messageId: tooLarge }])
  })

  it('widens the front fillet reach by the slant of its edge', () => {
    // A 4.09 mm radius on a 0.47 slope reaches 4.52 mm across the underside,
    // more than the 8.47 mm wide outline leaves either side.
    const value = bodyTapered({
      compartmentWidth: 26,
      compartmentHeight: 20,
      frontCornerRadius: 4.09,
      bottomWidth: 7.2,
      bottomDepth: 25,
    })
    expect(issuesFor(value)).toEqual([
      {
        field: 'frontCornerRadius',
        messageId: 'validation.holderBodyTaperFrontCornerRadiusTooLarge',
      },
    ])
    expect(
      issueFieldsFor({ ...value, bottomWidth: 7.8, frontCornerRadius: 2.98 }),
    ).toEqual([])
  })

  it('rejects, without clamping, a corner radius the bottom outline cannot hold', () => {
    // The narrowest bottom outline here is about 2.2 mm wide; a 0.9 mm
    // radius on the 0.49 slope reaches 1.0 mm across it.
    const narrow = { bottomWidth: 1 }
    expect(issuesFor(bodyTapered(narrow))).toEqual([
      {
        field: 'frontCornerRadius',
        messageId: 'validation.holderBodyTaperFrontCornerRadiusTooLarge',
      },
    ])
    expect(
      issueFieldsFor(bodyTapered({ ...narrow, frontCornerRadius: 0.9 })),
    ).toEqual([])
    expect(issueFieldsFor(tapered(narrow))).toEqual([])
  })

  it('reports the taper angles in degrees', () => {
    const taper = openGridOpenConnectHolderBottomTaperFor(
      tapered({ compartmentHeight: 10, bottomWidth: 20, bottomDepth: 5 }),
    )!
    const angles = openGridOpenConnectHolderTaperAnglesFor(taper)
    expect(angles.x).toBeCloseTo(45, 9)
    expect(angles.y).toBeCloseTo(45, 9)
  })

  it('narrows the widest front opening with the body taper', () => {
    const opened = { frontOpeningEnabled: true }
    const untapered = holder(opened)
    const cavity = tapered(opened)
    const body = bodyTapered(opened)
    const widest = (value: OpenGridOpenConnectHolderParameters) =>
      openGridOpenConnectHolderMaximumFrontOpeningWidthFor(
        openGridOpenConnectHolderLayoutFor(value),
        value,
      )
    expect(widest(cavity)).toBeCloseTo(widest(untapered), 9)
    // The front face loses the inset at 11.2 mm on each side and the
    // slanted fillet reaches r / cos(angle).
    const slope = 4 / 40
    const expected =
      42.4 -
      2 * slope * (41.2 - 11.2) -
      2 * (2.5 * Math.hypot(1, slope) + configuration.frontCornerStraightLength)
    expect(widest(body)).toBeCloseTo(expected, 9)
    expect(widest(body)).toBeLessThan(widest(untapered))
  })

  it('cuts a quarter of the front row depth at the opening bottom', () => {
    const value = tapered({ frontOpeningEnabled: true })
    const layout = openGridOpenConnectHolderLayoutFor(value)
    const region = openGridOpenConnectHolderFrontOpeningFor(value)!
    const insetAtBottom = (2.5 / 40) * (41.2 - 11.2)
    const compartmentFront = -layout.bodyDepth + 1.2 + insetAtBottom
    expect(region.max[1]).toBeCloseTo(
      compartmentFront + (25 - 2 * insetAtBottom) / 4,
      9,
    )
  })

  it('names the taper in the export only when it is enabled', () => {
    const untaperedName =
      'opengrid-openconnect-holder-x1-y1-rectangle-w40-d25-h40-b1.2-t1.2-fr2.5-minimum-a0-ohcenter-ovtop'
    expect(openGridOpenConnectHolderFileName(holder({ bottomWidth: 12 }))).toBe(
      `${untaperedName}.step`,
    )
    expect(openGridOpenConnectHolderFileName(tapered())).toBe(
      `${untaperedName}-taper-cavity-w32-d20.step`,
    )
    expect(
      openGridOpenConnectHolderFileName(
        bodyTapered({ compartmentShape: 'circle' }),
      ),
    ).toMatch(/-taper-body-d24\.step$/)
  })

  it('keeps the derived layout of an untapered holder', () => {
    expect(openGridOpenConnectHolderLayoutFor(bodyTapered())).toEqual(
      openGridOpenConnectHolderLayoutFor(holder()),
    )
  })
})
