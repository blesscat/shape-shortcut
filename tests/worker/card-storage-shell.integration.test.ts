import { createRequire } from 'node:module'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeBox, measureVolume, type Shape3D } from 'replicad'
import { initialiseCadKernel } from '../../src/cad-kernel/initialise'
import { deleteShape } from '../../src/cad-kernel/lifetime/dispose'
import { countSolids } from '../../src/cad-kernel/shape-query/solids'
import {
  CARD_BOX_CHANNEL_SLOT_DEPTH,
  buildCardBoxBoxFromGeometry,
} from '../../src/cad-kernel/components/card-storage-shell/box'
import { buildCardBoxLidFromGeometry } from '../../src/cad-kernel/components/card-storage-shell/lid'
import { gameBoxGeometryOf } from '../../src/cad-kernel/components/game-box/geometry'
import {
  CARD_BOX_CONFIGURATION,
  cardBoxInteriorWidth,
  cardBoxOuterDepth,
  GAME_BOX_CONFIGURATION,
  type GameBoxParameters,
} from '../../src/cad-contract/units'

;(globalThis as typeof globalThis & { __dirname?: string }).__dirname = dirname(
  fileURLToPath(import.meta.url),
)
const require = createRequire(import.meta.url)
;(globalThis as typeof globalThis & { require?: typeof require }).require =
  require

/**
 * Focused probes of the shared card-storage shell.
 *
 * The characterisation fixture (`card-storage-shell.fixture.ts`) pins the
 * volume, the bounding box and the solid count of the shell parts. These
 * probes pin the features that make those numbers what they are: the front
 * cover channel and the side walls beside it, the divider slots and the floor
 * under them, the lid rail, the snap bumps and the lid groove that fits
 * them.
 *
 * The shell is built the way `game-box` builds it: through the game-box
 * layout, so the divider slot centres are the game-box rack and the parts
 * are the ones the game box prints.
 */

/** The card size of the shell's default. */
const CARD_WIDTH = 70
const CARD_HEIGHT = 120
/**
 * The shell's default storage depth. The game box reaches it with one cards
 * module that fills the cavity: the module clearance turns the cards into
 * the depth the slot rack is built on.
 */
const STORAGE_DEPTH = 72

/** The game-box design the shell is probed with. */
const PARAMETERS = {
  ...GAME_BOX_CONFIGURATION.defaultParameters,
  module1Type: 'cards',
  module1CardDepth: STORAGE_DEPTH - GAME_BOX_CONFIGURATION.cardsModuleClearance,
} as GameBoxParameters

/** The interior width of the shell: the card width plus the sheet allowance. */
const INTERIOR_WIDTH = cardBoxInteriorWidth(CARD_WIDTH)
/** The inner face of the side walls. */
const WALL_INNER_X = INTERIOR_WIDTH / 2
/** The outer face of the upper side walls (the wall is 1 mm thick up there). */
const UPPER_WALL_X = WALL_INNER_X + 1
/** The front face of the box body (the sketch face). */
const SKETCH_FRONT_Y = -cardBoxOuterDepth(STORAGE_DEPTH) / 2
/** The back face of the lip: the cover channel starts here. */
const LIP_INNER_Y = SKETCH_FRONT_Y - CARD_BOX_CHANNEL_SLOT_DEPTH
/** The front face of the lip: the front lip reaches 1.85 mm in front of it. */
const LIP_OUTER_Y = SKETCH_FRONT_Y - 1.85
/** The top of the 2 mm floor: the divider slots start here. */
const FLOOR_TOP_Z = CARD_BOX_CONFIGURATION.floorThickness

/** The outer face of the lid rail on the upper side wall. */
const RAIL_OUTER_X = UPPER_WALL_X + 1
/** The z of the rail base, its flat face and its top. */
const RAIL_BASE_Z = CARD_HEIGHT - 5
const RAIL_FLAT_BOTTOM_Z = CARD_HEIGHT - 4
const RAIL_FLAT_TOP_Z = CARD_HEIGHT - 2
const RAIL_TOP_Z = CARD_HEIGHT - 1
/** The outer face of a snap bump (0.9 mm beyond the upper side wall). */
const BUMP_OUTER_X = UPPER_WALL_X + 0.9
/** The z band of a snap bump. */
const BUMP_BOTTOM_Z = CARD_HEIGHT - 0.6
const BUMP_TOP_Z = CARD_HEIGHT + 1.5
/** The inner face of the lid skirt and the outer wall of its rail groove. */
const SKIRT_INNER_X = WALL_INNER_X + 1.2
const GROOVE_OUTER_X = SKIRT_INNER_X + 1

/** A probe volume small enough to sit inside a single feature. */
const PROBE_WIDTH = 0.1
/** The smallest volume a probe may report and still count as material. */
const MATERIAL_LIMIT = 0.001

/** The material volume of `shape` inside a probe box, in mm³. */
function materialIn(
  shape: Shape3D,
  min: readonly [number, number, number],
  max: readonly [number, number, number],
): number {
  const probe = makeBox([...min], [...max]) as Shape3D
  try {
    const intersection = shape.intersect(probe)
    try {
      return measureVolume(intersection)
    } finally {
      intersection.delete()
    }
  } finally {
    probe.delete()
  }
}

/** The shell parts of one game-box design, built the game-box way. */
function shellParts(parameters: GameBoxParameters): {
  box: Shape3D
  lid: Shape3D
  slotCentres: readonly number[]
} {
  const geometry = gameBoxGeometryOf(parameters)
  return {
    box: buildCardBoxBoxFromGeometry(geometry.cardBox, geometry.slotCentres),
    lid: buildCardBoxLidFromGeometry(geometry.cardBox),
    slotCentres: geometry.slotCentres,
  }
}

/**
 * The snap bump cross-section a scan probes: inboard of the 0.4 mm chamfer,
 * so a bump shows its full 2 mm width, and inside the bump's height band.
 */
const BUMP_SCAN_X0 = UPPER_WALL_X + 0.05
const BUMP_SCAN_X1 = UPPER_WALL_X + 0.45
const BUMP_SCAN_Z0 = 120
const BUMP_SCAN_Z1 = 120.9

/** The material of one side wall at the snap bump cross-section. */
function bumpMaterial(box: Shape3D, side: 1 | -1, y: number): number {
  const x0 = side === 1 ? BUMP_SCAN_X0 : -BUMP_SCAN_X1
  const x1 = side === 1 ? BUMP_SCAN_X1 : -BUMP_SCAN_X0
  return materialIn(
    box,
    [x0, y - PROBE_WIDTH, BUMP_SCAN_Z0],
    [x1, y + PROBE_WIDTH, BUMP_SCAN_Z1],
  )
}

/** How close the refined bump edges come to the real ones, in millimetres. */
const EDGE_TOLERANCE = 0.02

/**
 * The y where the bump material changes, between a position that holds
 * material and one that does not, refined by bisection. The probe window
 * blurs both edges by the same half width, so the two edges together give
 * the bump centre.
 */
function materialEdge(
  box: Shape3D,
  side: 1 | -1,
  materialY: number,
  emptyY: number,
): number {
  let material = materialY
  let empty = emptyY
  while (Math.abs(empty - material) > EDGE_TOLERANCE) {
    const middle = (material + empty) / 2
    if (bumpMaterial(box, side, middle) > 0) {
      material = middle
    } else {
      empty = middle
    }
  }
  return material
}

/**
 * The y centres of the snap bumps of one side wall, found by scanning the
 * bump cross-section for material and refining every run's edges.
 */
function snapBumpCentres(box: Shape3D, side: 1 | -1): number[] {
  const centres: number[] = []
  const limit = cardBoxOuterDepth(STORAGE_DEPTH) / 2
  let runStart: number | null = null
  for (let y = -limit; y <= limit; y += 1) {
    const hasMaterial = bumpMaterial(box, side, y) > 0
    if (hasMaterial && runStart === null) {
      runStart = y
    }
    if (!hasMaterial && runStart !== null) {
      centres.push(bumpCentre(box, side, runStart, y))
      runStart = null
    }
  }
  return centres
}

/** The centre of the bump run between two scan positions. */
function bumpCentre(
  box: Shape3D,
  side: 1 | -1,
  runStart: number,
  runEnd: number,
): number {
  const start = materialEdge(box, side, runStart, runStart - 1)
  const end = materialEdge(box, side, runEnd - 1, runEnd)
  return (start + end) / 2
}

describe('shared card-storage shell', () => {
  beforeAll(async () => {
    await initialiseCadKernel(
      require.resolve('replicad-opencascadejs/src/replicad_single.wasm'),
    )
  })

  describe('the box', () => {
    it('builds the default card size and storage depth within the documented bounds', () => {
      const parts = shellParts(PARAMETERS)
      try {
        const bounds = parts.box.boundingBox
        try {
          const corners = bounds.bounds as number[][]
          const [min, max] = corners
          expect(max[0]! - min[0]!).toBeCloseTo(76.5, 1)
          expect(max[1]! - min[1]!).toBeCloseTo(78.05, 1)
          expect(max[2]! - min[2]!).toBeCloseTo(127.4, 1)
        } finally {
          bounds.delete()
        }
        expect(countSolids(parts.box)).toBe(1)
      } finally {
        deleteShape(parts.box)
      }
    })

    it('keeps the floor intact under a front-half slot', () => {
      const parts = shellParts(PARAMETERS)
      try {
        // The front-most slot of the rack: the 1 mm groove runs from the
        // floor top upwards, so the 2 mm floor under it stays solid.
        const slot = parts.slotCentres[0]!
        const volume = materialIn(
          parts.box,
          [WALL_INNER_X + 0.05, slot - PROBE_WIDTH, 0],
          [WALL_INNER_X + 0.2, slot + PROBE_WIDTH, FLOOR_TOP_Z],
        )
        expect(volume).toBeGreaterThan(0.03)
      } finally {
        deleteShape(parts.box)
      }
    })

    it('keeps the divider slots above the floor top surface', () => {
      const parts = shellParts(PARAMETERS)
      try {
        // The rear-most slot of the rack: below the floor top the probe
        // finds the floor, above it the groove is empty.
        const slot = parts.slotCentres[parts.slotCentres.length - 1]!
        const below = materialIn(
          parts.box,
          [WALL_INNER_X + 0.05, slot - PROBE_WIDTH, 0],
          [WALL_INNER_X + 0.2, slot + PROBE_WIDTH, FLOOR_TOP_Z],
        )
        const above = materialIn(
          parts.box,
          [WALL_INNER_X + 0.05, slot - PROBE_WIDTH, FLOOR_TOP_Z],
          [WALL_INNER_X + 0.2, slot + PROBE_WIDTH, 130],
        )
        expect(below).toBeGreaterThan(0.03)
        expect(above).toBeLessThan(0.01)
      } finally {
        deleteShape(parts.box)
      }
    })

    it('keeps the side walls solid beside the cover channel', () => {
      const parts = shellParts(PARAMETERS)
      try {
        // The wall beside the cover channel: the channel is the open gap
        // between the walls, the wall itself runs on beside it.
        const volume = materialIn(
          parts.box,
          [UPPER_WALL_X + 0.65, LIP_INNER_Y + 0.35, 49.9],
          [UPPER_WALL_X + 0.85, LIP_INNER_Y + 0.55, 50.1],
        )
        expect(volume).toBeGreaterThan(MATERIAL_LIMIT)
      } finally {
        deleteShape(parts.box)
      }
    })

    it('leaves the cover channel open across the interior width', () => {
      const parts = shellParts(PARAMETERS)
      try {
        // The channel is the 0.85 mm gap between the lip and the box body.
        // It must be open over the interior width and walled beside it.
        const open = materialIn(
          parts.box,
          [0, LIP_INNER_Y + 0.05, 10],
          [WALL_INNER_X - 0.1, LIP_INNER_Y + 0.6, 100],
        )
        const walled = materialIn(
          parts.box,
          [WALL_INNER_X + 0.05, LIP_INNER_Y + 0.05, 10],
          [UPPER_WALL_X + 0.85, LIP_INNER_Y + 0.6, 100],
        )
        expect(open).toBeLessThan(MATERIAL_LIMIT)
        expect(walled).toBeGreaterThan(MATERIAL_LIMIT)
      } finally {
        deleteShape(parts.box)
      }
    })

    it('carries the lid rail with its flat face and 45 degree flanks', () => {
      const parts = shellParts(PARAMETERS)
      try {
        // The flat face of the rail spans z 116..118 and reaches x 37.25.
        const flat = materialIn(
          parts.box,
          [RAIL_OUTER_X - 0.2, 10, RAIL_FLAT_BOTTOM_Z + 0.5],
          [RAIL_OUTER_X - 0.01, 10 + PROBE_WIDTH, RAIL_FLAT_TOP_Z - 0.5],
        )
        // Above the rail there is nothing at a place without a snap bump.
        const above = materialIn(
          parts.box,
          [RAIL_OUTER_X - 0.2, 10, RAIL_TOP_Z + 0.5],
          [RAIL_OUTER_X - 0.01, 10 + PROBE_WIDTH, RAIL_TOP_Z + 1.5],
        )
        // The lower flank runs at 45 degrees: half a millimetre above the
        // base the rail only reaches x 36.75, so the outer face is empty
        // there while the flank itself is solid.
        const lowerFlank = materialIn(
          parts.box,
          [UPPER_WALL_X + 0.05, 10, RAIL_BASE_Z + 0.45],
          [UPPER_WALL_X + 0.45, 10 + PROBE_WIDTH, RAIL_BASE_Z + 0.55],
        )
        const lowerFlankOutside = materialIn(
          parts.box,
          [RAIL_OUTER_X - 0.2, 10, RAIL_BASE_Z + 0.45],
          [RAIL_OUTER_X - 0.01, 10 + PROBE_WIDTH, RAIL_BASE_Z + 0.55],
        )
        // The upper flank mirrors it: half a millimetre below the rail top
        // the rail only reaches x 36.75 again.
        const upperFlank = materialIn(
          parts.box,
          [UPPER_WALL_X + 0.05, 10, RAIL_TOP_Z - 0.6],
          [UPPER_WALL_X + 0.45, 10 + PROBE_WIDTH, RAIL_TOP_Z - 0.5],
        )
        const upperFlankOutside = materialIn(
          parts.box,
          [RAIL_OUTER_X - 0.2, 10, RAIL_TOP_Z - 0.6],
          [RAIL_OUTER_X - 0.01, 10 + PROBE_WIDTH, RAIL_TOP_Z - 0.5],
        )
        expect(flat).toBeGreaterThan(MATERIAL_LIMIT)
        expect(above).toBeLessThan(MATERIAL_LIMIT)
        expect(lowerFlank).toBeGreaterThan(MATERIAL_LIMIT)
        expect(lowerFlankOutside).toBeLessThan(MATERIAL_LIMIT)
        expect(upperFlank).toBeGreaterThan(MATERIAL_LIMIT)
        expect(upperFlankOutside).toBeLessThan(MATERIAL_LIMIT)
      } finally {
        deleteShape(parts.box)
      }
    })

    it('carries four mirrored snap bumps with a chamfered front edge', () => {
      const parts = shellParts(PARAMETERS)
      try {
        const centres = snapBumpCentres(parts.box, 1)
        const mirrored = snapBumpCentres(parts.box, -1)
        // Four bumps per side, mirrored at the same y positions.
        expect(centres).toHaveLength(4)
        expect(mirrored).toHaveLength(4)
        for (let index = 0; index < centres.length; index += 1) {
          expect(Math.abs(mirrored[index]! - centres[index]!)).toBeLessThan(0.1)
        }
        // Evenly spaced over the storage depth minus 5 mm: the span from the
        // first to the last bump is the depth minus 5 mm.
        const spacing = centres
          .slice(1)
          .map((centre, index) => centre - centres[index]!)
        for (const step of spacing) {
          expect(Math.abs(step - spacing[0]!)).toBeLessThan(0.1)
        }
        expect(
          Math.abs(centres[3]! - centres[0]! - (STORAGE_DEPTH - 5)),
        ).toBeLessThan(0.1)
        const centre = centres[0]!
        // The bump reaches 0.9 mm beyond the upper side wall and no further.
        const outer = materialIn(
          parts.box,
          [BUMP_OUTER_X - 0.1, centre - 0.3, 120],
          [BUMP_OUTER_X - 0.01, centre + 0.3, 120.9],
        )
        const beyond = materialIn(
          parts.box,
          [BUMP_OUTER_X + 0.01, centre - 0.3, 120],
          [BUMP_OUTER_X + 0.11, centre + 0.3, 120.9],
        )
        expect(outer).toBeGreaterThan(MATERIAL_LIMIT)
        expect(beyond).toBeLessThan(MATERIAL_LIMIT)
        // The bump sits in its height band.
        const below = materialIn(
          parts.box,
          [UPPER_WALL_X + 0.05, centre - 0.3, BUMP_BOTTOM_Z - 0.3],
          [UPPER_WALL_X + 0.45, centre + 0.3, BUMP_BOTTOM_Z - 0.1],
        )
        const above = materialIn(
          parts.box,
          [UPPER_WALL_X + 0.05, centre - 0.3, BUMP_TOP_Z + 0.1],
          [UPPER_WALL_X + 0.45, centre + 0.3, BUMP_TOP_Z + 0.3],
        )
        expect(below).toBeLessThan(MATERIAL_LIMIT)
        expect(above).toBeLessThan(MATERIAL_LIMIT)
        // The 0.4 mm chamfer on the outer front edge: the front corner of the
        // bump is cut away, the body behind it is whole.
        const chamfered = materialIn(
          parts.box,
          [BUMP_OUTER_X - 0.1, centre - 0.95, 120],
          [BUMP_OUTER_X - 0.01, centre - 0.75, 120.9],
        )
        const body = materialIn(
          parts.box,
          [BUMP_OUTER_X - 0.1, centre - 0.5, 120],
          [BUMP_OUTER_X - 0.01, centre + 0.5, 120.9],
        )
        expect(chamfered).toBeLessThan(MATERIAL_LIMIT)
        expect(body).toBeGreaterThan(MATERIAL_LIMIT)
      } finally {
        deleteShape(parts.box)
      }
    })
  })

  describe('the lid', () => {
    it('leaves the cover channel open under the thinned flange', () => {
      const parts = shellParts(PARAMETERS)
      try {
        for (const x of [0, WALL_INNER_X - 2]) {
          for (const z of [118, 121]) {
            // The flange is thinned over the cover width: the channel gap
            // under it is open, the flange itself is solid.
            const channel = materialIn(
              parts.lid,
              [x - 0.1, LIP_INNER_Y, z - 0.1],
              [x + 0.1, SKETCH_FRONT_Y, z + 0.1],
            )
            const flange = materialIn(
              parts.lid,
              [x - 0.1, LIP_OUTER_Y, z - 0.1],
              [x + 0.1, LIP_INNER_Y, z + 0.1],
            )
            expect(channel).toBeLessThan(0.0001)
            expect(flange).toBeGreaterThan(MATERIAL_LIMIT)
          }
        }
      } finally {
        deleteShape(parts.lid)
      }
    })

    it('cuts the lid rail groove flat through the mid band', () => {
      const parts = shellParts(PARAMETERS)
      try {
        // Inside the groove band at a place without a snap recess the
        // groove flat spans z 115.92..118.08, so this slab is empty.
        const volume = materialIn(
          parts.lid,
          [SKIRT_INNER_X + 0.05, 19.9, 116.5],
          [GROOVE_OUTER_X - 0.05, 20.1, 117.5],
        )
        expect(volume).toBeLessThan(MATERIAL_LIMIT)
      } finally {
        deleteShape(parts.lid)
      }
    })

    it('keeps the shell clearance between the box rail and the lid groove', () => {
      const parts = shellParts(PARAMETERS)
      try {
        // The rail reaches x 37.25 on its flat face; the lid groove wall
        // stands 0.2 mm further out, so the clearance band is empty.
        const rail = materialIn(
          parts.box,
          [RAIL_OUTER_X - 0.2, 10, RAIL_FLAT_BOTTOM_Z + 0.5],
          [RAIL_OUTER_X - 0.01, 10 + PROBE_WIDTH, RAIL_FLAT_TOP_Z - 0.5],
        )
        const clearance = materialIn(
          parts.lid,
          [RAIL_OUTER_X + 0.01, 10, RAIL_FLAT_BOTTOM_Z + 0.5],
          [GROOVE_OUTER_X - 0.01, 10 + PROBE_WIDTH, RAIL_FLAT_TOP_Z - 0.5],
        )
        const beyondGroove = materialIn(
          parts.lid,
          [GROOVE_OUTER_X + 0.01, 10, RAIL_FLAT_BOTTOM_Z + 0.5],
          [GROOVE_OUTER_X + 0.11, 10 + PROBE_WIDTH, RAIL_FLAT_TOP_Z - 0.5],
        )
        // The groove band reaches below the rail base (z 115) and above the
        // rail top (z 119): the skirt is whole below it and whole above it.
        const belowGroove = materialIn(
          parts.lid,
          [SKIRT_INNER_X + 0.05, 10, 114],
          [SKIRT_INNER_X + 0.15, 10 + PROBE_WIDTH, 114.8],
        )
        const insideGroove = materialIn(
          parts.lid,
          [SKIRT_INNER_X + 0.05, 10, 115.5],
          [SKIRT_INNER_X + 0.15, 10 + PROBE_WIDTH, 116],
        )
        const aboveGroove = materialIn(
          parts.lid,
          [SKIRT_INNER_X + 0.05, 10, 121.8],
          [SKIRT_INNER_X + 0.15, 10 + PROBE_WIDTH, 122.2],
        )
        expect(rail).toBeGreaterThan(MATERIAL_LIMIT)
        expect(clearance).toBeLessThan(MATERIAL_LIMIT)
        expect(beyondGroove).toBeGreaterThan(MATERIAL_LIMIT)
        expect(belowGroove).toBeGreaterThan(MATERIAL_LIMIT)
        expect(insideGroove).toBeLessThan(MATERIAL_LIMIT)
        expect(aboveGroove).toBeGreaterThan(MATERIAL_LIMIT)
      } finally {
        deleteShape(parts.box)
        deleteShape(parts.lid)
      }
    })

    it('cuts the snap recess where the box snap bump sits', () => {
      const parts = shellParts(PARAMETERS)
      try {
        const centres = snapBumpCentres(parts.box, 1)
        expect(centres).toHaveLength(4)
        for (const centre of centres) {
          // The box carries the bump, the lid has the recess cut for it.
          const bump = materialIn(
            parts.box,
            [UPPER_WALL_X + 0.25, centre - 0.4, 119.6],
            [BUMP_OUTER_X - 0.05, centre + 0.4, 121.3],
          )
          const recess = materialIn(
            parts.lid,
            [UPPER_WALL_X + 0.25, centre - 0.4, 119.6],
            [BUMP_OUTER_X - 0.05, centre + 0.4, 121.3],
          )
          expect(bump).toBeGreaterThan(MATERIAL_LIMIT)
          expect(recess).toBeLessThan(MATERIAL_LIMIT)
        }
      } finally {
        deleteShape(parts.box)
        deleteShape(parts.lid)
      }
    })
  })
})
