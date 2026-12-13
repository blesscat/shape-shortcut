import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { beforeAll, describe, expect, it } from 'vitest'
import { cast, getOC, makeBox, measureVolume, type Shape3D } from 'replicad'
import type { TopAbs_ShapeEnum } from 'replicad-opencascadejs'
import { initialiseCadKernel } from '../../src/cad-kernel/initialise'
import {
  loadOpenGridWallCoverFont,
  OPEN_GRID_WALL_COVER_FONT_URL,
} from '../../src/cad-kernel/components/opengrid-wall-cover/flat-text'
import { countSolids } from '../../src/cad-kernel/shape-query/solids'
import { buildGameBox } from '../../src/cad-kernel/components/game-box/builder'
import {
  buildGameBoxMiniCardAdapter,
  gameBoxMiniCardAdapterFrame,
} from '../../src/cad-kernel/components/game-box/mini-card-adapter'
import {
  CARD_BOX_CHANNEL_SLOT_DEPTH,
  cardBoxInnerFrontY,
} from '../../src/cad-kernel/components/card-storage-shell/box'
import { gameBoxCardBoxGeometry } from '../../src/cad-kernel/components/game-box/geometry'
import {
  CARD_BOX_CONFIGURATION,
  GAME_BOX_CONFIGURATION,
  cardBoxDividerWidth,
  cardBoxInteriorWidth,
  cardBoxOuterDepth,
  cardBoxOuterWidth,
  gameBoxHolderOuterWidth,
  gameBoxHolderTenonSpan,
  gameBoxLayout,
  gameBoxMiniCardAdapterThickness,
  type GameBoxModuleIndex,
  type GameBoxParameters,
} from '../../src/cad-contract/units'

;(globalThis as typeof globalThis & { __dirname?: string }).__dirname = dirname(
  fileURLToPath(import.meta.url),
)
const require = createRequire(import.meta.url)
;(globalThis as typeof globalThis & { require?: typeof require }).require =
  require

beforeAll(async () => {
  await initialiseCadKernel(
    require.resolve('replicad-opencascadejs/src/replicad_single.wasm'),
  )
  // The assemblies carry labelled divider cards, whose text builder reads
  // the shared font.
  await loadOpenGridWallCoverFont(
    readFileSync(fileURLToPath(OPEN_GRID_WALL_COVER_FONT_URL)),
  )
})

/** Largest accepted overlap volume (mm³) between two parts. */
const OVERLAP_LIMIT = 0.001

type AdapterOptions = {
  cardWidth: number
  cardHeight: number
  miniCardWidth: number
  miniCardHeight: number
  stackThickness: number
}

const DEFAULT_ADAPTER: AdapterOptions = {
  cardWidth: 70,
  cardHeight: 120,
  miniCardWidth: 44,
  miniCardHeight: 68,
  stackThickness: 9,
}

function parameters(overrides: Partial<GameBoxParameters>): GameBoxParameters {
  return {
    ...GAME_BOX_CONFIGURATION.defaultParameters,
    ...overrides,
  } as GameBoxParameters
}

type ModuleSpec = {
  type: 'cards' | 'dice' | 'miniCard'
  cardDepth?: number
  diceSize?: number
  diceCount?: number
  miniCardWidth?: number
  miniCardHeight?: number
  miniCardStackThickness?: number
}

function moduleParameters(
  modules: readonly ModuleSpec[],
  overrides: Partial<GameBoxParameters> = {},
): GameBoxParameters {
  const values: Record<string, unknown> = {}
  modules.forEach((module, position) => {
    const index = (position + 1) as GameBoxModuleIndex
    values[`module${index}Type`] = module.type
    if (module.cardDepth !== undefined) {
      values[`module${index}CardDepth`] = module.cardDepth
    }
    if (module.diceSize !== undefined) {
      values[`module${index}DiceSize`] = module.diceSize
    }
    if (module.diceCount !== undefined) {
      values[`module${index}DiceCount`] = module.diceCount
    }
    if (module.miniCardWidth !== undefined) {
      values[`module${index}MiniCardWidth`] = module.miniCardWidth
    }
    if (module.miniCardHeight !== undefined) {
      values[`module${index}MiniCardHeight`] = module.miniCardHeight
    }
    if (module.miniCardStackThickness !== undefined) {
      values[`module${index}MiniCardStackThickness`] =
        module.miniCardStackThickness
    }
  })
  return parameters({ ...values, ...overrides }) as GameBoxParameters
}

function volumeOf(shape: Shape3D, other: Shape3D): number {
  const overlap = shape.intersect(other)
  try {
    return measureVolume(overlap)
  } finally {
    overlap.delete()
  }
}

/** How much of a probe box is filled by the shape (0…1). */
function fillRatio(shape: Shape3D, probe: Shape3D): number {
  const volume = measureVolume(probe)
  try {
    return volume === 0 ? 0 : volumeOf(shape, probe) / volume
  } finally {
    probe.delete()
  }
}

type SolidBounds = {
  min: [number, number, number]
  max: [number, number, number]
}

function boundsOf(shape: Shape3D): SolidBounds {
  const bounds = shape.boundingBox
  try {
    const [min, max] = bounds.bounds as [number[], number[]]
    return {
      min: [min[0]!, min[1]!, min[2]!],
      max: [max[0]!, max[1]!, max[2]!],
    }
  } finally {
    bounds.delete()
  }
}

/** The two ends of a span, in the order a box needs them. */
function span(a: number, b: number): [number, number] {
  return a < b ? [a, b] : [b, a]
}

/** The solids of a compound; they belong to the compound and are not freed. */
function solidsOf(shape: Shape3D): Shape3D[] {
  const oc = getOC()
  const solidType = oc.TopAbs_ShapeEnum
    .TopAbs_SOLID as unknown as TopAbs_ShapeEnum
  const shapeType = oc.TopAbs_ShapeEnum
    .TopAbs_SHAPE as unknown as TopAbs_ShapeEnum
  const explorer = new oc.TopExp_Explorer_2(shape.wrapped, solidType, shapeType)
  const solids: Shape3D[] = []
  try {
    while (explorer.More()) {
      solids.push(cast(explorer.Current()) as Shape3D)
      explorer.Next()
    }
  } finally {
    explorer.delete()
  }
  return solids
}

/**
 * The y band of one tenon of a holder, measured on the solid: the tenons
 * are the only material outside the holder body.
 */
function tenonBand(
  holder: Shape3D,
  bodyHalfWidth: number,
  tenonOuterHalfWidth: number,
  centre: number,
  height: number,
): { start: number; end: number } {
  const probe = makeBox(
    [bodyHalfWidth + 0.01, centre - 1.5, 0],
    [tenonOuterHalfWidth - 0.01, centre + 1.5, height],
  ) as Shape3D
  const cut = holder.intersect(probe)
  try {
    const bounds = boundsOf(cut)
    return { start: bounds.min[1]!, end: bounds.max[1]! }
  } finally {
    cut.delete()
    probe.delete()
  }
}

/**
 * The x bounds of the material of a horizontal slice of the adapter inside
 * a y band: a band that holds no tenon shows the two side walls of the
 * pocket, a band of the riser shows one piece.
 */
function sliceBounds(
  adapter: Shape3D,
  z: number,
  yFrom: number,
  yTo: number,
): { min: number; max: number }[] {
  const slab = makeBox(
    [-1000, yFrom, z - 0.02],
    [1000, yTo, z + 0.02],
  ) as Shape3D
  const slice = adapter.intersect(slab)
  try {
    return solidsOf(slice).map((solid) => {
      const bounds = boundsOf(solid)
      return { min: bounds.min[0]!, max: bounds.max[0]! }
    })
  } finally {
    slice.delete()
    slab.delete()
  }
}

/**
 * The adapter solids of an assembly: they are as wide as a divider plate
 * and as deep as the adapter.
 */
function adapterSolids(
  solids: readonly Shape3D[],
  cardWidth: number,
  thickness: number,
): Shape3D[] {
  const outerWidth = gameBoxHolderOuterWidth(cardWidth)
  return solids.filter((solid) => {
    const bounds = boundsOf(solid)
    const width = bounds.max[0]! - bounds.min[0]!
    const depth = bounds.max[1]! - bounds.min[1]!
    return (
      Math.abs(width - outerWidth) < 0.05 && Math.abs(depth - thickness) < 0.05
    )
  })
}

/**
 * The cover seated in the front channel: a plate as tall as the card, as
 * wide as the interior, standing in the channel in front of the interior.
 */
function coverSolids(
  solids: readonly Shape3D[],
  cardWidth: number,
  cardHeight: number,
  storageDepth: number,
): Shape3D[] {
  const halfSketchY = cardBoxOuterDepth(storageDepth) / 2
  const channelY = -(halfSketchY + CARD_BOX_CHANNEL_SLOT_DEPTH)
  const halfWidth = cardBoxInteriorWidth(cardWidth) / 2
  return solids.filter((solid) => {
    const bounds = boundsOf(solid)
    return (
      Math.abs(bounds.min[0]! + halfWidth) < 0.05 &&
      Math.abs(bounds.max[0]! - halfWidth) < 0.05 &&
      // The cover fills the channel in front of the interior.
      Math.abs(bounds.min[1]! - channelY) < 0.05 &&
      Math.abs(
        bounds.max[1]! -
          (channelY + CARD_BOX_CONFIGURATION.coverPlateThickness),
      ) < 0.05 &&
      // The cover stands on the floor of the box.
      Math.abs(bounds.min[2]! - CARD_BOX_CONFIGURATION.floorThickness) < 0.05 &&
      Math.abs(
        bounds.max[2]! - (CARD_BOX_CONFIGURATION.floorThickness + cardHeight),
      ) < 0.05
    )
  })
}

/**
 * The upright divider card: as wide as a divider, a plate thick and taller
 * than the card because of its tab. The label art sits on its face.
 */
function dividerCardSolids(
  solids: readonly Shape3D[],
  cardWidth: number,
  cardHeight: number,
): { body: Shape3D | undefined; label: Shape3D[] } {
  const body = solids.find((solid) => {
    const bounds = boundsOf(solid)
    return (
      Math.abs(
        bounds.max[0]! - bounds.min[0]! - cardBoxDividerWidth(cardWidth),
      ) < 0.05 &&
      Math.abs(
        bounds.max[1]! -
          bounds.min[1]! -
          GAME_BOX_CONFIGURATION.dividerPlateThickness,
      ) < 0.05 &&
      bounds.max[2]! - bounds.min[2]! > cardHeight
    )
  })
  if (!body) return { body: undefined, label: [] }
  const bounds = boundsOf(body)
  const label = solids.filter((solid) => {
    const art = boundsOf(solid)
    return (
      solid !== body &&
      art.min[0]! >= bounds.min[0]! - 0.01 &&
      art.max[0]! <= bounds.max[0]! + 0.01 &&
      art.min[2]! >= bounds.min[2]! - 0.01 &&
      art.max[2]! <= bounds.max[2]! + 0.01 &&
      // The label art is thinner than the card it sits on.
      art.max[1]! - art.min[1]! <
        GAME_BOX_CONFIGURATION.dividerPlateThickness &&
      // The art sits on the face of the card: it stands in front of it
      // (raised) or in a recess of it (flat).
      art.max[1]! >= bounds.min[1]! - 0.05 &&
      art.max[1]! <= bounds.max[1]! + 0.05
    )
  })
  return { body, label }
}

describe('game-box mini-card adapter part', () => {
  it('stands upright as one solid with the card height', () => {
    const adapter = buildGameBoxMiniCardAdapter(DEFAULT_ADAPTER)
    try {
      expect(countSolids(adapter)).toBe(1)
      const bounds = boundsOf(adapter)
      expect(bounds.min[2]!).toBeGreaterThanOrEqual(-0.001)
      expect(bounds.max[2]! - bounds.min[2]!).toBeCloseTo(
        DEFAULT_ADAPTER.cardHeight,
        3,
      )
      // The tenons reach as far out as a divider plate does, so the part is
      // as wide as one; the body itself stays narrower than the interior.
      expect(bounds.max[0]! - bounds.min[0]!).toBeCloseTo(
        cardBoxDividerWidth(DEFAULT_ADAPTER.cardWidth),
        3,
      )
      expect(
        cardBoxInteriorWidth(DEFAULT_ADAPTER.cardWidth) - 0.6,
      ).toBeLessThan(cardBoxDividerWidth(DEFAULT_ADAPTER.cardWidth))
    } finally {
      adapter.delete()
    }
  })

  it('is as thick as the stack needs it to be', () => {
    const frame = gameBoxMiniCardAdapterFrame(DEFAULT_ADAPTER)
    // The stack, the 0.2 mm clearance on both sides, the 1.6 mm front wall
    // and the 1.2 mm back wall.
    expect(frame.thickness).toBeCloseTo(
      DEFAULT_ADAPTER.stackThickness + 0.4 + 1.6 + 1.2,
      9,
    )
    expect(frame.thickness).toBeCloseTo(
      gameBoxMiniCardAdapterThickness(DEFAULT_ADAPTER.stackThickness),
      9,
    )
  })

  it('holds the stack clear of the pocket with a clearance on every side', () => {
    const frame = gameBoxMiniCardAdapterFrame(DEFAULT_ADAPTER)
    const adapter = buildGameBoxMiniCardAdapter(DEFAULT_ADAPTER)
    try {
      // The stack rests on the pocket floor and fills the small card's
      // space; its top stays 1 mm below the adapter top.
      const stack = makeBox(
        [
          -DEFAULT_ADAPTER.miniCardWidth / 2,
          frame.frontWall + 0.2,
          frame.pocketFloorZ,
        ],
        [
          DEFAULT_ADAPTER.miniCardWidth / 2,
          frame.frontWall + 0.2 + DEFAULT_ADAPTER.stackThickness,
          frame.pocketFloorZ + DEFAULT_ADAPTER.miniCardHeight,
        ],
      ) as Shape3D
      expect(volumeOf(adapter, stack), 'the stack in the pocket').toBeLessThan(
        OVERLAP_LIMIT,
      )
      stack.delete()
      const stackTop = frame.pocketFloorZ + DEFAULT_ADAPTER.miniCardHeight
      expect(stackTop).toBeCloseTo(
        DEFAULT_ADAPTER.cardHeight -
          GAME_BOX_CONFIGURATION.miniCardStackTopMargin,
        9,
      )
      // Each side of the stack keeps its clearance: the slabs beside the
      // stack, inside the pocket walls, are empty below the rim.
      const gaps = [
        {
          name: 'the left gap',
          x: span(-frame.pocketWidth / 2, -DEFAULT_ADAPTER.miniCardWidth / 2),
        },
        {
          name: 'the right gap',
          x: span(DEFAULT_ADAPTER.miniCardWidth / 2, frame.pocketWidth / 2),
        },
      ] as const
      for (const gap of gaps) {
        const probe = makeBox(
          [gap.x[0]! + 0.02, frame.frontWall + 0.2, frame.pocketFloorZ + 1],
          [gap.x[1]! - 0.02, frame.frontWall + 0.2 + 1, frame.rimZ - 1],
        ) as Shape3D
        expect(volumeOf(adapter, probe), gap.name).toBeLessThan(OVERLAP_LIMIT)
        probe.delete()
      }
      for (const gap of [
        {
          name: 'the front gap',
          y: span(frame.frontWall, frame.frontWall + 0.2),
        },
        {
          name: 'the back gap',
          y: span(
            frame.thickness - frame.backWall - 0.2,
            frame.thickness - frame.backWall,
          ),
        },
      ] as const) {
        const probe = makeBox(
          [
            -DEFAULT_ADAPTER.miniCardWidth / 2 + 0.02,
            gap.y[0]! + 0.02,
            frame.pocketFloorZ + 1,
          ],
          [
            DEFAULT_ADAPTER.miniCardWidth / 2 - 0.02,
            gap.y[1]! - 0.02,
            frame.rimZ - 1,
          ],
        ) as Shape3D
        expect(volumeOf(adapter, probe), gap.name).toBeLessThan(OVERLAP_LIMIT)
        probe.delete()
      }
    } finally {
      adapter.delete()
    }
  })

  it('keeps the dice holder walls', () => {
    const frame = gameBoxMiniCardAdapterFrame(DEFAULT_ADAPTER)
    const adapter = buildGameBoxMiniCardAdapter(DEFAULT_ADAPTER)
    try {
      // The literal wall thicknesses of the dice holder: 1.6 mm in front
      // and 1.2 mm at the back.
      expect(frame.frontWall).toBeCloseTo(1.6, 9)
      expect(frame.backWall).toBeCloseTo(1.2, 9)
      const probeY = (from: number, to: number) =>
        makeBox(
          [-frame.pocketWidth / 2 + 0.02, from, frame.pocketFloorZ + 1],
          [frame.pocketWidth / 2 - 0.02, to, frame.rimZ - 1],
        ) as Shape3D
      // The front wall is solid up to 1.6 mm, and the pocket starts there.
      expect(
        fillRatio(adapter, probeY(1.5, 1.59)),
        'the front wall',
      ).toBeCloseTo(1, 2)
      expect(
        fillRatio(adapter, probeY(1.61, 1.7)),
        'the pocket behind the front wall',
      ).toBeLessThan(0.02)
      // The back wall is solid from 1.2 mm below the back face, and the
      // pocket ends there.
      expect(
        fillRatio(
          adapter,
          probeY(frame.thickness - 1.19, frame.thickness - 1.11),
        ),
        'the back wall',
      ).toBeCloseTo(1, 2)
      expect(
        fillRatio(
          adapter,
          probeY(frame.thickness - 1.29, frame.thickness - 1.21),
        ),
        'the pocket before the back wall',
      ).toBeLessThan(0.02)
      // The side walls keep the 1.2 mm minimum, measured on the solid: a
      // slice through the pocket region, in a band that holds no tenon,
      // shows the two side walls of the pocket.
      const walls = sliceBounds(
        adapter,
        frame.pocketFloorZ + 5,
        frame.frontWall + 1,
        frame.thickness - frame.backWall - 1,
      )
      expect(walls).toHaveLength(2)
      for (const wall of walls) {
        expect(
          wall.max - wall.min,
          'the side wall of the pocket',
        ).toBeGreaterThanOrEqual(1.2)
      }
      // The pocket floor keeps the 1.2 mm minimum: the riser below the
      // pocket is solid, and the pocket above it is empty.
      const floor = makeBox(
        [
          -DEFAULT_ADAPTER.miniCardWidth / 2 + 0.02,
          frame.frontWall + 0.5,
          0.01,
        ],
        [
          DEFAULT_ADAPTER.miniCardWidth / 2 - 0.02,
          frame.frontWall + 1,
          frame.pocketFloorZ - 0.01,
        ],
      ) as Shape3D
      expect(fillRatio(adapter, floor), 'the pocket floor').toBeCloseTo(1, 2)
      const aboveFloor = makeBox(
        [
          -DEFAULT_ADAPTER.miniCardWidth / 2 + 0.02,
          frame.frontWall + 0.5,
          frame.pocketFloorZ + 0.01,
        ],
        [
          DEFAULT_ADAPTER.miniCardWidth / 2 - 0.02,
          frame.frontWall + 1,
          frame.pocketFloorZ + 1,
        ],
      ) as Shape3D
      expect(
        fillRatio(adapter, aboveFloor),
        'the pocket above the floor',
      ).toBeLessThan(0.02)
    } finally {
      adapter.delete()
    }
  })

  it('shows the top of the stack above the pocket walls', () => {
    const frame = gameBoxMiniCardAdapterFrame(DEFAULT_ADAPTER)
    const adapter = buildGameBoxMiniCardAdapter(DEFAULT_ADAPTER)
    try {
      // The pocket front and back walls stop 12 mm below the top: the band
      // across the pocket width, from the rim to the top, is empty on both
      // faces.
      expect(frame.rimZ).toBeCloseTo(
        DEFAULT_ADAPTER.cardHeight - GAME_BOX_CONFIGURATION.miniCardRimDrop,
        9,
      )
      for (const wall of [
        { name: 'the front rim', y: [0.01, frame.frontWall - 0.01] },
        {
          name: 'the back rim',
          y: [frame.thickness - frame.backWall + 0.01, frame.thickness - 0.01],
        },
      ] as const) {
        const opening = makeBox(
          [-frame.pocketWidth / 2 + 0.02, wall.y[0]!, frame.rimZ + 0.2],
          [frame.pocketWidth / 2 - 0.02, wall.y[1]!, frame.height - 0.2],
        ) as Shape3D
        expect(volumeOf(adapter, opening), wall.name).toBeLessThan(
          OVERLAP_LIMIT,
        )
        opening.delete()
        // Below the rim the wall is still there.
        const below = makeBox(
          [-frame.pocketWidth / 2 + 0.02, wall.y[0]!, frame.rimZ - 1],
          [frame.pocketWidth / 2 - 0.02, wall.y[1]!, frame.rimZ - 0.2],
        ) as Shape3D
        expect(
          volumeOf(adapter, below) / measureVolume(below),
          `${wall.name} below the rim`,
        ).toBeCloseTo(1, 2)
        below.delete()
      }
      // The exposed stack: 11 mm stand between the rim and the stack top.
      const exposed =
        DEFAULT_ADAPTER.cardHeight -
        GAME_BOX_CONFIGURATION.miniCardStackTopMargin -
        frame.rimZ
      expect(exposed).toBeCloseTo(11, 9)
    } finally {
      adapter.delete()
    }
  })

  it('carries two tenons on each side', () => {
    const frame = gameBoxMiniCardAdapterFrame(DEFAULT_ADAPTER)
    const adapter = buildGameBoxMiniCardAdapter(DEFAULT_ADAPTER)
    try {
      const bodyHalfWidth = frame.bodyWidth / 2
      const tenonOuterHalfWidth = frame.outerWidth / 2
      const centres = [
        frame.thickness / 2 -
          (Math.floor(
            (frame.thickness - GAME_BOX_CONFIGURATION.dividerPlateThickness) /
              CARD_BOX_CONFIGURATION.dividerSlotPitch,
          ) *
            CARD_BOX_CONFIGURATION.dividerSlotPitch) /
            2,
        frame.thickness / 2 +
          (Math.floor(
            (frame.thickness - GAME_BOX_CONFIGURATION.dividerPlateThickness) /
              CARD_BOX_CONFIGURATION.dividerSlotPitch,
          ) *
            CARD_BOX_CONFIGURATION.dividerSlotPitch) /
            2,
      ]
      for (const side of [1, -1] as const) {
        for (const centre of centres) {
          const band = tenonBand(
            adapter,
            bodyHalfWidth,
            tenonOuterHalfWidth,
            centre,
            frame.height,
          )
          // The tenon is a plate as thick as a divider plate.
          expect(
            band.end - band.start,
            `the tenon at ${centre} mm on the ${side} side`,
          ).toBeCloseTo(GAME_BOX_CONFIGURATION.dividerPlateThickness, 3)
          expect(
            (band.start + band.end) / 2,
            `the centre of the tenon at ${centre} mm on the ${side} side`,
          ).toBeCloseTo(centre, 3)
        }
      }
      // The tenons reach exactly as far out as a divider plate does,
      // measured on the solid: the part is as wide as the divider plate.
      expect(tenonOuterHalfWidth).toBeCloseTo(
        cardBoxDividerWidth(DEFAULT_ADAPTER.cardWidth) / 2,
        9,
      )
      const bounds = boundsOf(adapter)
      expect(bounds.max[0]!).toBeCloseTo(
        cardBoxDividerWidth(DEFAULT_ADAPTER.cardWidth) / 2,
        3,
      )
      // The tenon stops 0.075 mm short of the bottom of the 0.25 mm slot:
      // its outer face is 0.175 mm outside the inner wall face.
      expect(bounds.max[0]!).toBeCloseTo(
        cardBoxInteriorWidth(DEFAULT_ADAPTER.cardWidth) / 2 + 0.175,
        3,
      )
    } finally {
      adapter.delete()
    }
  })

  it('spreads the two tenons a whole number of slots apart', () => {
    // The contract reads the stack thickness back with a precision of
    // 0.01 mm, so the rule has to hold for the fractions too.
    const stacks: number[] = []
    for (let stackThickness = 1; stackThickness <= 60; stackThickness += 1) {
      stacks.push(stackThickness)
    }
    stacks.push(1.01, 3.55, 59.99)
    for (const stackThickness of stacks) {
      const frame = gameBoxMiniCardAdapterFrame({
        ...DEFAULT_ADAPTER,
        stackThickness,
      })
      const span =
        Math.floor(
          (frame.thickness - GAME_BOX_CONFIGURATION.dividerPlateThickness) /
            CARD_BOX_CONFIGURATION.dividerSlotPitch,
        ) * CARD_BOX_CONFIGURATION.dividerSlotPitch
      expect(
        span % CARD_BOX_CONFIGURATION.dividerSlotPitch,
        `the tenon distance of a ${stackThickness} mm stack`,
      ).toBe(0)
      // The two tenons stand in two different slots.
      expect(
        span,
        `the tenon distance of a ${stackThickness} mm stack`,
      ).toBeGreaterThanOrEqual(CARD_BOX_CONFIGURATION.dividerSlotPitch)
      // The tenons stay inside the body.
      expect(span).toBeLessThanOrEqual(frame.thickness)
      const offset = (frame.thickness - span) / 2
      expect(offset).toBeGreaterThanOrEqual(
        GAME_BOX_CONFIGURATION.dividerPlateThickness / 2 - 0.001,
      )
    }
  })

  it('refuses an adapter too thin for two slots', () => {
    expect(() =>
      buildGameBoxMiniCardAdapter({
        ...DEFAULT_ADAPTER,
        stackThickness: 0.5,
      }),
    ).toThrow('GAME_BOX_GEOMETRY_INVALID:adapter-tenon-span')
  })
})

describe('game-box mini-card adapter at its limits', () => {
  const cases: { name: string; options: AdapterOptions }[] = [
    {
      name: 'the smallest stack',
      options: { ...DEFAULT_ADAPTER, stackThickness: 1 },
    },
    {
      name: 'the largest stack',
      options: { ...DEFAULT_ADAPTER, stackThickness: 60 },
    },
    {
      name: 'the Japanese quick pick',
      options: { ...DEFAULT_ADAPTER, miniCardWidth: 59, miniCardHeight: 86 },
    },
    {
      name: 'the Mini American quick pick',
      options: { ...DEFAULT_ADAPTER, miniCardWidth: 41, miniCardHeight: 63 },
    },
    {
      name: 'the Mini Euro quick pick',
      options: { ...DEFAULT_ADAPTER, miniCardWidth: 44, miniCardHeight: 68 },
    },
    {
      // The widest small card the validator accepts: its side walls are the
      // thinnest the adapter may have.
      name: 'the widest legal small card',
      options: {
        ...DEFAULT_ADAPTER,
        miniCardWidth: DEFAULT_ADAPTER.cardWidth - 3,
      },
    },
    {
      // The tallest small card the validator accepts: its riser is the
      // thinnest the adapter may have.
      name: 'the tallest legal small card',
      options: {
        ...DEFAULT_ADAPTER,
        miniCardHeight: DEFAULT_ADAPTER.cardHeight - 3,
      },
    },
  ]

  it('keeps the walls, the floor, the clearance and the tenons at every limit', () => {
    for (const testCase of cases) {
      const { name, options } = testCase
      const frame = gameBoxMiniCardAdapterFrame(options)
      const adapter = buildGameBoxMiniCardAdapter(options)
      try {
        // The thickness follows the stack.
        expect(frame.thickness, `${name}: the thickness`).toBeCloseTo(
          options.stackThickness + 3.2,
          9,
        )
        const probeY = (from: number, to: number) =>
          makeBox(
            [-frame.pocketWidth / 2 + 0.02, from, frame.pocketFloorZ + 0.1],
            [frame.pocketWidth / 2 - 0.02, to, frame.pocketFloorZ + 1],
          ) as Shape3D
        // The front wall is solid 1.6 mm deep and the pocket starts there.
        expect(
          fillRatio(adapter, probeY(1.5, 1.59)),
          `${name}: the front wall`,
        ).toBeCloseTo(1, 2)
        expect(
          fillRatio(adapter, probeY(1.61, 1.7)),
          `${name}: the pocket behind the front wall`,
        ).toBeLessThan(0.02)
        // The back wall is solid 1.2 mm deep and the pocket ends there.
        expect(
          fillRatio(
            adapter,
            probeY(frame.thickness - 1.19, frame.thickness - 1.11),
          ),
          `${name}: the back wall`,
        ).toBeCloseTo(1, 2)
        expect(
          fillRatio(
            adapter,
            probeY(frame.thickness - 1.29, frame.thickness - 1.21),
          ),
          `${name}: the pocket before the back wall`,
        ).toBeLessThan(0.02)
        // The stack slides in with a clearance on both of its faces.
        for (const gap of [
          {
            name: 'the front gap',
            y: [
              frame.frontWall + options.stackThickness + 0.01,
              frame.frontWall + options.stackThickness + 0.19,
            ],
          },
          {
            name: 'the back gap',
            y: [
              frame.thickness - frame.backWall - 0.19,
              frame.thickness - frame.backWall - 0.01,
            ],
          },
        ] as const) {
          const probe = makeBox(
            [
              -options.miniCardWidth / 2 + 0.02,
              gap.y[0]!,
              frame.pocketFloorZ + 0.1,
            ],
            [
              options.miniCardWidth / 2 - 0.02,
              gap.y[1]!,
              frame.pocketFloorZ + 1,
            ],
          ) as Shape3D
          expect(volumeOf(adapter, probe), `${name}: ${gap.name}`).toBeLessThan(
            OVERLAP_LIMIT,
          )
          probe.delete()
        }
        // The side walls of the pocket, measured in a band that holds no
        // tenon: the clearance is 0.2 mm and the wall is at least 1.2 mm.
        const walls = sliceBounds(
          adapter,
          frame.pocketFloorZ + 0.5,
          frame.frontWall + 0.5,
          frame.thickness - frame.backWall - 0.5,
        )
        expect(walls, `${name}: the side walls of the pocket`).toHaveLength(2)
        for (const wall of walls) {
          const inner = Math.min(Math.abs(wall.min), Math.abs(wall.max))
          expect(
            inner - options.miniCardWidth / 2,
            `${name}: the clearance at the pocket`,
          ).toBeCloseTo(0.2, 3)
          expect(
            Math.abs(wall.max - wall.min),
            `${name}: the side wall of the pocket`,
          ).toBeGreaterThanOrEqual(1.2)
        }
        // The floor below the pocket is solid and the pocket above it is
        // empty: the riser carries the stack.
        const floor = makeBox(
          [-options.miniCardWidth / 2 + 0.02, frame.frontWall + 0.5, 0.01],
          [
            options.miniCardWidth / 2 - 0.02,
            frame.frontWall + 1,
            frame.pocketFloorZ - 0.01,
          ],
        ) as Shape3D
        expect(
          fillRatio(adapter, floor),
          `${name}: the riser below the pocket`,
        ).toBeCloseTo(1, 2)
        const aboveFloor = makeBox(
          [
            -options.miniCardWidth / 2 + 0.02,
            frame.frontWall + 0.5,
            frame.pocketFloorZ + 0.01,
          ],
          [
            options.miniCardWidth / 2 - 0.02,
            frame.frontWall + 1,
            frame.pocketFloorZ + 1,
          ],
        ) as Shape3D
        expect(
          fillRatio(adapter, aboveFloor),
          `${name}: the pocket above the floor`,
        ).toBeLessThan(0.02)
        // The two tenons of each side: a plate as thick as a divider plate,
        // a whole number of slots apart, reaching as far out as a divider
        // plate does.
        const span = gameBoxHolderTenonSpan(frame.thickness)
        expect(
          span % CARD_BOX_CONFIGURATION.dividerSlotPitch,
          `${name}: the tenon span`,
        ).toBe(0)
        expect(span, `${name}: the tenon span`).toBeGreaterThanOrEqual(
          CARD_BOX_CONFIGURATION.dividerSlotPitch,
        )
        const offset = (frame.thickness - span) / 2
        const centres = [offset, offset + span]
        for (const side of [1, -1] as const) {
          for (const centre of centres) {
            const band = tenonBand(
              adapter,
              frame.bodyWidth / 2,
              frame.outerWidth / 2,
              centre,
              frame.height,
            )
            expect(
              band.end - band.start,
              `${name}: the tenon at ${centre} mm on the ${side} side`,
            ).toBeCloseTo(GAME_BOX_CONFIGURATION.dividerPlateThickness, 3)
            expect(
              (band.start + band.end) / 2,
              `${name}: the centre of the tenon at ${centre} mm on the ${side} side`,
            ).toBeCloseTo(centre, 3)
          }
        }
        const bounds = boundsOf(adapter)
        expect(bounds.max[0]!, `${name}: the reach of the tenons`).toBeCloseTo(
          frame.outerWidth / 2,
          3,
        )
      } finally {
        adapter.delete()
      }
    }
  })

  it('has no material outside the body but the tenon bands', () => {
    const frame = gameBoxMiniCardAdapterFrame(DEFAULT_ADAPTER)
    const adapter = buildGameBoxMiniCardAdapter(DEFAULT_ADAPTER)
    const body = makeBox(
      [-frame.bodyWidth / 2, 0, 0],
      [frame.bodyWidth / 2, frame.thickness, frame.height],
    ) as Shape3D
    try {
      const outside = adapter.cut(body) as Shape3D
      try {
        const pieces = solidsOf(outside)
        // Only the four tenons reach past the body: no flap, no rib and no
        // other friction part.
        expect(pieces, 'the material outside the body').toHaveLength(4)
        const span = gameBoxHolderTenonSpan(frame.thickness)
        const offset = (frame.thickness - span) / 2
        const centres = [offset, offset + span]
        for (const piece of pieces) {
          const bounds = boundsOf(piece)
          const centre = (bounds.min[1]! + bounds.max[1]!) / 2
          expect(centres, `the centre of a tenon at ${centre} mm`).toContain(
            centre,
          )
          // The tenon reaches from the body out to the divider plate width.
          expect(
            Math.abs(bounds.max[0]! - bounds.min[0]!),
            'the reach of the tenon outside the body',
          ).toBeCloseTo(frame.outerWidth / 2 - frame.bodyWidth / 2, 3)
          // The tenon runs the whole height: nothing sticks out above or
          // below the part.
          expect(bounds.min[2]!, 'the bottom of the tenon').toBeCloseTo(0, 3)
          expect(bounds.max[2]!, 'the top of the tenon').toBeCloseTo(
            frame.height,
            3,
          )
          // The tenon is a plate as thick as a divider plate.
          expect(
            bounds.max[1]! - bounds.min[1]!,
            'the thickness of the tenon',
          ).toBeCloseTo(GAME_BOX_CONFIGURATION.dividerPlateThickness, 3)
        }
      } finally {
        outside.delete()
      }
    } finally {
      body.delete()
      adapter.delete()
    }
  })
})

describe('game-box mini-card adapter in the assembly', () => {
  const cardWidth = 70
  const cardHeight = 120

  it('seats the adapter on its own tenons', async () => {
    const params = moduleParameters(
      [
        { type: 'cards', cardDepth: 30 },
        { type: 'miniCard', miniCardStackThickness: 9 },
        { type: 'cards', cardDepth: 20 },
      ],
      { part: 'assembly', cardWidth, cardHeight },
    )
    const layout = gameBoxLayout(params)
    const frontWallY = cardBoxInnerFrontY(gameBoxCardBoxGeometry(params))
    const build = await buildGameBox(params)
    try {
      const solids = solidsOf(build.shape)
      const thickness = gameBoxMiniCardAdapterThickness(9)
      const adapters = adapterSolids(solids, cardWidth, thickness)
      expect(adapters).toHaveLength(1)
      const bounds = boundsOf(adapters[0]!)
      const module = layout.modules[1]
      if (!module || module.type !== 'miniCard')
        throw new Error('a miniCard module')
      // The adapter stands where the layout puts it.
      expect(bounds.min[1]!).toBeCloseTo(frontWallY + module.holderStart, 3)
      expect(bounds.max[1]! - bounds.min[1]!).toBeCloseTo(thickness, 3)
      // The installed adapter stands on the floor of the box.
      expect(bounds.min[2]!).toBeCloseTo(
        CARD_BOX_CONFIGURATION.floorThickness,
        3,
      )
      expect(bounds.max[2]!).toBeCloseTo(
        cardHeight + CARD_BOX_CONFIGURATION.floorThickness,
        3,
      )
    } finally {
      build.shape.delete()
    }
  })

  it('locks every adapter tenon into a slot', async () => {
    const params = moduleParameters(
      [
        { type: 'cards', cardDepth: 30 },
        { type: 'miniCard', miniCardStackThickness: 9 },
        { type: 'cards', cardDepth: 20 },
      ],
      { part: 'assembly', cardWidth, cardHeight },
    )
    const layout = gameBoxLayout(params)
    const frontWallY = cardBoxInnerFrontY(gameBoxCardBoxGeometry(params))
    const wallX = cardBoxInteriorWidth(cardWidth) / 2
    const build = await buildGameBox(params)
    try {
      const solids = solidsOf(build.shape)
      const adapters = adapterSolids(
        solids,
        cardWidth,
        gameBoxMiniCardAdapterThickness(9),
      )
      expect(adapters).toHaveLength(1)
      const adapter = adapters[0]!
      const module = layout.modules[1]
      if (!module || module.type !== 'miniCard')
        throw new Error('a miniCard module')
      for (const centre of module.tenonCentres) {
        const y = frontWallY + centre
        for (const side of [1, -1] as const) {
          // The tenon stands in the slot: the material between the
          // interior wall and the reach of the tenon is the tenon.
          const tenon = makeBox(
            [side * (wallX + 0.01), y - 0.4, 3],
            [side * (wallX + 0.17), y + 0.4, cardHeight],
          ) as Shape3D
          expect(
            volumeOf(adapter, tenon),
            `the tenon at ${centre} mm on the ${side} side`,
          ).toBeGreaterThan(0.1)
          tenon.delete()
          // The slot is wider than the tenon: beside the tenon the wall
          // is open, so the tenon really sits in a slot.
          const beside = makeBox(
            [side * (wallX + 0.01), y + 0.43, 3],
            [side * (wallX + 0.24), y + 0.49, cardHeight],
          ) as Shape3D
          expect(
            volumeOf(build.shape, beside),
            `the slot beside the tenon at ${centre} mm on the ${side} side`,
          ).toBeLessThan(OVERLAP_LIMIT)
          beside.delete()
        }
      }
      // The adapter does not touch the box body: the tenons stand in the
      // wall slots, the body stands in the cavity.
      const boxBody = solids.find((solid) => {
        const boxBounds = boundsOf(solid)
        return (
          boxBounds.max[0]! - boxBounds.min[0]! >
          cardBoxOuterWidth(cardWidth) - 0.05
        )
      })
      if (!boxBody) throw new Error('the box body')
      expect(volumeOf(adapter, boxBody)).toBeLessThan(OVERLAP_LIMIT)
    } finally {
      build.shape.delete()
    }
  })

  it('keeps the assembly free of overlaps with the adapter first, middle and last', async () => {
    const layouts: {
      name: string
      modules: ModuleSpec[]
      dividerCount: number
    }[] = [
      {
        name: 'the adapter first',
        modules: [
          { type: 'miniCard', miniCardStackThickness: 9 },
          { type: 'cards', cardDepth: 30 },
          { type: 'dice', diceSize: 16, diceCount: 4 },
        ],
        dividerCount: 0,
      },
      {
        name: 'the adapter in the middle',
        modules: [
          { type: 'cards', cardDepth: 30 },
          { type: 'miniCard', miniCardStackThickness: 9 },
          { type: 'dice', diceSize: 16, diceCount: 4 },
        ],
        dividerCount: 0,
      },
      {
        name: 'the adapter last',
        modules: [
          { type: 'cards', cardDepth: 30 },
          { type: 'dice', diceSize: 16, diceCount: 4 },
          { type: 'miniCard', miniCardStackThickness: 9 },
        ],
        dividerCount: 0,
      },
      {
        // The two card modules keep their boundary, so the labelled
        // divider card stands in the box next to the adapter.
        name: 'the adapter first, behind a labelled divider card',
        modules: [
          { type: 'miniCard', miniCardStackThickness: 9 },
          { type: 'cards', cardDepth: 30 },
          { type: 'cards', cardDepth: 20 },
        ],
        dividerCount: 1,
      },
      {
        name: 'the adapter in the middle, behind a labelled divider card',
        modules: [
          { type: 'cards', cardDepth: 30 },
          { type: 'cards', cardDepth: 20 },
          { type: 'miniCard', miniCardStackThickness: 9 },
          { type: 'cards', cardDepth: 15 },
        ],
        dividerCount: 1,
      },
      {
        name: 'the adapter last, behind a labelled divider card',
        modules: [
          { type: 'cards', cardDepth: 30 },
          { type: 'cards', cardDepth: 20 },
          { type: 'miniCard', miniCardStackThickness: 9 },
        ],
        dividerCount: 1,
      },
    ]
    // The labelled divider card comes in both styles: the raised art stands
    // proud of the card, the flat art sits in a recess.
    const styles = ['raised', 'flat'] as const
    for (const layout of layouts) {
      for (const style of styles) {
        const params = moduleParameters(layout.modules, {
          part: 'assembly',
          cardWidth,
          cardHeight,
          // The divider between the two card modules carries a label.
          divider1Text: 'DECKS',
          divider1Style: style,
        })
        const result = gameBoxLayout(params)
        expect(
          result.dividerCount,
          `${layout.name} (${style}): the divider count`,
        ).toBe(layout.dividerCount)
        const build = await buildGameBox(params)
        try {
          const solids = solidsOf(build.shape)
          // Every assembly carries the cover, seated in the front channel.
          expect(
            coverSolids(solids, cardWidth, cardHeight, result.storageDepth)
              .length,
            `${layout.name} (${style}): the seated cover`,
          ).toBe(1)
          if (layout.dividerCount > 0) {
            // The labelled divider card stands in the box, with its art.
            const divider = dividerCardSolids(solids, cardWidth, cardHeight)
            expect(
              divider.body,
              `${layout.name} (${style}): the divider card`,
            ).toBeDefined()
            expect(
              divider.label.length,
              `${layout.name} (${style}): the label art of the divider card`,
            ).toBeGreaterThan(0)
          }
          for (let first = 0; first < solids.length; first += 1) {
            for (let second = first + 1; second < solids.length; second += 1) {
              expect(
                volumeOf(solids[first]!, solids[second]!),
                `${layout.name} (${style}): part ${first} overlaps part ${second}`,
              ).toBeLessThan(OVERLAP_LIMIT)
            }
          }
        } finally {
          build.shape.delete()
        }
      }
    }
  })

  it('puts no divider next to the adapter', async () => {
    const params = moduleParameters(
      [
        { type: 'cards', cardDepth: 30 },
        { type: 'miniCard', miniCardStackThickness: 9 },
        { type: 'cards', cardDepth: 20 },
      ],
      { part: 'assembly', cardWidth, cardHeight, divider1Text: 'DECKS' },
    )
    const layout = gameBoxLayout(params)
    expect(layout.dividerCount).toBe(0)
    const build = await buildGameBox(params)
    try {
      // The box, the lid, the adapter and the cover: no divider card.
      const solids = solidsOf(build.shape)
      const dividers = solids.filter((solid) => {
        const bounds = boundsOf(solid)
        // A divider plate is as wide as a divider and as thin as one.
        return (
          Math.abs(
            bounds.max[0]! - bounds.min[0]! - cardBoxDividerWidth(cardWidth),
          ) < 0.05 &&
          Math.abs(
            bounds.max[1]! -
              bounds.min[1]! -
              GAME_BOX_CONFIGURATION.dividerPlateThickness,
          ) < 0.05 &&
          bounds.max[2]! - bounds.min[2]! > cardHeight
        )
      })
      expect(dividers).toHaveLength(0)
    } finally {
      build.shape.delete()
    }
  })

  it('puts a divider only between two card modules', async () => {
    const withAdapter = moduleParameters(
      [
        { type: 'cards', cardDepth: 30 },
        { type: 'miniCard', miniCardStackThickness: 9 },
        { type: 'cards', cardDepth: 20 },
      ],
      { part: 'assembly', cardWidth, cardHeight },
    )
    // The adapter breaks the pair of card modules: no divider plate and no
    // divider card.
    expect(gameBoxLayout(withAdapter).dividerCount).toBe(0)
    const withCards = moduleParameters(
      [
        { type: 'cards', cardDepth: 30 },
        { type: 'cards', cardDepth: 20 },
      ],
      { part: 'assembly', cardWidth, cardHeight },
    )
    // Two card modules side by side keep their divider.
    expect(gameBoxLayout(withCards).dividerCount).toBe(1)
  })

  it('rounds the storage depth up to a whole number of slots', async () => {
    const params = moduleParameters(
      [{ type: 'miniCard', miniCardStackThickness: 9 }],
      { part: 'assembly', cardWidth, cardHeight },
    )
    const layout = gameBoxLayout(params)
    // The adapter is 12.2 mm thick, the depth rounds up to 15 mm.
    const module = layout.modules[0]!
    if (module.type !== 'miniCard') throw new Error('a miniCard module')
    expect(module.holderThickness).toBeCloseTo(12.2, 6)
    expect(module.length).toBeCloseTo(15, 6)
    expect(layout.storageDepth).toBe(15)
    expect(layout.storageDepth % 3).toBe(0)
  })
})
