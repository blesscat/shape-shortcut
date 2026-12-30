import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeBox, measureVolume, setOC, type Shape3D } from 'replicad'
import {
  boundsForOpenGridOpenConnectHolder,
  openGridOpenConnectHolderFrontOpeningFor,
  openGridOpenConnectHolderLayoutFor,
  openGridOpenConnectHolderMaximumFrontCornerRadiusFor,
  openGridOpenConnectHolderMaximumFrontOpeningWidthFor,
  OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION,
  OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS,
  type OpenGridOpenConnectHolderParameters,
} from '../../src/cad-contract/units'
import { buildOpenGridOpenConnectHolder } from '../../src/cad-kernel/components/opengrid-openconnect-holder/builder'
import {
  assertOpenGridOpenConnectHolderShapeQuality,
  inspectOpenGridOpenConnectHolderShapeQuality,
} from '../../src/cad-kernel/components/opengrid-openconnect-holder/quality'
import {
  importOpenGridOpenConnectShelfLockedSlot,
  openGridOpenConnectShelfLockedSlotAssetUrl,
} from '../../src/cad-kernel/components/opengrid-openconnect-shelf/slot'
import { meshBRep } from '../../src/cad-kernel/mesh'

;(globalThis as typeof globalThis & { __dirname?: string }).__dirname = dirname(
  fileURLToPath(import.meta.url),
)
const require = createRequire(import.meta.url)
;(globalThis as typeof globalThis & { require?: typeof require }).require =
  require
const initialiseOpenCascade = require('replicad-opencascadejs')
  .default as (options: { locateFile: () => string }) => Promise<unknown>
const WASM_PATH =
  require.resolve('replicad-opencascadejs/src/replicad_single.wasm')

const GEOMETRY_TOLERANCE = 0.02
const PITCH = OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION.gridPitch
const REAR_THICKNESS = OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION.rearThickness

let lockedSlot: Shape3D

beforeAll(async () => {
  const openCascade = await initialiseOpenCascade({
    locateFile: () => WASM_PATH,
  })
  setOC(openCascade as Parameters<typeof setOC>[0])
  lockedSlot = await importOpenGridOpenConnectShelfLockedSlot(
    new Blob([
      readFileSync(fileURLToPath(openGridOpenConnectShelfLockedSlotAssetUrl)),
    ]),
  )
})

function holder(
  overrides: Partial<OpenGridOpenConnectHolderParameters> = {},
): OpenGridOpenConnectHolderParameters {
  return { ...OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS, ...overrides }
}

function boundsOf(shape: Shape3D) {
  const boundingBox = shape.boundingBox
  try {
    const [min, max] = boundingBox.bounds as [
      [number, number, number],
      [number, number, number],
    ]
    return { min: [...min], max: [...max] }
  } finally {
    boundingBox.delete()
  }
}

async function buildAndInspect(value: OpenGridOpenConnectHolderParameters) {
  const shape = await buildOpenGridOpenConnectHolder(value, {
    getLockedSlot: async () => lockedSlot,
  })
  const mesh = meshBRep(shape, { tolerance: 0.05, angularTolerance: 0.1 })
  const quality = await inspectOpenGridOpenConnectHolderShapeQuality(
    shape,
    value,
    mesh,
    lockedSlot,
  )
  return { shape, mesh, quality }
}

async function withBuilt<Result>(
  value: OpenGridOpenConnectHolderParameters,
  check: (built: Awaited<ReturnType<typeof buildAndInspect>>) => Result,
): Promise<Result> {
  const built = await buildAndInspect(value)
  try {
    return check(built)
  } finally {
    built.shape.delete()
  }
}

// Volume of the shape inside an axis-aligned box.
function materialIn(
  shape: Shape3D,
  min: [number, number, number],
  max: [number, number, number],
): number {
  const probe = makeBox(min, max)
  const intersection = shape.intersect(probe)
  try {
    return measureVolume(intersection)
  } finally {
    intersection.delete()
    probe.delete()
  }
}

describe('OpenGrid OpenConnect holder CAD kernel integration', () => {
  it('builds the default 40 x 25 x 40 rectangular holder as one solid', async () => {
    const value = holder()
    await withBuilt(value, ({ shape, quality }) => {
      expect(quality).toMatchObject({
        passed: true,
        failures: [],
        solidCount: 1,
        compartmentCount: 1,
        compartmentSideCounts: [4],
        compartmentFloorCount: 1,
        slotCount: 1,
        separationSkinCount: 1,
        interfacePlaneParallelToWall: true,
        printUndersideAtZero: true,
      })
      expect(quality.minimumSlotSkin).toBeGreaterThanOrEqual(
        OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION.minimumInterfaceSeparation,
      )
      const bounds = boundsOf(shape)
      // 40 mm pocket + 2 x 1.2 mm walls; 25 mm pocket + 2 x 1.2 mm walls.
      expect(bounds.max[0] - bounds.min[0]).toBeCloseTo(42.4, 2)
      expect(bounds.min[1]).toBeCloseTo(-27.4, 2)
      expect(bounds.max[1]).toBeCloseTo(REAR_THICKNESS, 2)
      expect(bounds.min[2]).toBeCloseTo(0, 2)
      expect(bounds.max[2]).toBeCloseTo(41.2, 2)
      // The 1.2 mm floor is solid under the pocket; the pocket is open above.
      expect(materialIn(shape, [-1, -14, 0.1], [1, -12, 1.1])).toBeCloseTo(
        2 * 2 * 1,
        3,
      )
      expect(materialIn(shape, [-19, -25, 1.3], [19, -2.5, 40])).toBeCloseTo(
        0,
        4,
      )
    })
  })

  it.each([
    ['circle', { compartmentShape: 'circle' as const }, 1, [30, 30]],
    [
      'ellipse',
      {
        compartmentShape: 'ellipse' as const,
        compartmentWidth: 40,
        compartmentDepth: 25,
      },
      1,
      [40, 25],
    ],
  ])(
    'builds a true %s compartment with one side face',
    async (_name, overrides, sideCount, envelope) => {
      const value = holder(overrides)
      await withBuilt(value, ({ quality }) => {
        expect(quality.passed).toBe(true)
        expect(quality.compartmentSideCounts).toEqual([sideCount])
        expect(quality.compartmentFloorCount).toBe(1)
        const layout = openGridOpenConnectHolderLayoutFor(value)
        expect([
          layout.compartmentEnvelope.x,
          layout.compartmentEnvelope.y,
        ]).toEqual(envelope)
      })
    },
  )

  it('lays out a 3 x 2 matrix with six compartments and solid walls', async () => {
    const value = holder({
      columnCount: 3,
      rowCount: 2,
      compartmentWidth: 20,
      compartmentDepth: 15,
      compartmentHeight: 20,
    })
    await withBuilt(value, ({ quality }) => {
      expect(quality.passed).toBe(true)
      expect(quality.compartmentCount).toBe(6)
      expect(quality.compartmentSideCounts).toEqual([4, 4, 4, 4, 4, 4])
      expect(quality.compartmentFloorCount).toBe(6)
      const layout = openGridOpenConnectHolderLayoutFor(value)
      expect(layout.compartmentPitch).toEqual([21.2, 16.2])
      expect(layout.spanX).toBeCloseTo(3 * 20 + 2 * 1.2, 9)
      expect(layout.bodyDepth).toBeCloseTo(2 * 15 + 1.2 + 2 * 1.2, 9)
      // 62.4 + 2.4 = 64.8 mm keeps two receptacle columns.
      expect(quality.slotCount).toBe(2)
    })
  })

  it.each(['rectangle', 'circle', 'ellipse'] as const)(
    'opens a bottomless %s compartment through the underside',
    async (compartmentShape) => {
      const value = holder({ compartmentShape, bottomThickness: 0 })
      await withBuilt(value, ({ shape, quality }) => {
        expect(quality.passed).toBe(true)
        expect(quality.compartmentFloorCount).toBe(0)
        expect(quality.solidCount).toBe(1)
        const layout = openGridOpenConnectHolderLayoutFor(value)
        const [x, y] = layout.compartmentCenters[0]!
        expect(
          materialIn(shape, [x - 1, y - 1, 0], [x + 1, y + 1, 0.5]),
        ).toBeCloseTo(0, 4)
        // The outer perimeter stays solid.
        expect(
          materialIn(
            shape,
            [-layout.bodyWidth / 2 + 0.1, y - 1, 1],
            [-layout.bodyWidth / 2 + 0.5, y + 1, 10],
          ),
        ).toBeCloseTo(0.4 * 2 * 9, 3)
      })
    },
  )

  it('keeps the plate vertical and leans it by the tilt angle in print', async () => {
    const tiltAngle = 30
    const value = holder({ tiltAngle })
    await withBuilt(value, ({ quality }) => {
      expect(quality.passed).toBe(true)
      expect(quality.interfacePlaneParallelToWall).toBe(true)
      expect(quality.printUndersideAtZero).toBe(true)
      const radians = (tiltAngle * Math.PI) / 180
      // Compartments stand along +Z in print, so the measured wall-face
      // normal gives the installed lean: an opening is farther from the wall
      // than its floor by h sin(a) and above it by h cos(a).
      const normal = quality.wallFaceNormal!
      expect(normal).not.toBeNull()
      expect(normal[0]).toBeCloseTo(0, 3)
      const awayFromWall = -value.compartmentHeight * normal[2]
      const alongWall = value.compartmentHeight * normal[1]
      expect(awayFromWall).toBeCloseTo(
        value.compartmentHeight * Math.sin(radians),
        2,
      )
      expect(alongWall).toBeCloseTo(
        value.compartmentHeight * Math.cos(radians),
        2,
      )
    })
  })

  it.each([30, 45])(
    'tells the wall face from the plate top face at a %s degree tilt',
    async (tiltAngle) => {
      await withBuilt(holder({ tiltAngle }), ({ quality }) => {
        const radians = (tiltAngle * Math.PI) / 180
        expect(quality.failures).toEqual([])
        expect(quality.wallFaceNormal?.[1]).toBeCloseTo(Math.cos(radians), 3)
        expect(quality.wallFaceNormal?.[2]).toBeCloseTo(-Math.sin(radians), 3)
      })
    },
  )

  it('finds the wall face facing the wall, not the user, at zero tilt', async () => {
    await withBuilt(holder(), ({ quality }) => {
      expect(quality.wallFaceNormal?.[1]).toBeCloseTo(1, 3)
      expect(quality.interfacePlaneParallelToWall).toBe(true)
    })
  })

  it.each([
    ['a 1 x 1 rectangle', {}],
    ['a 3 x 2 rectangle', { columnCount: 3, rowCount: 2 }],
    [
      'a tilted thin-wall 1 x 2 rectangle',
      { wallThickness: 0.5, compartmentWidth: 30, rowCount: 2, tiltAngle: 30 },
    ],
    [
      'a narrow 28 mm body',
      { wallThickness: 5, compartmentWidth: 1, compartmentDepth: 50 },
    ],
  ] as const)(
    'builds %s at the largest accepted front radius',
    async (_name, overrides) => {
      const base = holder({ ...overrides, frontCornerRadius: 0 })
      const maximum = openGridOpenConnectHolderMaximumFrontCornerRadiusFor(
        openGridOpenConnectHolderLayoutFor(base),
        base.wallThickness,
      )
      await withBuilt(
        { ...base, frontCornerRadius: maximum },
        ({ quality }) => {
          expect(quality.failures).toEqual([])
          expect(quality.solidCount).toBe(1)
        },
      )
    },
  )

  it('builds a narrow ellipse whose major axis runs along Y', async () => {
    const value = holder({
      compartmentShape: 'ellipse',
      compartmentWidth: 20,
      compartmentDepth: 35,
      columnCount: 2,
    })
    await withBuilt(value, ({ quality }) => {
      expect(quality.failures).toEqual([])
      expect(quality.compartmentCount).toBe(2)
    })
  })

  it('keeps a bottomless tilted holder open through the bottom', async () => {
    const value = holder({ bottomThickness: 0, tiltAngle: 25 })
    await withBuilt(value, ({ quality }) => {
      expect(quality.failures).toEqual([])
      expect(quality.compartmentFloorCount).toBe(0)
      expect(quality.interfacePlaneParallelToWall).toBe(true)
    })
  })

  it('keeps local geometry identical across tilt changes', async () => {
    const flat = holder({ tiltAngle: 0 })
    const tilted = holder({ tiltAngle: 45 })
    const flatQuality = await withBuilt(flat, ({ quality }) => quality)
    const tiltedQuality = await withBuilt(tilted, ({ quality }) => quality)
    expect(tiltedQuality.passed).toBe(true)
    expect(tiltedQuality.compartmentSideCounts).toEqual(
      flatQuality.compartmentSideCounts,
    )
    expect(tiltedQuality.compartmentFloorCount).toBe(
      flatQuality.compartmentFloorCount,
    )
    expect(openGridOpenConnectHolderLayoutFor(tilted).bodyDepth).toBe(
      openGridOpenConnectHolderLayoutFor(flat).bodyDepth,
    )
    expect(
      openGridOpenConnectHolderLayoutFor(tilted).compartmentEnvelope,
    ).toEqual(openGridOpenConnectHolderLayoutFor(flat).compartmentEnvelope)
  })

  it('joins a tilted body to the plate top without a projecting lip', async () => {
    const value = holder({ tiltAngle: 20, compartmentHeight: 20 })
    await withBuilt(value, ({ shape, quality }) => {
      expect(quality.passed).toBe(true)
      const layout = openGridOpenConnectHolderLayoutFor(value)
      expect(layout.rearInterfaceHeight).toBe(PITCH)
      // Bounds equal the body plus the tilted plate: the transition adds no
      // material beyond them.
      const bounds = boundsOf(shape)
      const expected = boundsForOpenGridOpenConnectHolder(value)
      bounds.min.forEach((coordinate, axis) =>
        expect(coordinate).toBeCloseTo(expected.min[axis]!, 1),
      )
      bounds.max.forEach((coordinate, axis) =>
        expect(coordinate).toBeCloseTo(expected.max[axis]!, 1),
      )
    })
  })

  it.each([
    // 1 x 40 mm + 2 x 1.2 mm = 42.4 mm.
    ['minimum', 42.4, 1],
    ['tile-multiple', 56, 2],
  ] as const)(
    'sizes a %s width to %s mm with %i receptacle column(s)',
    async (widthMode, outerWidth, columns) => {
      const value = holder({ widthMode })
      await withBuilt(value, ({ quality }) => {
        expect(quality.passed).toBe(true)
        expect(quality.outerWidth).toBeCloseTo(outerWidth, 2)
        expect(quality.slotCount).toBe(columns)
        expect(quality.outerWidthIsTileMultiple).toBe(
          widthMode === 'tile-multiple',
        )
      })
    },
  )

  it('splits the tile-multiple spare width equally to both X edges', async () => {
    const value = holder({ widthMode: 'tile-multiple' })
    await withBuilt(value, ({ shape }) => {
      const layout = openGridOpenConnectHolderLayoutFor(value)
      expect(layout.edgeWallX).toBeCloseTo(1.2 + 6.8, 9)
      // Solid from the X edge up to the pocket wall on each side.
      for (const sign of [-1, 1]) {
        const outer = (sign * layout.outerWidth) / 2
        const inner = sign * 20
        expect(
          materialIn(
            shape,
            [Math.min(outer, inner) + 0.1, -14, 5],
            [Math.max(outer, inner) - 0.1, -13, 6],
          ),
        ).toBeCloseTo(7.8, 2)
      }
    })
  })

  it('keeps an exact 56 mm tile-multiple width without extra wall', async () => {
    // 2 x 25.6 mm + 1.6 mm + 2 x 1.6 mm = 56 mm, which floating point
    // evaluates a hair above 56.
    const value = holder({
      widthMode: 'tile-multiple',
      columnCount: 2,
      compartmentWidth: 25.6,
      wallThickness: 1.6,
    })
    const layout = openGridOpenConnectHolderLayoutFor(value)
    expect(layout.requiredWidth).toBeGreaterThan(56)
    expect(layout.requiredWidth).toBeCloseTo(56, 9)
    expect(layout.outerWidth).toBe(56)
    expect(layout.edgeWallX).toBeCloseTo(1.6, 9)
    await withBuilt(value, ({ quality }) => {
      expect(quality.passed).toBe(true)
      expect(quality.outerWidth).toBeCloseTo(56, 2)
      expect(quality.slotCount).toBe(2)
      expect(quality.compartmentCount).toBe(2)
    })
  })

  it('derives one receptacle per tile for an 84 mm tile-multiple width', async () => {
    const value = holder({
      widthMode: 'tile-multiple',
      compartmentWidth: 70,
      compartmentHeight: 60,
    })
    await withBuilt(value, ({ quality }) => {
      expect(quality.passed).toBe(true)
      expect(quality.outerWidth).toBeCloseTo(84, 2)
      // Plate height max(28, 61.2) = 61.2 mm keeps two rows.
      expect(quality.slotCount).toBe(3 * 2)
    })
  })

  it('builds sharp front corners with a zero front radius', async () => {
    const value = holder({ frontCornerRadius: 0 })
    await withBuilt(value, ({ shape, quality }) => {
      expect(quality.passed).toBe(true)
      expect(quality.solidCount).toBe(1)
      // The corner column is filled up to the sharp corner.
      expect(materialIn(shape, [20.9, -27.4, 5], [21.2, -27.1, 6])).toBeCloseTo(
        0.3 * 0.3,
        3,
      )
    })
  })

  it('rounds the front corners by the default 2.5 mm radius only', async () => {
    const value = holder()
    await withBuilt(value, ({ shape }) => {
      // The sharp front corner is removed by the fillet...
      expect(materialIn(shape, [20.9, -27.4, 5], [21.2, -27.1, 6])).toBeCloseTo(
        0,
        3,
      )
      // ...while the rear corner stays square.
      expect(materialIn(shape, [20.9, -0.3, 5], [21.2, 0, 6])).toBeCloseTo(
        0.3 * 0.3,
        3,
      )
    })
  })

  it('fails the gate with a diagnosable error for mismatched parameters', async () => {
    const built = await buildAndInspect(holder())
    try {
      const mismatched = holder({ columnCount: 2, compartmentWidth: 19.4 })
      const mesh = meshBRep(built.shape, {
        tolerance: 0.05,
        angularTolerance: 0.1,
      })
      await expect(
        assertOpenGridOpenConnectHolderShapeQuality(
          built.shape,
          mismatched,
          mesh,
          lockedSlot,
        ),
      ).rejects.toThrow(
        /OPENGRID_OPENCONNECT_HOLDER_QUALITY_FAILED:.*compartment-/,
      )
    } finally {
      built.shape.delete()
    }
  })

  it('cuts compartments in batches for an 18-compartment layout', async () => {
    const value = holder({
      columnCount: 9,
      rowCount: 2,
      compartmentWidth: 8,
      compartmentDepth: 8,
      compartmentHeight: 10,
    })
    await withBuilt(value, ({ quality }) => {
      expect(quality.passed).toBe(true)
      expect(quality.compartmentCount).toBe(18)
    })
  })

  it('stops on a stale generation between boolean batches', async () => {
    let checks = 0
    await expect(
      buildOpenGridOpenConnectHolder(
        holder({
          columnCount: 9,
          rowCount: 2,
          compartmentWidth: 8,
          compartmentDepth: 8,
        }),
        {
          getLockedSlot: async () => lockedSlot,
          isGenerationCurrent: () => {
            checks += 1
            return checks < 3
          },
        },
      ),
    ).rejects.toThrow('STALE_GENERATION')
  })
})

describe('OpenGrid OpenConnect holder front opening', () => {
  const ALL_FRONT_OPENING_CHECKS = {
    cut: true,
    bottomMargin: true,
    sideMargins: true,
    rearRowsClosed: true,
  }

  function opened(overrides: Partial<OpenGridOpenConnectHolderParameters>) {
    return holder({ frontOpeningEnabled: true, ...overrides })
  }

  async function volumeOf(value: OpenGridOpenConnectHolderParameters) {
    return withBuilt(value, ({ shape }) => measureVolume(shape))
  }

  const PROBE_INSET = 0.1

  // The front wall across the cut width, between two heights.
  function frontWallBox(
    value: OpenGridOpenConnectHolderParameters,
    zMin: number,
    zMax: number,
  ) {
    const layout = openGridOpenConnectHolderLayoutFor(value)
    const halfWidth = value.frontOpeningWidth / 2 - PROBE_INSET
    const frontY = -layout.bodyDepth
    return {
      min: [-halfWidth, frontY + PROBE_INSET, zMin] as [number, number, number],
      max: [halfWidth, frontY + value.wallThickness - PROBE_INSET, zMax] as [
        number,
        number,
        number,
      ],
    }
  }

  function boxVolume(box: ReturnType<typeof frontWallBox>) {
    return box.max.reduce(
      (volume, max, axis) => volume * (max - box.min[axis]!),
      1,
    )
  }

  it('cuts the default 20 mm opening out of the front wall only', async () => {
    const value = opened({})
    const closedVolume = await volumeOf(holder())
    const opening = openGridOpenConnectHolderFrontOpeningFor(value)!
    await withBuilt(value, ({ shape, quality }) => {
      expect(quality.failures).toEqual([])
      expect(quality.solidCount).toBe(1)
      expect(quality.frontOpening).toEqual(ALL_FRONT_OPENING_CHECKS)
      // The 20 mm cut lies inside the 40 mm pocket, so all four sides stay.
      expect(quality.compartmentSideCounts).toEqual([4])
      // Front wall: open above the bottom margin, solid below it.
      const above = frontWallBox(
        value,
        opening.min[2] + PROBE_INSET,
        opening.max[2] - PROBE_INSET,
      )
      const below = frontWallBox(
        value,
        PROBE_INSET,
        opening.min[2] - PROBE_INSET,
      )
      expect(materialIn(shape, above.min, above.max)).toBeCloseTo(0, 4)
      expect(materialIn(shape, below.min, below.max)).toBeCloseTo(
        boxVolume(below),
        2,
      )
      // Only the front wall material inside the cut is removed.
      const openingHeight = opening.max[2] - opening.min[2]
      expect(closedVolume - measureVolume(shape)).toBeCloseTo(
        value.frontOpeningWidth * value.wallThickness * openingHeight,
        2,
      )
    })
  })

  it('keeps the disabled holder identical to Phase 1 whatever the opening values', async () => {
    const disabled = holder({
      frontOpeningWidth: 12,
      frontOpeningBottomMargin: 4,
    })
    await withBuilt(disabled, async ({ shape, quality }) => {
      expect(quality.failures).toEqual([])
      expect(quality.frontOpening).toBeNull()
      expect(measureVolume(shape)).toBeCloseTo(await volumeOf(holder()), 6)
    })
  })

  it('opens only the front row of a 3 x 2 holder and notches its dividers inside the cut', async () => {
    const value = opened({
      columnCount: 3,
      rowCount: 2,
      compartmentWidth: 20,
      compartmentDepth: 16,
      compartmentHeight: 20,
      frontOpeningWidth: 30,
      frontOpeningBottomMargin: 5,
    })
    const layout = openGridOpenConnectHolderLayoutFor(value)
    const opening = openGridOpenConnectHolderFrontOpeningFor(value)!
    await withBuilt(value, ({ shape, quality }) => {
      expect(quality.failures).toEqual([])
      expect(quality.compartmentCount).toBe(6)
      expect(quality.frontOpening).toEqual(ALL_FRONT_OPENING_CHECKS)
      // Centres run column by column, front row first: only the middle
      // front compartment lies wholly inside the 30 mm cut.
      expect(quality.compartmentSideCounts).toEqual([4, 4, 3, 4, 4, 4])

      const cutTop: [number, number] = [opening.min[2] + 0.1, 21.1]
      // The divider between the left and middle front compartments
      // (x -11.2 to -10) is open inside the cut and solid behind it.
      expect(
        materialIn(
          shape,
          [-11.1, -layout.bodyDepth + 1.3, cutTop[0]],
          [-10.1, opening.max[1] - 0.1, cutTop[1]],
        ),
      ).toBeCloseTo(0, 4)
      expect(
        materialIn(
          shape,
          [-11.1, opening.max[1] + 0.1, cutTop[0]],
          [-10.1, opening.max[1] + 1.1, cutTop[1]],
        ),
      ).toBeCloseTo(1 * 1 * (cutTop[1] - cutTop[0]), 2)
      // The wall between the rows and the rear row stay closed.
      const betweenRowsY = -layout.bodyDepth + 1.2 + 16
      expect(
        materialIn(
          shape,
          [-14, betweenRowsY + 0.1, cutTop[0]],
          [14, betweenRowsY + 1.1, cutTop[1]],
        ),
      ).toBeCloseTo(28 * 1 * (cutTop[1] - cutTop[0]), 2)
    })
  })

  it.each([0, 20, 45])(
    'keeps one solid, the opening and the slot skin at a %s degree tilt',
    async (tiltAngle) => {
      const value = opened({ rowCount: 2, tiltAngle })
      await withBuilt(value, ({ quality }) => {
        expect(quality.failures).toEqual([])
        expect(quality.solidCount).toBe(1)
        expect(quality.frontOpening).toEqual(ALL_FRONT_OPENING_CHECKS)
        expect(quality.interfacePlaneParallelToWall).toBe(true)
        expect(quality.separationSkinCount).toBe(quality.slotCount)
        expect(quality.minimumSlotSkin).toBeGreaterThanOrEqual(
          OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION.minimumInterfaceSeparation,
        )
      })
    },
  )

  it.each(['circle', 'ellipse'] as const)(
    'keeps one curved side face in an opened %s compartment',
    async (compartmentShape) => {
      await withBuilt(
        opened({ compartmentShape, columnCount: 2 }),
        ({ quality }) => {
          expect(quality.failures).toEqual([])
          expect(quality.compartmentSideCounts).toEqual([1, 1])
          expect(quality.frontOpening).toEqual(ALL_FRONT_OPENING_CHECKS)
        },
      )
    },
  )

  it('stays clear of the front fillets at the widest accepted opening', async () => {
    const base = holder()
    const widest = openGridOpenConnectHolderMaximumFrontOpeningWidthFor(
      openGridOpenConnectHolderLayoutFor(base),
      base,
    )
    const value = opened({ frontOpeningWidth: widest })
    const opening = openGridOpenConnectHolderFrontOpeningFor(value)!
    const closedVolume = await volumeOf(base)
    await withBuilt(value, ({ shape, quality }) => {
      expect(quality.failures).toEqual([])
      // Only straight front wall is removed: the rounded corners are intact.
      const openingHeight = opening.max[2] - opening.min[2]
      expect(closedVolume - measureVolume(shape)).toBeCloseTo(
        widest * value.wallThickness * openingHeight,
        2,
      )
    })
  })

  it.each([
    // r = 0 allows an opening as wide as the 40 mm pocket.
    [
      'the whole pocket of a sharp body',
      { frontCornerRadius: 0, frontOpeningWidth: 40 },
      [3],
    ],
    [
      'exactly the middle pocket of three',
      { columnCount: 3, compartmentWidth: 20, frontOpeningWidth: 20 },
      [4, 3, 4],
    ],
  ] as const)(
    'opens %s with cut edges in the plane of the pocket sides',
    async (_name, overrides, sideCounts) => {
      await withBuilt(opened(overrides), ({ quality }) => {
        expect(quality.failures).toEqual([])
        expect(quality.solidCount).toBe(1)
        expect(quality.compartmentSideCounts).toEqual(sideCounts)
      })
    },
  )

  it('keeps the bottom margin of a bottomless holder above the bed', async () => {
    const value = opened({ bottomThickness: 0, frontOpeningBottomMargin: 6 })
    const opening = openGridOpenConnectHolderFrontOpeningFor(value)!
    await withBuilt(value, ({ shape, quality }) => {
      expect(quality.failures).toEqual([])
      expect(quality.compartmentFloorCount).toBe(0)
      const below = frontWallBox(
        value,
        PROBE_INSET,
        opening.min[2] - PROBE_INSET,
      )
      expect(materialIn(shape, below.min, below.max)).toBeCloseTo(
        boxVolume(below),
        2,
      )
    })
  })

  it.each(['circle', 'ellipse'] as const)(
    'builds the widest accepted opening across two %s compartments',
    async (compartmentShape) => {
      const base = holder({ compartmentShape, columnCount: 2 })
      const widest = openGridOpenConnectHolderMaximumFrontOpeningWidthFor(
        openGridOpenConnectHolderLayoutFor(base),
        base,
      )
      await withBuilt(
        opened({ ...base, frontOpeningWidth: widest }),
        ({ quality }) => {
          expect(quality.failures).toEqual([])
          expect(quality.solidCount).toBe(1)
          expect(quality.compartmentSideCounts).toEqual([1, 1])
        },
      )
    },
  )

  async function gateFailureFor(
    built: OpenGridOpenConnectHolderParameters,
    expected: OpenGridOpenConnectHolderParameters,
    alter: (shape: Shape3D) => Shape3D = (shape) => shape,
  ): Promise<string> {
    const shape = await buildOpenGridOpenConnectHolder(built, {
      getLockedSlot: async () => lockedSlot,
    })
    const candidate = alter(shape)
    try {
      const mesh = meshBRep(candidate, {
        tolerance: 0.05,
        angularTolerance: 0.1,
      })
      await assertOpenGridOpenConnectHolderShapeQuality(
        candidate,
        expected,
        mesh,
        lockedSlot,
      )
      return 'passed'
    } catch (error) {
      return (error as Error).message
    } finally {
      if (candidate !== shape) candidate.delete()
      shape.delete()
    }
  }

  it.each([
    ['a missing opening', holder(), /front-opening-cut/],
    [
      'a narrower opening',
      opened({ frontOpeningWidth: 10 }),
      /front-opening-cut/,
    ],
    [
      'a wider opening',
      opened({ frontOpeningWidth: 30 }),
      /front-opening-side-margin/,
    ],
    [
      'an opening below the bottom margin',
      opened({ frontOpeningBottomMargin: 5 }),
      /front-opening-bottom-margin/,
    ],
  ] as const)('fails the gate on %s', async (_name, built, failure) => {
    const message = await gateFailureFor(built, opened({}))
    expect(message).toMatch(/^OPENGRID_OPENCONNECT_HOLDER_QUALITY_FAILED:/)
    expect(message).toMatch(failure)
  })

  it('fails the gate on an opening that reaches behind the front row', async () => {
    const value = opened({ rowCount: 2 })
    const layout = openGridOpenConnectHolderLayoutFor(value)
    const opening = openGridOpenConnectHolderFrontOpeningFor(value)!
    // Extend the cut through the wall between the rows.
    const frontRowRearY =
      -layout.bodyDepth + value.wallThickness + layout.compartmentEnvelope.y
    const failure = await gateFailureFor(value, value, (shape) => {
      const reach = makeBox(
        [opening.min[0], opening.max[1] - 0.1, opening.min[2]],
        [
          opening.max[0],
          frontRowRearY + value.wallThickness + 0.1,
          opening.max[2] + 0.1,
        ],
      )
      try {
        return shape.cut(reach)
      } finally {
        reach.delete()
      }
    })
    expect(failure).toMatch(/front-opening-rear-rows-closed/)
  })
})
