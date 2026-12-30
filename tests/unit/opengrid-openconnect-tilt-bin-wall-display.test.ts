import { describe, expect, it } from 'vitest'
import {
  OPENGRID_OPENCONNECT_TILT_BIN_ASSEMBLY_POSES,
  OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION,
  OPENGRID_OPENCONNECT_TILT_BIN_DEFAULT_PARAMETERS,
  OPENGRID_OPENCONNECT_TILT_BIN_DIRECTIONS,
  boundsForOpenGridOpenConnectTiltBin,
  openGridOpenConnectTiltBinBackplatePrintPointFor,
  openGridOpenConnectTiltBinLayoutFor,
  openGridOpenConnectTiltBinSlotOriginsFor,
  type OpenGridOpenConnectTiltBinParameters,
  type OpenGridOpenConnectTiltBinPoint3D,
} from '../../src/cad-contract/units'
import { PLAYGROUND_GRID_PITCH } from '../../src/cad-contract/scene'
import {
  getModelDefinition,
  modelDefinitions,
} from '../../src/features/cad/model-catalog'
import type { WallDisplayPlan } from '../../src/features/cad/model-catalog/types'
import {
  wallDisplayCellRangeFor,
  wallDisplayPlanFor,
  wallDisplayRotationMatrix,
  wallDisplayTranslationFor,
  wallMountPlacementFor,
  wallReadyBoundsFor,
  wallSocketAnchorFor,
  withWallDisplayRotation,
} from '../../src/features/cad/playground/wall-display'

type Point = readonly [number, number, number]

const MODEL_ID = 'opengrid-openconnect-tilt-bin'
const plan = wallDisplayPlanFor(getModelDefinition(MODEL_ID))!
type Placement = {
  cellX: number
  cellY: number
  rotation: 0 | 90 | 180 | 270
}

const PLACEMENT: Placement = { cellX: 2, cellY: -1, rotation: 0 }
const ROTATIONS = [0, 90, 180, 270] as const

function tiltBin(
  overrides: Partial<OpenGridOpenConnectTiltBinParameters> = {},
): OpenGridOpenConnectTiltBinParameters {
  return {
    ...OPENGRID_OPENCONNECT_TILT_BIN_DEFAULT_PARAMETERS,
    cols: 3,
    rows: 2,
    ...overrides,
  }
}

/** World position of a print-frame point after the wall mount. */
function mountedFor(
  parameters: OpenGridOpenConnectTiltBinParameters,
  displayPlan: WallDisplayPlan = plan,
  placement: Placement = PLACEMENT,
) {
  const mount = withWallDisplayRotation(
    wallMountPlacementFor(
      wallReadyBoundsFor(displayPlan, parameters),
      placement,
      wallSocketAnchorFor(displayPlan, parameters),
    ),
    wallDisplayRotationMatrix(displayPlan, parameters),
    wallDisplayTranslationFor(displayPlan, parameters),
  )
  return (point: Point): Point => {
    const m = mount.orientation
    const t = mount.translation
    return [
      m[0] * point[0] + m[1] * point[1] + m[2] * point[2] + t[0],
      m[3] * point[0] + m[4] * point[1] + m[5] * point[2] + t[1],
      m[6] * point[0] + m[7] * point[1] + m[8] * point[2] + t[2],
    ]
  }
}

function boundsCorners(parameters: OpenGridOpenConnectTiltBinParameters) {
  const bounds = boundsForOpenGridOpenConnectTiltBin(parameters)
  const corners: Point[] = []
  for (const x of [bounds.min[0], bounds.max[0]])
    for (const y of [bounds.min[1], bounds.max[1]])
      for (const z of [bounds.min[2], bounds.max[2]]) corners.push([x, y, z])
  return corners
}

/** A slot origin in the frame the part's mesh is built in. */
function slotPrintPointFor(
  parameters: OpenGridOpenConnectTiltBinParameters,
  origin: OpenGridOpenConnectTiltBinPoint3D,
): Point {
  // The assembly is built installed; the backplate is built printed.
  if (parameters.part !== 'backplate') return origin
  return openGridOpenConnectTiltBinBackplatePrintPointFor(
    openGridOpenConnectTiltBinLayoutFor(parameters),
    origin,
  )
}

function expectOnCellCentre(world: Point, placement: Placement = PLACEMENT) {
  const cellOffset = (value: number, anchorCell: number) =>
    value / PLAYGROUND_GRID_PITCH - anchorCell - 0.5
  for (const offset of [
    cellOffset(world[0], placement.cellX),
    cellOffset(world[2], placement.cellY),
  ]) {
    expect(Math.abs(offset - Math.round(offset))).toBeLessThan(1e-6)
  }
}

function footprintSize(parameters: OpenGridOpenConnectTiltBinParameters) {
  const ready = wallReadyBoundsFor(plan, parameters)
  return [ready.max[0] - ready.min[0], ready.max[1] - ready.min[1]]
}

describe('tilt bin wall display', () => {
  it.each(OPENGRID_OPENCONNECT_TILT_BIN_DIRECTIONS)(
    'mounts the %s backplate flush with every slot on a cell centre',
    (openConnectDirection) => {
      const parameters = tiltBin({ part: 'backplate', openConnectDirection })
      const layout = openGridOpenConnectTiltBinLayoutFor(parameters)
      const mount = mountedFor(parameters)
      for (const origin of openGridOpenConnectTiltBinSlotOriginsFor(
        parameters,
      )) {
        const world = mount(
          openGridOpenConnectTiltBinBackplatePrintPointFor(layout, origin),
        )
        expect(world[1]).toBeCloseTo(0, 6)
        expectOnCellCentre(world)
      }
      // The wall face is the part's lowest point off the board.
      const offBoard = boundsCorners(parameters).map(
        (corner) => mount(corner)[1],
      )
      expect(Math.min(...offBoard)).toBeCloseTo(0, 6)
      const [width, height] = footprintSize(parameters)
      expect(width).toBeCloseTo(layout.W, 6)
      expect(height).toBeCloseTo(layout.H, 6)
    },
  )

  it('turns the printed backplate by the direction about the wall normal only', () => {
    for (const openConnectDirection of OPENGRID_OPENCONNECT_TILT_BIN_DIRECTIONS) {
      const parameters = tiltBin({ part: 'backplate', openConnectDirection })
      const layout = openGridOpenConnectTiltBinLayoutFor(parameters)
      expect(plan.printToInstalledRotXDegrees(parameters)).toBe(0)
      expect(plan.printToInstalledRotNormalDegrees?.(parameters)).toBe(
        layout.slotRotationDegrees,
      )
    }
  })

  it.each(OPENGRID_OPENCONNECT_TILT_BIN_ASSEMBLY_POSES)(
    'registers the %s assembly slots and keeps the closed W × H occupancy',
    (assemblyPose) => {
      for (const openConnectDirection of OPENGRID_OPENCONNECT_TILT_BIN_DIRECTIONS) {
        const parameters = tiltBin({ assemblyPose, openConnectDirection })
        const mount = mountedFor(parameters)
        for (const origin of openGridOpenConnectTiltBinSlotOriginsFor(
          parameters,
        )) {
          const world = mount(origin)
          expect(world[1]).toBeCloseTo(0, 6)
          expectOnCellCentre(world)
        }
        // Occupancy is the closed W × H cell range whatever the pose.
        expect(wallDisplayCellRangeFor(plan, parameters, PLACEMENT)).toEqual({
          minCellX: PLACEMENT.cellX,
          maxCellX: PLACEMENT.cellX + parameters.cols - 1,
          minCellY: PLACEMENT.cellY,
          maxCellY: PLACEMENT.cellY + parameters.rows - 1,
        })
      }
    },
  )

  it('claims exactly cols × rows cells at every size and placement rotation', () => {
    for (const part of ['assembly', 'backplate'] as const) {
      for (const cols of [2, 3, 4]) {
        for (const rows of [2, 3]) {
          for (const rotation of ROTATIONS) {
            const parameters = tiltBin({
              part,
              cols,
              rows,
              assemblyPose: 'tilted',
            })
            const placement = { ...PLACEMENT, rotation }
            const quarterTurn = rotation === 90 || rotation === 270
            const across = quarterTurn ? rows : cols
            const up = quarterTurn ? cols : rows
            const range = wallDisplayCellRangeFor(plan, parameters, placement)
            expect(range.maxCellX - range.minCellX + 1).toBe(across)
            expect(range.maxCellY - range.minCellY + 1).toBe(up)
            const mount = mountedFor(parameters, plan, placement)
            for (const origin of openGridOpenConnectTiltBinSlotOriginsFor(
              parameters,
            )) {
              expectOnCellCentre(
                mount(slotPrintPointFor(parameters, origin)),
                placement,
              )
            }
          }
        }
      }
    }
  })

  it('seats the housing back face on the board with its open front toward the user', () => {
    for (const openConnectDirection of ['down', 'left'] as const) {
      const parameters = tiltBin({ part: 'housing', openConnectDirection })
      const layout = openGridOpenConnectTiltBinLayoutFor(parameters)
      const mount = mountedFor(parameters)
      expect(wallSocketAnchorFor(plan, parameters)).toBeNull()
      // Print frame: back face on Z = 0, +Z toward the user.
      const backFace = mount([0, layout.H / 2, 0])
      const frontFace = mount([0, layout.H / 2, layout.housingDepth])
      expect(backFace[1]).toBeCloseTo(0, 6)
      expect(frontFace[1]).toBeCloseTo(layout.housingDepth, 6)
      // Print +Y is installed up, world +Z.
      expect(mount([0, layout.H, 0])[2] - backFace[2]).toBeCloseTo(
        layout.H / 2,
        6,
      )
      const [width, height] = footprintSize(parameters)
      expect(width).toBeCloseTo(layout.W, 6)
      expect(height).toBeCloseTo(layout.H, 6)
    }
  })

  it('seats the bin rear face on the board with its open top upward', () => {
    const parameters = tiltBin({ part: 'bin' })
    const layout = openGridOpenConnectTiltBinLayoutFor(parameters)
    const mount = mountedFor(parameters)
    expect(wallSocketAnchorFor(plan, parameters)).toBeNull()
    // Bin frame: rear face on y = 0, the front at y = −D, bottom on z = 0.
    expect(mount([0, 0, 0])[1]).toBeCloseTo(0, 6)
    expect(mount([0, -layout.D, 0])[1]).toBeCloseTo(layout.D, 6)
    expect(mount([0, 0, layout.Hb])[2] - mount([0, 0, 0])[2]).toBeCloseTo(
      layout.Hb,
      6,
    )
    const [width, height] = footprintSize(parameters)
    expect(width).toBeCloseTo(layout.Wb + 2 * layout.pin.height, 6)
    expect(height).toBeCloseTo(layout.Hb, 6)
  })

  it('leaves every other wall plan without a wall-normal rotation', () => {
    const others = modelDefinitions.filter(
      (definition) => definition.wallDisplay && definition.id !== MODEL_ID,
    )
    expect(others.length).toBeGreaterThan(0)
    for (const definition of others) {
      expect(definition.wallDisplay!.printToInstalledRotNormalDegrees).toBe(
        undefined,
      )
    }
  })

  it('treats a zero wall-normal rotation exactly like an undeclared one', () => {
    const organizer = getModelDefinition('opengrid-openconnect-organizer')!
    const parameters = organizer.defaultParameters
    const withZero: WallDisplayPlan = {
      ...organizer.wallDisplay!,
      printToInstalledRotNormalDegrees: () => 0,
    }
    const expected = wallDisplayRotationMatrix(
      organizer.wallDisplay!,
      parameters,
    )
    const actual = wallDisplayRotationMatrix(withZero, parameters)
    for (let index = 0; index < 9; index++) {
      expect(actual[index]).toBeCloseTo(expected[index]!, 12)
    }
  })

  it('keeps the exported backplate in the print frame', () => {
    for (const openConnectDirection of OPENGRID_OPENCONNECT_TILT_BIN_DIRECTIONS) {
      const bounds = boundsForOpenGridOpenConnectTiltBin(
        tiltBin({ part: 'backplate', openConnectDirection }),
      )
      expect(bounds.min[2]).toBeCloseTo(0, 9)
      expect(bounds.min[1]).toBeCloseTo(
        -OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION.rail.height,
        9,
      )
    }
  })
})
