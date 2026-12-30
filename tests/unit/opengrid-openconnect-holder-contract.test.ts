import { describe, expect, it } from 'vitest'
import {
  boundsForOpenGridOpenConnectHolder,
  installedBoundsForOpenGridOpenConnectHolder,
  openGridOpenConnectHolderFileName,
  openGridOpenConnectHolderLayoutFor,
  openGridOpenConnectHolderOuterWidthFor,
  openGridOpenConnectHolderSlotOriginsFor,
  openGridOpenConnectHolderSlotSkinFor,
  openGridOpenConnectHolderStlFileName,
  openGridOpenConnectHolderTiltAxisFor,
  OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION,
  OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS,
  validateOpenGridOpenConnectHolderParameters,
  type OpenGridOpenConnectHolderParameters,
} from '../../src/cad-contract/units/opengrid-openconnect-holder'
import {
  OPENGRID_OPENCONNECT_ORGANIZER_DEFAULT_PARAMETERS,
  validateOpenGridOpenConnectOrganizerParameters,
} from '../../src/cad-contract/units/opengrid-openconnect-organizer'

function holder(
  overrides: Partial<OpenGridOpenConnectHolderParameters> = {},
): OpenGridOpenConnectHolderParameters {
  return { ...OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS, ...overrides }
}

function issueFieldsFor(value: unknown): string[] {
  const validation = validateOpenGridOpenConnectHolderParameters(value)
  return validation.valid ? [] : validation.issues.map(({ field }) => field)
}

describe('OpenGrid OpenConnect holder contract', () => {
  it('accepts the exact default snapshot', () => {
    expect(OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS).toEqual({
      compartmentShape: 'rectangle',
      columnCount: 1,
      rowCount: 1,
      compartmentWidth: 40,
      compartmentDepth: 25,
      compartmentDiameter: 30,
      compartmentHeight: 40,
      wallThickness: 1.2,
      bottomThickness: 1.2,
      frontCornerRadius: 2.5,
      widthMode: 'minimum',
      tiltAngle: 0,
      frontOpeningEnabled: false,
      frontOpeningWidth: 20,
      frontOpeningBottomMargin: 10,
      bottomTaperEnabled: false,
      bottomTaperMode: 'cavity',
      bottomWidth: 32,
      bottomDepth: 20,
      bottomDiameter: 24,
      openConnectHorizontalAlignment: 'center',
      openConnectVerticalAlignment: 'top',
    })
    expect(validateOpenGridOpenConnectHolderParameters(holder())).toEqual({
      valid: true,
      value: holder(),
    })
  })

  it.each(['holeShape', 'topRimEnabled'])(
    'rejects the unknown key %s on the parameter object',
    (key) => {
      expect(issueFieldsFor({ ...holder(), [key]: 'x' })).toEqual([
        'parameters',
      ])
    },
  )

  it.each([
    'compartmentShape',
    'tiltAngle',
    'widthMode',
    'openConnectHorizontalAlignment',
  ] as const)('names the missing key %s', (key) => {
    const value: Record<string, unknown> = { ...holder() }
    delete value[key]
    expect(issueFieldsFor(value)).toEqual([key])
  })

  it('rejects a non-object snapshot', () => {
    expect(issueFieldsFor(null)).toEqual(['parameters'])
    expect(issueFieldsFor([holder()])).toEqual(['parameters'])
  })

  it.each(['triangle', 'square', 'pentagon', 'hexagon', null, '', 'oval'])(
    'rejects the out-of-scope shape %j for compartmentShape',
    (compartmentShape) => {
      expect(issueFieldsFor({ ...holder(), compartmentShape })).toEqual([
        'compartmentShape',
      ])
    },
  )

  it.each([
    ['widthMode', 'rounded'],
    ['openConnectHorizontalAlignment', 'middle'],
    ['openConnectVerticalAlignment', 'left'],
  ])('rejects an unsupported %s value', (field, value) => {
    expect(issueFieldsFor({ ...holder(), [field]: value })).toEqual([field])
  })

  it.each([
    ['columnCount', 0],
    ['columnCount', OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION.maxCount + 1],
    ['rowCount', OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION.maxCount + 1],
    ['rowCount', 1.5],
    ['compartmentWidth', 0.5],
    ['compartmentDepth', 300.5],
    ['compartmentDiameter', Number.NaN],
    ['compartmentHeight', 500.5],
    ['wallThickness', 0.4],
    ['wallThickness', 100.1],
    ['bottomThickness', -0.1],
    ['bottomThickness', 100.1],
    ['frontCornerRadius', -0.1],
    ['frontCornerRadius', 25.1],
    ['tiltAngle', 12.5],
    ['tiltAngle', 46],
    ['tiltAngle', -1],
  ] as const)('rejects %s = %s for its own field', (field, value) => {
    expect(issueFieldsFor({ ...holder(), [field]: value })).toEqual([field])
  })

  it.each([
    ['columnCount', { columnCount: 10, compartmentWidth: 10 }],
    ['rowCount', { rowCount: 10, compartmentDepth: 10 }],
    ['compartmentWidth', { compartmentWidth: 1 }],
    ['compartmentHeight', { compartmentHeight: 500, bottomThickness: 0 }],
    ['wallThickness', { wallThickness: 0.5, frontCornerRadius: 0 }],
    ['bottomThickness', { bottomThickness: 0 }],
    ['frontCornerRadius', { frontCornerRadius: 0 }],
    ['tiltAngle', { tiltAngle: 45 }],
  ] as const)('accepts the %s boundary', (_field, overrides) => {
    expect(
      validateOpenGridOpenConnectHolderParameters(holder(overrides)).valid,
    ).toBe(true)
  })

  it('rejects a front radius above wall * (2 + sqrt 2) for the radius field', () => {
    // 1.2 mm walls allow at most 1.2 * 3.414 = 4.097 mm.
    expect(issueFieldsFor(holder({ frontCornerRadius: 4.09 }))).toEqual([])
    expect(issueFieldsFor(holder({ frontCornerRadius: 4.2 }))).toEqual([
      'frontCornerRadius',
    ])
  })

  it('rejects a front radius that leaves no straight body depth', () => {
    // Body depth 1 + 2 x 5 = 11 mm keeps at most 10.95 mm.
    const value = holder({
      wallThickness: 5,
      compartmentDepth: 1,
      compartmentWidth: 30,
    })
    expect(issueFieldsFor({ ...value, frontCornerRadius: 10.95 })).toEqual([])
    expect(issueFieldsFor({ ...value, frontCornerRadius: 11 })).toEqual([
      'frontCornerRadius',
    ])
  })

  it('rejects front radii that would overlap across a narrow body', () => {
    // 28 mm minimum width keeps at most 13.95 mm per front corner.
    const value = holder({
      wallThickness: 5,
      compartmentWidth: 1,
      compartmentDepth: 50,
    })
    expect(issueFieldsFor({ ...value, frontCornerRadius: 13.9 })).toEqual([])
    expect(issueFieldsFor({ ...value, frontCornerRadius: 17 })).toEqual([
      'frontCornerRadius',
    ])
  })

  it.each([
    ['columnCount', { columnCount: 10, compartmentWidth: 50 }],
    ['rowCount', { rowCount: 10, compartmentDepth: 50 }],
    ['compartmentHeight', { compartmentHeight: 500, bottomThickness: 10 }],
  ] as const)('reports a layout over 500 mm on %s', (field, overrides) => {
    expect(issueFieldsFor(holder(overrides))).toContain(field)
  })

  it('derives at least 0.5 mm of slot-to-compartment skin for every valid wall and tilt', () => {
    for (const tiltAngle of [0, 15, 30, 45]) {
      for (const bottomThickness of [0, 1.2]) {
        expect(
          openGridOpenConnectHolderSlotSkinFor({
            wallThickness: 0.5,
            bottomThickness,
            tiltAngle,
          }),
        ).toBeGreaterThanOrEqual(
          OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION.minimumInterfaceSeparation,
        )
      }
    }
  })

  it('derives the matrix span, pitch and body depth', () => {
    const layout = openGridOpenConnectHolderLayoutFor(
      holder({ columnCount: 3, rowCount: 2 }),
    )
    expect(layout.compartmentPitch).toEqual([41.2, 26.2])
    expect(layout.spanX).toBeCloseTo(3 * 40 + 2 * 1.2, 9)
    expect(layout.spanY).toBeCloseTo(2 * 25 + 1.2, 9)
    expect(layout.bodyDepth).toBeCloseTo(2 * 25 + 1.2 + 2 * 1.2, 9)
    expect(layout.bodyThickness).toBeCloseTo(41.2, 9)
    expect(layout.compartmentCenters).toHaveLength(6)
  })

  it('uses the diameter envelope only for circles', () => {
    expect(
      openGridOpenConnectHolderLayoutFor(holder({ compartmentShape: 'circle' }))
        .compartmentEnvelope,
    ).toEqual({ x: 30, y: 30 })
    expect(
      openGridOpenConnectHolderLayoutFor(
        holder({ compartmentShape: 'ellipse' }),
      ).compartmentEnvelope,
    ).toEqual({ x: 40, y: 25 })
  })

  it.each([
    [42.4, 'minimum', 42.4],
    [20, 'minimum', 28],
    [42.4, 'tile-multiple', 56],
    [56, 'tile-multiple', 56],
    [56.00000000000001, 'tile-multiple', 56],
    [10, 'tile-multiple', 28],
  ] as const)(
    'sizes a %s mm requirement in %s mode to %s mm',
    (required, mode, outer) => {
      expect(openGridOpenConnectHolderOuterWidthFor(required, mode)).toBe(outer)
    },
  )

  it('centres the group and splits the tile-multiple spare width per X edge', () => {
    const layout = openGridOpenConnectHolderLayoutFor(
      holder({ widthMode: 'tile-multiple' }),
    )
    expect(layout.outerWidth).toBe(56)
    expect(layout.edgeWallX).toBeCloseTo(1.2 + 6.8, 9)
    expect(layout.compartmentCenters).toEqual([[0, -13.7]])
  })

  it('changes only the width and receptacle columns between width modes', () => {
    const minimum = openGridOpenConnectHolderLayoutFor(holder())
    const tiled = openGridOpenConnectHolderLayoutFor(
      holder({ widthMode: 'tile-multiple' }),
    )
    expect(tiled.bodyDepth).toBe(minimum.bodyDepth)
    expect(tiled.bodyThickness).toBe(minimum.bodyThickness)
    expect(tiled.connectorRows).toBe(minimum.connectorRows)
    expect([minimum.connectorColumns, tiled.connectorColumns]).toEqual([1, 2])
  })

  it('derives one locked receptacle for the default holder', () => {
    const layout = openGridOpenConnectHolderLayoutFor(holder())
    expect(layout).toMatchObject({
      rearInterfaceWidth: 42.4,
      connectorColumns: 1,
      connectorRows: 1,
    })
    expect(layout.rearInterfaceHeight).toBeCloseTo(41.2, 9)
    expect(openGridOpenConnectHolderSlotOriginsFor(holder())).toHaveLength(1)
  })

  it('fills an 84 mm tile-multiple plate with three receptacle columns', () => {
    const value = holder({ widthMode: 'tile-multiple', compartmentWidth: 70 })
    expect(openGridOpenConnectHolderLayoutFor(value)).toMatchObject({
      outerWidth: 84,
      connectorColumns: 3,
    })
    const xs = openGridOpenConnectHolderSlotOriginsFor(value).map(([x]) => x)
    const pitch = OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION.gridPitch
    expect(xs).toEqual([-pitch, 0, pitch])
  })

  it('moves only the receptacle group with alignment and keeps the 28 mm pitch', () => {
    const value = holder({ compartmentWidth: 60 })
    const left = openGridOpenConnectHolderSlotOriginsFor({
      ...value,
      openConnectHorizontalAlignment: 'left',
    })
    const right = openGridOpenConnectHolderSlotOriginsFor({
      ...value,
      openConnectHorizontalAlignment: 'right',
    })
    // 62.4 mm plate, two cells, 6.4 mm spare width.
    expect(left.map(([x]) => x)).toEqual([-17.2, 10.8])
    expect(right.map(([x]) => x)).toEqual([-10.8, 17.2])
  })

  it('gives identical receptacle origins on an axis with no spare span', () => {
    const value = holder({ widthMode: 'tile-multiple' })
    const origins = (['left', 'center', 'right'] as const).map((alignment) =>
      openGridOpenConnectHolderSlotOriginsFor({
        ...value,
        openConnectHorizontalAlignment: alignment,
      }),
    )
    expect(origins[0]).toEqual(origins[1])
    expect(origins[1]).toEqual(origins[2])
  })

  it('points the installed compartment axis toward the user by the tilt', () => {
    const [x, y, z] = openGridOpenConnectHolderTiltAxisFor(30)
    expect(x).toBe(0)
    expect(y).toBeCloseTo(-0.5, 12)
    expect(z).toBeCloseTo(Math.sqrt(3) / 2, 12)
    expect(openGridOpenConnectHolderTiltAxisFor(0)).toEqual([0, -0, 1])
  })

  it('reports print bounds with the underside on Z=0 and installed bounds against the wall', () => {
    const value = holder({ tiltAngle: 30 })
    expect(boundsForOpenGridOpenConnectHolder(value).min[2]).toBe(0)
    const installed = installedBoundsForOpenGridOpenConnectHolder(value)
    expect(installed.max[1]).toBeCloseTo(
      OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION.rearThickness,
      9,
    )
  })

  it('names the default STEP and STL exports', () => {
    expect(openGridOpenConnectHolderFileName(holder())).toBe(
      'opengrid-openconnect-holder-x1-y1-rectangle-w40-d25-h40-b1.2-t1.2-fr2.5-minimum-a0-ohcenter-ovtop.step',
    )
    expect(openGridOpenConnectHolderStlFileName(holder())).toBe(
      'opengrid-openconnect-holder-x1-y1-rectangle-w40-d25-h40-b1.2-t1.2-fr2.5-minimum-a0-ohcenter-ovtop.stl',
    )
  })

  it('names each shape distinctly', () => {
    expect(
      openGridOpenConnectHolderFileName(
        holder({ compartmentShape: 'ellipse' }),
      ),
    ).toContain('-ellipse-w40-d25-')
    expect(
      openGridOpenConnectHolderFileName(
        holder({ compartmentShape: 'circle', compartmentDiameter: 32 }),
      ),
    ).toContain('-circle-d32-')
  })

  it('ignores the diameter of an unselected shape in the filename and layout', () => {
    const first = holder({ compartmentDiameter: 30 })
    const second = holder({ compartmentDiameter: 80 })
    expect(openGridOpenConnectHolderFileName(first)).toBe(
      openGridOpenConnectHolderFileName(second),
    )
    expect(openGridOpenConnectHolderLayoutFor(first)).toEqual(
      openGridOpenConnectHolderLayoutFor(second),
    )
    expect(openGridOpenConnectHolderFileName(first)).not.toMatch(/-d30-/)
  })

  it('rejects an invalid snapshot when naming an export', () => {
    expect(() =>
      openGridOpenConnectHolderFileName(holder({ tiltAngle: 50 })),
    ).toThrow('MODEL_PARAMETERS_MISMATCH:opengrid-openconnect-holder')
  })

  it('does not read an organizer snapshot as a holder snapshot', () => {
    expect(
      issueFieldsFor(OPENGRID_OPENCONNECT_ORGANIZER_DEFAULT_PARAMETERS),
    ).toContain('compartmentShape')
    expect(validateOpenGridOpenConnectOrganizerParameters(holder()).valid).toBe(
      false,
    )
  })
})
