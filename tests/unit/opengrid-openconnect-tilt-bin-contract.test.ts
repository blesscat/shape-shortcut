import { describe, expect, it } from 'vitest'
import {
  boundsForModel,
  boundsForOpenGridOpenConnectTiltBin,
  modelFileName,
  modelStlFileName,
  OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION,
  OPENGRID_OPENCONNECT_TILT_BIN_DEFAULT_PARAMETERS,
  openGridOpenConnectTiltBinBedAreaFor,
  openGridOpenConnectTiltBinDerivedIssues,
  openGridOpenConnectTiltBinFileName,
  openGridOpenConnectTiltBinInstalledBinPointFor,
  openGridOpenConnectTiltBinInstalledBoundsFor,
  openGridOpenConnectTiltBinLayoutFor,
  openGridOpenConnectTiltBinMaximumCornerRise,
  openGridOpenConnectTiltBinPoseFor,
  openGridOpenConnectTiltBinPrintToInstalledFor,
  openGridOpenConnectTiltBinSlotOriginsFor,
  openGridOpenConnectTiltBinSlotRotationDegreesFor,
  openGridOpenConnectTiltBinStlFileName,
  validateModelParameters,
  validateOpenGridOpenConnectTiltBinParameters,
  type OpenGridOpenConnectTiltBinParameters,
} from '../../src/cad-contract/units'

function parameters(
  overrides: Partial<OpenGridOpenConnectTiltBinParameters> = {},
): OpenGridOpenConnectTiltBinParameters {
  return { ...OPENGRID_OPENCONNECT_TILT_BIN_DEFAULT_PARAMETERS, ...overrides }
}

function steps(min: number, max: number, step: number): number[] {
  const values: number[] = []
  for (let index = 0; min + index * step <= max + 1e-9; index += 1) {
    values.push(Math.round((min + index * step) * 1000) / 1000)
  }
  return values
}

function rejectedFields(value: unknown): string[] {
  const validation = validateOpenGridOpenConnectTiltBinParameters(value)
  if (validation.valid) return []
  return validation.issues.map((issue) => issue.field)
}

describe('OpenGrid OpenConnect tilt bin parameters', () => {
  it('applies the specified defaults to an empty request', () => {
    expect(validateOpenGridOpenConnectTiltBinParameters({})).toEqual({
      valid: true,
      value: {
        part: 'assembly',
        assemblyPose: 'closed',
        cols: 2,
        rows: 2,
        depth: 60,
        wallThickness: 2.4,
        clearance: 0.3,
        tiltAngle: 40,
        topSurface: 'opengrid-lite',
        openConnectDirection: 'down',
      },
    })
  })

  it('validates through the shared model registry', () => {
    expect(
      validateModelParameters('opengrid-openconnect-tilt-bin', parameters()),
    ).toEqual({
      valid: true,
      value: {
        modelId: 'opengrid-openconnect-tilt-bin',
        parameters: parameters(),
      },
    })
  })

  it('rejects an unsupported top surface on the topSurface field', () => {
    expect(
      rejectedFields(parameters({ topSurface: 'opengrid-full' as never })),
    ).toEqual(['topSurface'])
  })

  it.each([
    ['cols', 5],
    ['rows', 1],
    ['depth', 35],
    ['clearance', 0.7],
    ['tiltAngle', 50],
    ['wallThickness', 1.9],
    ['depth', 62],
    ['tiltAngle', 40.5],
    ['cols', Number.NaN],
    ['clearance', Number.POSITIVE_INFINITY],
  ] as const)('rejects %s = %s on that field', (field, value) => {
    expect(rejectedFields(parameters({ [field]: value }))).toEqual([field])
  })

  it('rejects unknown keys and unknown enum values', () => {
    expect(rejectedFields({ ...parameters(), notch: true })).toContain(
      'parameters',
    )
    expect(rejectedFields(parameters({ part: 'lid' as never }))).toEqual([
      'part',
    ])
    expect(
      rejectedFields(parameters({ assemblyPose: 'open' as never })),
    ).toEqual(['assemblyPose'])
    expect(
      rejectedFields(parameters({ openConnectDirection: 'north' as never })),
    ).toEqual(['openConnectDirection'])
  })

  it('accepts every combination of the declared ranges with the specified margins', () => {
    const range = OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION
    let minimumCeilingMargin = Number.POSITIVE_INFINITY
    let minimumGableSeparation = Number.POSITIVE_INFINITY
    const rejected: string[] = []
    for (const clearance of steps(
      range.clearance.min,
      range.clearance.max,
      range.clearance.step,
    )) {
      for (const wallThickness of [2.0, 2.4, 3.0]) {
        for (const tiltAngle of steps(
          range.tiltAngle.min,
          range.tiltAngle.max,
          range.tiltAngle.step,
        )) {
          for (const topSurface of ['flat', 'opengrid-lite'] as const) {
            for (const rows of [2, 3]) {
              for (const depth of [40, 100]) {
                const value = parameters({
                  clearance,
                  wallThickness,
                  tiltAngle,
                  topSurface,
                  rows,
                  depth,
                })
                const validation =
                  validateOpenGridOpenConnectTiltBinParameters(value)
                if (!validation.valid) {
                  rejected.push(JSON.stringify(value))
                  continue
                }
                const layout = openGridOpenConnectTiltBinLayoutFor(value)
                minimumCeilingMargin = Math.min(
                  minimumCeilingMargin,
                  layout.ceiling.margin,
                )
                minimumGableSeparation = Math.min(
                  minimumGableSeparation,
                  layout.gableTrackSeparation,
                )
              }
            }
          }
        }
      }
    }

    expect(rejected).toEqual([])
    expect(minimumCeilingMargin).toBeGreaterThanOrEqual(0.1)
    expect(minimumCeilingMargin).toBeCloseTo(0.3, 9)
    expect(minimumGableSeparation).toBeGreaterThanOrEqual(2.0)
    expect(minimumGableSeparation).toBeCloseTo(2.08, 2)
  })

  it('attributes a ceiling margin below 0.10 mm to the clearance field', () => {
    // Without the rear relief ramp the rear-top corner of a 14 mm pivot
    // offset rises about 2.2 mm, far more than the 2c gap.
    const tightCeiling = {
      ...OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION,
      bin: {
        ...OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION.bin,
        rearRelief: { drop: 0, length: 14 },
      },
    }
    const issues = openGridOpenConnectTiltBinDerivedIssues(
      parameters({ clearance: 0.15 }),
      tightCeiling,
    )

    expect(issues).toContainEqual({
      field: 'clearance',
      messageId: 'validation.invalid',
    })
  })
})

describe('OpenGrid OpenConnect tilt bin derived layout', () => {
  it('derives the default housing and bin dimensions', () => {
    const layout = openGridOpenConnectTiltBinLayoutFor(parameters())

    expect(layout).toMatchObject({
      W: 56,
      H: 56,
      D: 60,
      t: 2.4,
      c: 0.3,
      g: 0.3,
    })
    expect(layout.housingDepth).toBeCloseTo(62.7, 9)
    expect(layout.Wi).toBeCloseTo(51.2, 9)
    expect(layout.Wb).toBeCloseTo(50.6, 9)
    expect(layout.binBottomGap).toBeCloseTo(0.6, 9)
    expect(layout.slideTravel).toBe(42)
    expect(layout.pinAxisHeight).toBeCloseTo(7.5, 9)
  })

  it.each([
    ['flat', 51.2, 50.0],
    ['opengrid-lite', 49.6, 48.4],
  ] as const)('uses Hi and Hb for the %s top', (topSurface, Hi, Hb) => {
    const layout = openGridOpenConnectTiltBinLayoutFor(
      parameters({ topSurface }),
    )

    expect(layout.Hi).toBeCloseTo(Hi, 9)
    expect(layout.Hb).toBeCloseTo(Hb, 9)
  })

  it.each([
    [40, 1, 14.7],
    [60, 2, 6.7],
    [80, 2, 26.7],
    [100, 3, 18.7],
  ])('lays out Lite cells at depth %s', (depth, cellRows, frontStrip) => {
    const layout = openGridOpenConnectTiltBinLayoutFor(parameters({ depth }))

    expect(layout.lite.cellRows).toBe(cellRows)
    expect(layout.lite.cellCount).toBe(2 * cellRows)
    expect(layout.lite.frontStrip).toBeCloseTo(frontStrip, 9)
  })

  it('places one rail for two rows and two rails for three rows', () => {
    const two = openGridOpenConnectTiltBinLayoutFor(parameters({ rows: 2 }))
    const three = openGridOpenConnectTiltBinLayoutFor(parameters({ rows: 3 }))

    expect(two.rail.centersZ).toEqual([28])
    expect(three.rail.centersZ).toEqual([28, 56])
    expect(two.rail.tipWidth).toBeCloseTo(10.77, 2)
  })

  it('runs the rail from the stop face to the flush entry edge', () => {
    const down = openGridOpenConnectTiltBinLayoutFor(parameters())
    const left = openGridOpenConnectTiltBinLayoutFor(
      parameters({ openConnectDirection: 'left' }),
    )

    expect(down.rail.stopX).toBeCloseTo(-25.6, 9)
    expect(down.rail.entryX).toBe(28)
    expect(left.rail.stopX).toBeCloseTo(25.6, 9)
    expect(left.rail.entryX).toBe(-28)
  })

  it('derives the groove, relief, and rail tip numbers', () => {
    const { groove } = openGridOpenConnectTiltBinLayoutFor(parameters())

    expect(groove.opening).toBeCloseTo(7.65, 2)
    expect(groove.interiorWidth).toBeCloseTo(13.37, 2)
    expect(groove.reliefRise).toBeCloseTo(7.97, 2)
    expect(groove.railTipDepthBelowInterior).toBeCloseTo(0.7, 9)
  })

  it('places detents toward the entry side with a containing dimple', () => {
    const value = parameters()
    const layout = openGridOpenConnectTiltBinLayoutFor(value)
    const { snapDetent } = OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION
    const bumpSlope = Math.tan(
      (snapDetent.bumpHalfAngleDegrees * Math.PI) / 180,
    )
    const dimpleSlope = Math.tan(
      (snapDetent.dimpleHalfAngleDegrees * Math.PI) / 180,
    )

    // Default entry side is +x (right); the bump interferes by c + 0.15.
    expect(layout.detent.x).toBeCloseTo(layout.W / 2 - snapDetent.entryInset, 9)
    expect(layout.detent.x).toBeGreaterThan(0)
    expect(layout.detent.centersZ).toEqual([
      snapDetent.edgeRowInset,
      layout.H - snapDetent.edgeRowInset,
    ])
    expect(layout.detent.bumpHeight).toBeCloseTo(
      value.clearance + snapDetent.interference,
      9,
    )
    // The mouth clears the bump at the seated face by the interference.
    expect(layout.detent.dimpleMouthRadius).toBeCloseTo(
      snapDetent.baseRadius - layout.g * bumpSlope + snapDetent.interference,
      9,
    )
    // Seated, bump height h lies h − g into the dimple.
    for (
      let height = layout.g;
      height <= layout.detent.bumpHeight;
      height += 0.01
    ) {
      const depth = height - layout.g
      const bumpRadius = snapDetent.baseRadius - height * bumpSlope
      const dimpleRadius = layout.detent.dimpleMouthRadius - depth * dimpleSlope
      expect(dimpleRadius - bumpRadius).toBeGreaterThanOrEqual(
        snapDetent.interference - 1e-9,
      )
    }
  })

  it('keeps the ceiling rise identical across depths', () => {
    for (const [topSurface, rise] of [
      ['opengrid-lite', 0],
      ['flat', 0],
    ] as const) {
      const rises = [40, 60, 80, 100].map(
        (depth) =>
          openGridOpenConnectTiltBinLayoutFor(parameters({ depth, topSurface }))
            .ceiling.maximumRise,
      )
      expect(new Set(rises.map((value) => value.toFixed(9))).size).toBe(1)
      expect(rises[0]).toBeCloseTo(rise, 9)
    }
  })

  it('lets the rear relief ramp hold the tilting top edge below its closed height', () => {
    const { pins, bin } = OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION
    for (const heightAbovePivot of [40.45, 42.1, 71.9]) {
      expect(
        openGridOpenConnectTiltBinMaximumCornerRise(
          pins.pivotOffset,
          heightAbovePivot,
          45,
          bin.rearRelief,
        ),
      ).toBeCloseTo(0, 6)
    }
    expect(
      openGridOpenConnectTiltBinMaximumCornerRise(pins.pivotOffset, 43.9, 40),
    ).toBeCloseTo(Math.hypot(14, 43.9) - 43.9, 9)
  })

  it('places the pivot pin in front of the stop pin and the track stations along it', () => {
    const layout = openGridOpenConnectTiltBinLayoutFor(parameters())

    expect(layout.pin.offsets).toEqual([4, 14])
    expect(layout.pivotOffset).toBe(14)
    expect(layout.stations.rearCap).toBeCloseTo(4.3, 9)
    expect(layout.stations.closedDetentStart).toBeCloseTo(6.0, 9)
    expect(layout.stations.pocket).toBeCloseTo(56.3, 9)
    expect(layout.stations.toothStart).toBeCloseTo(58.0, 9)
    expect(layout.stations.toothEnd).toBeLessThan(layout.Dh)
    expect(layout.stations.floorReliefStart).toBeCloseTo(54.3, 9)
    expect(layout.stations.arcEnd.u).toBeCloseTo(
      56.3 - 10 * Math.cos((40 * Math.PI) / 180),
      9,
    )
    expect(layout.stations.arcEnd.z).toBeCloseTo(
      7.5 + 10 * Math.sin((40 * Math.PI) / 180),
      9,
    )
    // When the pivot reaches the pocket the stop pin is a full spacing short of the tooth.
    const stopAtFullSlide = layout.stations.rearCap + layout.slideTravel
    expect(layout.stations.toothStart - stopAtFullSlide).toBeCloseTo(11.7, 9)
  })

  it('reports the disclosed swing keep-out', () => {
    const lite = [40, 60, 80, 100].map(
      (depth) =>
        openGridOpenConnectTiltBinLayoutFor(parameters({ depth })).keepOut,
    )

    expect(lite.map((value) => value.drop.toFixed(1))).toEqual([
      '12.7',
      '25.5',
      '38.4',
      '51.2',
    ])
    expect(lite.map((value) => value.reach.toFixed(1))).toEqual([
      '44.1',
      '59.5',
      '74.8',
      '90.1',
    ])
    expect(
      openGridOpenConnectTiltBinLayoutFor(
        parameters({ topSurface: 'flat' }),
      ).keepOut.reach.toFixed(1),
    ).toBe('60.5')
  })

  it.each([
    ['down', 0],
    ['left', 90],
    ['up', 180],
    ['right', 270],
  ] as const)('rotates %s slots by %s degrees', (direction, degrees) => {
    expect(openGridOpenConnectTiltBinSlotRotationDegreesFor(direction)).toBe(
      degrees,
    )
  })

  it('keeps the slot origins on the cell centres for every direction', () => {
    const down = openGridOpenConnectTiltBinSlotOriginsFor(parameters())

    for (const openConnectDirection of ['left', 'up', 'right'] as const) {
      expect(
        openGridOpenConnectTiltBinSlotOriginsFor(
          parameters({ openConnectDirection }),
        ),
      ).toEqual(down)
    }
    expect(down).toHaveLength(4)
  })
})

describe('OpenGrid OpenConnect tilt bin poses and bounds', () => {
  it('defines closed, slid, and tilted poses', () => {
    const value = parameters()

    expect(openGridOpenConnectTiltBinPoseFor(value, 'closed')).toEqual({
      slide: 0,
      tiltDegrees: 0,
    })
    expect(openGridOpenConnectTiltBinPoseFor(value, 'slid')).toEqual({
      slide: 42,
      tiltDegrees: 0,
    })
    expect(openGridOpenConnectTiltBinPoseFor(value, 'tilted')).toEqual({
      slide: 42,
      tiltDegrees: 40,
    })
  })

  it('bounds the default closed assembly', () => {
    const bounds = boundsForModel({
      modelId: 'opengrid-openconnect-tilt-bin',
      parameters: parameters(),
    })

    expect(bounds.min[0]).toBeCloseTo(-28, 9)
    expect(bounds.min[1]).toBeCloseTo(-63.0, 9)
    expect(bounds.min[2]).toBeCloseTo(0, 9)
    expect(bounds.max).toEqual([28, 3.2, 56])
  })

  it('makes the closed bin front flush with the housing front and clears the floor', () => {
    const layout = openGridOpenConnectTiltBinLayoutFor(parameters())
    const housingFront = -layout.g - layout.housingDepth

    for (const pose of ['closed', 'slid'] as const) {
      const placement = openGridOpenConnectTiltBinPoseFor(parameters(), pose)
      const bottom = openGridOpenConnectTiltBinInstalledBinPointFor(
        layout,
        placement,
        [0, -layout.D, 0],
      )
      expect(bottom[2] - layout.t).toBeGreaterThanOrEqual(2 * layout.c - 1e-9)
    }
    const front = openGridOpenConnectTiltBinInstalledBinPointFor(
      layout,
      { slide: 0, tiltDegrees: 0 },
      [0, -layout.D, 0],
    )
    expect(Math.abs(front[1] - housingFront)).toBeLessThanOrEqual(0.01)
  })

  it.each([
    ['down', 56],
    ['up', 56],
    ['left', 56],
    ['right', 56],
  ] as const)(
    'stands the %s backplate on Z = 0',
    (openConnectDirection, extent) => {
      const bounds = boundsForOpenGridOpenConnectTiltBin(
        parameters({ part: 'backplate', openConnectDirection }),
      )

      expect(bounds.min[2]).toBeCloseTo(0, 9)
      expect(bounds.max[2] - bounds.min[2]).toBeCloseTo(extent, 9)
    },
  )

  it('uses the plate width or height as the backplate print height', () => {
    const wide = { cols: 4, rows: 2 }
    const height = (openConnectDirection: 'down' | 'left') => {
      const bounds = boundsForOpenGridOpenConnectTiltBin(
        parameters({ part: 'backplate', openConnectDirection, ...wide }),
      )
      return bounds.max[2] - bounds.min[2]
    }

    expect(height('down')).toBeCloseTo(56, 9)
    expect(height('left')).toBeCloseTo(112, 9)
  })

  it('keeps the pose out of single-part bounds and names', () => {
    for (const part of ['backplate', 'housing', 'bin'] as const) {
      const closed = parameters({ part, assemblyPose: 'closed' })
      const tilted = parameters({ part, assemblyPose: 'tilted' })
      expect(boundsForOpenGridOpenConnectTiltBin(tilted)).toEqual(
        boundsForOpenGridOpenConnectTiltBin(closed),
      )
      expect(openGridOpenConnectTiltBinFileName(tilted)).toBe(
        openGridOpenConnectTiltBinFileName(closed),
      )
    }
  })

  it('computes the expected bed areas', () => {
    const layout = openGridOpenConnectTiltBinLayoutFor(parameters())
    const dimple = layout.detent.dimpleMouthRadius

    expect(
      openGridOpenConnectTiltBinBedAreaFor(parameters({ part: 'backplate' })),
    ).toBeCloseTo(3.2 * 56, 6)
    expect(
      openGridOpenConnectTiltBinBedAreaFor(
        parameters({ part: 'backplate', openConnectDirection: 'right' }),
      ),
    ).toBeCloseTo(3.2 * 56 + 16.77, 2)
    expect(
      openGridOpenConnectTiltBinBedAreaFor(parameters({ part: 'housing' })),
    ).toBeCloseTo(
      56 * 56 - layout.groove.opening * (56 - 2.4) - 2 * Math.PI * dimple ** 2,
      6,
    )
    expect(
      openGridOpenConnectTiltBinBedAreaFor(parameters({ part: 'bin' })),
    ).toBeCloseTo(50.6 * 60, 6)
  })
})

describe('OpenGrid OpenConnect tilt bin file names', () => {
  it('names each part with its geometry parameters', () => {
    expect(
      openGridOpenConnectTiltBinFileName(parameters({ part: 'backplate' })),
    ).toBe('opengrid-openconnect-tilt-bin-backplate-2x2-t2.4-c0.3-down.step')
    expect(
      openGridOpenConnectTiltBinFileName(parameters({ part: 'housing' })),
    ).toBe(
      'opengrid-openconnect-tilt-bin-housing-2x2x60-t2.4-c0.3-a40-opengrid-lite-entry-right.step',
    )
    expect(
      openGridOpenConnectTiltBinStlFileName(
        parameters({ part: 'housing', openConnectDirection: 'left' }),
      ),
    ).toBe(
      'opengrid-openconnect-tilt-bin-housing-2x2x60-t2.4-c0.3-a40-opengrid-lite-entry-left.stl',
    )
    expect(
      modelFileName({
        modelId: 'opengrid-openconnect-tilt-bin',
        parameters: parameters({ part: 'bin', topSurface: 'flat' }),
      }),
    ).toBe('opengrid-openconnect-tilt-bin-bin-2x2x60-t2.4-c0.3-flat.step')
    expect(
      modelStlFileName({
        modelId: 'opengrid-openconnect-tilt-bin',
        parameters: parameters({ part: 'bin' }),
      }),
    ).toBe(
      'opengrid-openconnect-tilt-bin-bin-2x2x60-t2.4-c0.3-opengrid-lite.stl',
    )
  })

  it('renames only when the part geometry changes', () => {
    const bin = parameters({ part: 'bin' })
    const housing = parameters({ part: 'housing' })
    const backplate = parameters({ part: 'backplate' })

    expect(openGridOpenConnectTiltBinFileName({ ...bin, tiltAngle: 30 })).toBe(
      openGridOpenConnectTiltBinFileName(bin),
    )
    expect(
      openGridOpenConnectTiltBinFileName({ ...housing, tiltAngle: 30 }),
    ).not.toBe(openGridOpenConnectTiltBinFileName(housing))
    expect(
      openGridOpenConnectTiltBinFileName({ ...backplate, depth: 100 }),
    ).toBe(openGridOpenConnectTiltBinFileName(backplate))
    for (const value of [backplate, bin, housing]) {
      expect(
        openGridOpenConnectTiltBinFileName({ ...value, clearance: 0.4 }),
      ).not.toBe(openGridOpenConnectTiltBinFileName(value))
    }
  })

  it('gives the preview-only assembly no export name', () => {
    expect(() =>
      openGridOpenConnectTiltBinFileName(parameters({ part: 'assembly' })),
    ).toThrow('OPENGRID_OPENCONNECT_TILT_BIN_ASSEMBLY_EXPORT_FORBIDDEN')
  })
})

type Point = readonly [number, number, number]

/** Right-handed rotations: about +X takes +Y to +Z, about +Y takes +Z to +X. */
function rotatedX([x, y, z]: Point, degrees: number): Point {
  const angle = (degrees * Math.PI) / 180
  const [c, s] = [Math.cos(angle), Math.sin(angle)]
  return [x, y * c - z * s, y * s + z * c]
}

function rotatedY([x, y, z]: Point, degrees: number): Point {
  const angle = (degrees * Math.PI) / 180
  const [c, s] = [Math.cos(angle), Math.sin(angle)]
  return [x * c + z * s, y, -x * s + z * c]
}

function boundsOf(points: readonly Point[]) {
  return {
    min: [0, 1, 2].map((axis) => Math.min(...points.map((p) => p[axis]!))),
    max: [0, 1, 2].map((axis) => Math.max(...points.map((p) => p[axis]!))),
  }
}

describe('OpenGrid OpenConnect tilt bin print-to-installed map', () => {
  it('carries every part from its print bounds onto its closed installed bounds', () => {
    for (const part of ['assembly', 'backplate', 'housing', 'bin'] as const) {
      for (const openConnectDirection of [
        'down',
        'left',
        'right',
        'up',
      ] as const) {
        for (const assemblyPose of ['closed', 'tilted'] as const) {
          const value = parameters({
            part,
            openConnectDirection,
            assemblyPose,
            cols: 3,
            depth: 80,
          })
          const print = boundsForOpenGridOpenConnectTiltBin(value)
          const map = openGridOpenConnectTiltBinPrintToInstalledFor(value)
          const corners: Point[] = []
          for (const x of [print.min[0], print.max[0]])
            for (const y of [print.min[1], print.max[1]])
              for (const z of [print.min[2], print.max[2]]) {
                const turned = rotatedY(
                  rotatedX([x, y, z], map.rotXDegrees),
                  map.rotNormalDegrees,
                )
                corners.push([
                  turned[0] + map.translation[0],
                  turned[1] + map.translation[1],
                  turned[2] + map.translation[2],
                ])
              }
          if (part === 'assembly' && assemblyPose === 'tilted') {
            // The posed assembly is built installed; only its pose differs.
            expect(map).toEqual({
              rotXDegrees: 0,
              rotNormalDegrees: 0,
              translation: [0, 0, 0],
            })
            continue
          }
          const mapped = boundsOf(corners)
          const installed = openGridOpenConnectTiltBinInstalledBoundsFor(value)
          for (let axis = 0; axis < 3; axis++) {
            expect(mapped.min[axis]).toBeCloseTo(installed.min[axis], 6)
            expect(mapped.max[axis]).toBeCloseTo(installed.max[axis], 6)
          }
        }
      }
    }
  })

  it('puts the plate wall face at the rear thickness with the closed footprint', () => {
    for (const part of ['assembly', 'backplate'] as const) {
      const value = parameters({
        part,
        assemblyPose: 'tilted',
        cols: 3,
        rows: 2,
      })
      const layout = openGridOpenConnectTiltBinLayoutFor(value)
      const installed = openGridOpenConnectTiltBinInstalledBoundsFor(value)
      expect(installed.max[1]).toBeCloseTo(
        OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION.rearThickness,
        9,
      )
      expect(installed.max[0] - installed.min[0]).toBeCloseTo(layout.W, 9)
    }
  })
})
