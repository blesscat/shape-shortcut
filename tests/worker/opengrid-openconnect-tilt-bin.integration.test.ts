import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import {
  makeBox,
  makeCompound,
  measureDistanceBetween,
  measureVolume,
  setOC,
  type Shape3D,
} from 'replicad'
import {
  boundsForOpenGridOpenConnectTiltBin,
  OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION,
  OPENGRID_OPENCONNECT_TILT_BIN_DEFAULT_PARAMETERS,
  OPENGRID_SNAP_CONFIGURATION,
  OPENGRID_STACKABLE_BOX_DEFAULT_PARAMETERS,
  openGridOpenConnectTiltBinHousingPrintPointFor,
  openGridOpenConnectTiltBinLayoutFor,
  openGridOpenConnectTiltBinPoseFor,
  openGridOpenConnectTiltBinSlotOriginsFor,
  type ModelBounds,
  type OpenGridOpenConnectTiltBinDirection,
  type OpenGridOpenConnectTiltBinParameters,
} from '../../src/cad-contract/units'
import {
  buildOpenGridOpenConnectTiltBin,
  buildOpenGridOpenConnectTiltBinInstalledParts,
} from '../../src/cad-kernel/components/opengrid-openconnect-tilt-bin/builder'
import {
  buildTiltBinInstalledHousing,
  openGridParametersForTiltBinTop,
  tiltBinHousingFacesY,
} from '../../src/cad-kernel/components/opengrid-openconnect-tilt-bin/housing'
import { prismAlongX } from '../../src/cad-kernel/components/opengrid-openconnect-tilt-bin/primitives'
import {
  inspectOpenGridOpenConnectTiltBinShapeQuality,
  scanTiltBinOverhangs,
  tiltBinSlotAssetException,
  tiltBinSolidsOf,
  type OpenGridOpenConnectTiltBinQualityReport,
} from '../../src/cad-kernel/components/opengrid-openconnect-tilt-bin/quality'
import {
  importOpenGridOpenConnectShelfLockedSlot,
  openGridOpenConnectShelfLockedSlotAssetUrl,
  placeOpenGridOpenConnectShelfLockedSlot,
} from '../../src/cad-kernel/components/opengrid-openconnect-shelf/slot'
import { openConnectWallBodyPlaceLockedSlot } from '../../src/cad-kernel/components/shared/openconnect-wall-body'
import { buildOpenGridBRep } from '../../src/cad-kernel/components/opengrid/builder'
import { buildOpenGridStackableBox } from '../../src/cad-kernel/components/opengrid-stackable-box/builder'
import {
  buildOpenGridSnap,
  importOpenGridSnapReference,
  OPENGRID_SNAP_REFERENCE_URLS,
} from '../../src/cad-kernel/components/opengrid-snap/builder'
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

const OVERLAP_LIMIT = 0.001
const BOUNDS_TOLERANCE = 0.12
// A probe passes when at most this share of its volume disagrees, so a small
// probe cannot pass vacuously.
const PROBE_RELATIVE_TOLERANCE = 0.01
// Building the snap and boxes and bisecting the board rest takes longer than
// vitest's default hook timeout under a full CAD run.
const Q4_SETUP_TIMEOUT_MS = 120_000
// Datums of the repository's desk assembly (scripts/desk-assembly): a Lite
// snap rests 0.6 mm above the board base; touching volumes below 1e-5 mm³
// are clear and above 0.01 mm³ are blocking contact.
const SNAP_SEAT_Z = 0.6
const INTEGRATED_BOX_SEAT_Z = 4
const CLEAR_VOLUME = 1e-5
const CONTACT_VOLUME = 0.01
const DIRECTIONS: readonly OpenGridOpenConnectTiltBinDirection[] = [
  'down',
  'left',
  'up',
  'right',
]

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

function parameters(
  overrides: Partial<OpenGridOpenConnectTiltBinParameters> = {},
): OpenGridOpenConnectTiltBinParameters {
  return { ...OPENGRID_OPENCONNECT_TILT_BIN_DEFAULT_PARAMETERS, ...overrides }
}

function context() {
  return { getLockedSlot: async () => lockedSlot }
}

function deleteShape(shape: { delete: () => void } | null | undefined): void {
  try {
    shape?.delete()
  } catch {
    // Cleanup must not hide the primary geometry assertion.
  }
}

function boundsOf(shape: Shape3D): ModelBounds {
  const box = shape.boundingBox
  try {
    const [min, max] = box.bounds as [
      [number, number, number],
      [number, number, number],
    ]
    return { min: [...min], max: [...max] }
  } finally {
    box.delete()
  }
}

function expectBounds(actual: ModelBounds, expected: ModelBounds): void {
  for (const axis of [0, 1, 2]) {
    expect(
      Math.abs(actual.min[axis]! - expected.min[axis]!),
    ).toBeLessThanOrEqual(BOUNDS_TOLERANCE)
    expect(
      Math.abs(actual.max[axis]! - expected.max[axis]!),
    ).toBeLessThanOrEqual(BOUNDS_TOLERANCE)
  }
}

function overlapVolume(first: Shape3D, second: Shape3D): number {
  const intersection = first.intersect(second)
  try {
    return Math.abs(measureVolume(intersection))
  } finally {
    deleteShape(intersection)
  }
}

function volumeInBox(
  shape: Shape3D,
  min: [number, number, number],
  max: [number, number, number],
): { actual: number; expected: number } {
  const probe = makeBox(min, max)
  try {
    return {
      actual: overlapVolume(shape, probe),
      expected: measureVolume(probe),
    }
  } finally {
    deleteShape(probe)
  }
}

function isSolidAt(
  shape: Shape3D,
  min: [number, number, number],
  max: [number, number, number],
): boolean {
  const { actual, expected } = volumeInBox(shape, min, max)
  return (
    expected > 0 && expected - actual <= expected * PROBE_RELATIVE_TOLERANCE
  )
}

function isEmptyAt(
  shape: Shape3D,
  min: [number, number, number],
  max: [number, number, number],
): boolean {
  const { actual, expected } = volumeInBox(shape, min, max)
  return expected > 0 && actual <= expected * PROBE_RELATIVE_TOLERANCE
}

async function qualityOf(value: OpenGridOpenConnectTiltBinParameters): Promise<{
  shape: Shape3D
  report: OpenGridOpenConnectTiltBinQualityReport
}> {
  const shape = await buildOpenGridOpenConnectTiltBin(value, context())
  const mesh = meshBRep(shape, { tolerance: 0.05, angularTolerance: 0.1 })
  const report = await inspectOpenGridOpenConnectTiltBinShapeQuality(
    shape,
    value,
    mesh,
    lockedSlot,
  )
  return { shape, report }
}

function exceptionSignature(
  report: OpenGridOpenConnectTiltBinQualityReport,
): string[] {
  return report.overhang.exceptions['slot-asset']
    .map((face) => {
      const extents = [0, 1, 2]
        .map((axis) => (face.max[axis]! - face.min[axis]!).toFixed(2))
        .sort()
        .join('x')
      return `${face.surfaceType}:${extents}:${face.minNormalZ.toFixed(3)}`
    })
    .sort()
}

// A wedge whose sloped underside has outward normal n_z = −0.9.
function downwardWedge(x: number, y: number, z: number): Shape3D {
  const rise = 4
  const run = rise / Math.tan(Math.acos(0.9))
  return prismAlongX(
    [
      [y, z],
      [y + run, z + rise],
      [y, z + rise],
    ],
    x,
    x + 4,
  )
}

describe('tilt bin backplate', () => {
  it('places an unrotated slot exactly as the shelf and organizer do', () => {
    const origin = openGridOpenConnectTiltBinSlotOriginsFor(parameters())[0]!
    const helper = openConnectWallBodyPlaceLockedSlot(lockedSlot, origin)
    const shelf = placeOpenGridOpenConnectShelfLockedSlot(lockedSlot, origin)
    try {
      expect(boundsOf(helper)).toEqual(boundsOf(shelf))
      expect(overlapVolume(helper, shelf)).toBeCloseTo(measureVolume(shelf), 6)
    } finally {
      deleteShape(helper)
      deleteShape(shelf)
    }
  })

  it.each(DIRECTIONS)(
    'keeps every %s slot cavity inside its cell and the skin',
    (openConnectDirection) => {
      const value = parameters({ part: 'backplate', openConnectDirection })
      const layout = openGridOpenConnectTiltBinLayoutFor(value)
      const plate = makeBox(
        [-layout.W / 2, 0, 0],
        [layout.W / 2, 3.2, layout.H],
      )
      try {
        for (const origin of openGridOpenConnectTiltBinSlotOriginsFor(value)) {
          const cutter = openConnectWallBodyPlaceLockedSlot(
            lockedSlot,
            origin,
            layout.slotRotationDegrees,
          )
          const cavity = cutter.intersect(plate)
          try {
            const bounds = boundsOf(cavity)
            expect(bounds.min[1]).toBeGreaterThanOrEqual(0.5 - 1e-6)
            expect(bounds.max[1]).toBeLessThanOrEqual(3.2 + 1e-6)
            // Footprint within ±13.2 mm of the cell centre (0.8 mm margin).
            for (const axis of [0, 2] as const) {
              expect(bounds.min[axis]!).toBeGreaterThanOrEqual(
                origin[axis] - 13.2 - 1e-6,
              )
              expect(bounds.max[axis]!).toBeLessThanOrEqual(
                origin[axis] + 13.2 + 1e-6,
              )
            }
          } finally {
            deleteShape(cavity)
            deleteShape(cutter)
          }
        }
      } finally {
        deleteShape(plate)
      }
    },
  )

  it('passes the gate in every direction with the same slot attitude', async () => {
    const signatures: string[][] = []
    for (const openConnectDirection of DIRECTIONS) {
      const value = parameters({ part: 'backplate', openConnectDirection })
      const { shape, report } = await qualityOf(value)
      try {
        const expected = boundsForOpenGridOpenConnectTiltBin(value)
        expect(report.failures).toEqual([])
        expect(report.solidCount).toBe(1)
        expect(report.slotCount).toBe(4)
        expect(report.skinCount).toBe(4)
        expect(Math.max(...report.slotResidualVolumes)).toBeLessThanOrEqual(
          0.01,
        )
        expect(report.overhang.offending).toEqual([])
        expect(report.overhang.exceptions['lite-cell']).toEqual([])
        // The gate registers the slot's two roofs; nothing else may join.
        expect(report.overhang.exceptions['slot-asset']).toHaveLength(
          2 * report.slotCount,
        )
        expect(Math.abs(report.bounds.min[2])).toBeLessThanOrEqual(0.02)
        expectBounds(report.bounds, expected)
        expect(
          Math.abs(report.bedArea - report.expectedBedArea),
        ).toBeLessThanOrEqual(report.expectedBedArea * 0.01)
        signatures.push(exceptionSignature(report))
      } finally {
        deleteShape(shape)
      }
    }
    for (const signature of signatures) expect(signature).toEqual(signatures[0])
  })

  it('stands a 4 × 3 plate on its long edge for a quarter-turn direction', async () => {
    const value = parameters({
      part: 'backplate',
      cols: 4,
      rows: 3,
      openConnectDirection: 'left',
    })
    const { shape, report } = await qualityOf(value)
    try {
      expect(report.failures).toEqual([])
      expect(report.slotCount).toBe(12)
      expect(Math.abs(report.bounds.min[2])).toBeLessThanOrEqual(0.02)
      expect(
        Math.abs(report.bounds.max[2] - report.bounds.min[2] - 112),
      ).toBeLessThanOrEqual(0.02)
    } finally {
      deleteShape(shape)
    }
  })

  it('raises 50° rails on the housing side only', async () => {
    const parts = await buildOpenGridOpenConnectTiltBinInstalledParts(
      parameters({ rows: 3 }),
      context(),
    )
    try {
      const bounds = boundsOf(parts.backplate)
      const flanks = parts.backplate.faces
        .flatMap((face) => {
          try {
            if (face.geomType !== 'PLANE') return []
            const normal = face.normalAt()
            try {
              return [[normal.x, normal.y, normal.z] as const]
            } finally {
              normal.delete()
            }
          } finally {
            face.delete()
          }
        })
        .filter(([x, y]) => Math.abs(x) < 1e-6 && y > 0.1 && y < 0.99)
      const sin = Math.sin((50 * Math.PI) / 180)
      const cos = Math.cos((50 * Math.PI) / 180)

      expect(bounds.min[1]).toBeCloseTo(-2.0, 6)
      expect(bounds.max[1]).toBeCloseTo(3.2, 6)
      expect(
        flanks.some(
          ([, y, z]) => Math.abs(y - sin) < 1e-6 && Math.abs(z + cos) < 1e-6,
        ),
      ).toBe(true)
      expect(
        flanks.some(
          ([, y, z]) => Math.abs(y - sin) < 1e-6 && Math.abs(z - cos) < 1e-6,
        ),
      ).toBe(true)
      // No flank sits at the forbidden 45° (|n_z| = 0.7071).
      expect(
        flanks.every(([, , z]) => Math.abs(Math.abs(z) - Math.SQRT1_2) > 0.05),
      ).toBe(true)
      for (const centerZ of [28, 56]) {
        expect(
          isSolidAt(
            parts.backplate,
            [0, -1.95, centerZ - 0.1],
            [0.2, -1.9, centerZ + 0.1],
          ),
        ).toBe(true)
      }
    } finally {
      deleteShape(parts.backplate)
      deleteShape(parts.housing)
      deleteShape(parts.bin)
    }
  })
})

describe('tilt bin housing', () => {
  it.each([
    ['opengrid-lite', 'lite-cell'],
    ['flat', null],
  ] as const)(
    'passes the gate with a %s top',
    async (topSurface, exception) => {
      const { shape, report } = await qualityOf(
        parameters({ part: 'housing', topSurface }),
      )
      try {
        expect(report.failures).toEqual([])
        expect(report.solidCount).toBe(1)
        expect(report.overhang.offending).toEqual([])
        expect(report.overhang.exceptions['slot-asset']).toEqual([])
        if (exception === null) {
          expect(report.overhang.exceptions['lite-cell']).toEqual([])
        } else {
          expect(
            report.overhang.exceptions['lite-cell'].length,
          ).toBeGreaterThan(0)
          expect(report.liteCellCount).toBe(4)
        }
      } finally {
        deleteShape(shape)
      }
    },
  )

  it('passes the gate at the largest size with a left entry', async () => {
    const value = parameters({
      part: 'housing',
      cols: 4,
      rows: 3,
      depth: 100,
      wallThickness: 3,
      clearance: 0.6,
      openConnectDirection: 'left',
    })
    const { shape, report } = await qualityOf(value)
    try {
      expect(report.failures).toEqual([])
      expect(report.liteCellCount).toBe(
        openGridOpenConnectTiltBinLayoutFor(value).lite.cellCount,
      )
    } finally {
      deleteShape(shape)
    }
  })

  it('mirrors the left housing across x = 0', async () => {
    const down = parameters()
    const left = parameters({ openConnectDirection: 'left' })
    const downHousing = await buildTiltBinInstalledHousing(
      down,
      openGridOpenConnectTiltBinLayoutFor(down),
      context(),
    )
    const leftHousing = await buildTiltBinInstalledHousing(
      left,
      openGridOpenConnectTiltBinLayoutFor(left),
      context(),
    )
    const volume = measureVolume(downHousing)
    const leftVolume = measureVolume(leftHousing)
    // mirror() consumes its input.
    const mirrored = leftHousing.mirror('YZ', [0, 0, 0])
    try {
      expect(leftVolume).toBeCloseTo(volume, 3)
      expect(overlapVolume(downHousing, mirrored)).toBeCloseTo(volume, 2)
    } finally {
      deleteShape(downHousing)
      deleteShape(mirrored)
    }
  })

  it('keeps the top wall free of a notch and the pose out of the part', async () => {
    const flat = parameters({ part: 'housing', topSurface: 'flat' })
    const closed = await buildOpenGridOpenConnectTiltBin(flat, context())
    const tilted = await buildOpenGridOpenConnectTiltBin(
      { ...flat, assemblyPose: 'tilted' },
      context(),
    )
    const layout = openGridOpenConnectTiltBinLayoutFor(flat)
    try {
      // Print frame: installed z is print y; the front edge is print z = housingDepth.
      expect(
        isSolidAt(
          closed,
          [-layout.Wi / 2, layout.H - layout.t + 0.05, layout.housingDepth - 1],
          [layout.Wi / 2, layout.H - 0.05, layout.housingDepth - 0.05],
        ),
      ).toBe(true)
      expect(boundsOf(tilted)).toEqual(boundsOf(closed))
      expect(measureVolume(tilted)).toBeCloseTo(measureVolume(closed), 6)
    } finally {
      deleteShape(closed)
      deleteShape(tilted)
    }
  })
})

describe('tilt bin bin', () => {
  it('passes the gate with no exceptions, four pins, and a scoop', async () => {
    const value = parameters({ part: 'bin' })
    const layout = openGridOpenConnectTiltBinLayoutFor(value)
    const { shape, report } = await qualityOf(value)
    try {
      expect(report.failures).toEqual([])
      expect(report.overhang.exceptions['slot-asset']).toEqual([])
      expect(report.overhang.exceptions['lite-cell']).toEqual([])
      const half = layout.Wb / 2
      const { axisHeight, thickenedWall } =
        OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION.pins
      expect(layout.pin.offsets).toEqual([
        layout.pivotOffset -
          OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION.pins.stopSpacing,
        layout.pivotOffset,
      ])
      for (const side of [1, -1]) {
        for (const offset of layout.pin.offsets) {
          // Pin core just outside the wall, and the thickened wall behind it.
          expect(
            isSolidAt(
              shape,
              [side * (half + 0.1) - 0.05, -offset - 0.1, axisHeight - 0.1],
              [side * (half + 0.1) + 0.05, -offset + 0.1, axisHeight + 0.1],
            ),
          ).toBe(true)
          const behind = half - thickenedWall + 0.05
          expect(
            isSolidAt(
              shape,
              [side * behind - 0.05, -offset - 0.1, axisHeight - 0.1],
              [side * behind + 0.05, -offset + 0.1, axisHeight + 0.1],
            ),
          ).toBe(true)
        }
      }
      expect(
        isEmptyAt(
          shape,
          [-0.5, -layout.D, layout.Hb - 2],
          [0.5, -layout.D + 1.2, layout.Hb],
        ),
      ).toBe(true)
      expect(
        isSolidAt(
          shape,
          [half - 4, -layout.D + 0.1, layout.Hb - 2],
          [half - 3, -layout.D + 1.1, layout.Hb - 0.1],
        ),
      ).toBe(true)
    } finally {
      deleteShape(shape)
    }
  })
})

describe('tilt bin quality gate', () => {
  it('records an injected n_z = −0.9 face outside the named exceptions', async () => {
    const value = parameters({ part: 'backplate' })
    const wedge = downwardWedge(-2, 10, 20)
    try {
      const scan = await scanTiltBinOverhangs(wedge, [
        tiltBinSlotAssetException(value),
      ])
      expect(scan.offending).toHaveLength(1)
      expect(scan.offending[0]!.minNormalZ).toBeCloseTo(-0.9, 6)
    } finally {
      deleteShape(wedge)
    }
  })

  it('fails a part carrying an unsupported face', async () => {
    const value = parameters({ part: 'bin' })
    const bin = await buildOpenGridOpenConnectTiltBin(value, context())
    const wedge = downwardWedge(-2, 5, 20)
    const injected = bin.fuse(wedge)
    try {
      const mesh = meshBRep(injected, {
        tolerance: 0.05,
        angularTolerance: 0.1,
      })
      const report = await inspectOpenGridOpenConnectTiltBinShapeQuality(
        injected,
        value,
        mesh,
        lockedSlot,
      )
      expect(report.passed).toBe(false)
      expect(report.failures).toContain('overhang')
      expect(
        report.overhang.offending.some(
          (face) => Math.abs(face.minNormalZ + 0.9) < 1e-6,
        ),
      ).toBe(true)
    } finally {
      deleteShape(bin)
      deleteShape(wedge)
      deleteShape(injected)
    }
  })
})

describe('tilt bin quality gate probes', () => {
  it('fails a housing whose gable relief is filled', async () => {
    const value = parameters({ part: 'housing' })
    const layout = openGridOpenConnectTiltBinLayoutFor(value)
    const faces = tiltBinHousingFacesY(layout)
    const ridgeY = faces.interiorBack - layout.groove.reliefRise
    const entryWallX = layout.entrySign * (layout.W / 2 - layout.t / 2)
    const centerZ = layout.rail.centersZ[0]!
    // Material under the first rail's ridge, inside the entry-side wall.
    const corners = [
      [entryWallX - 0.4, ridgeY + 0.05, centerZ - 0.3],
      [entryWallX + 0.4, ridgeY + 0.6, centerZ + 0.3],
    ].map((point) =>
      openGridOpenConnectTiltBinHousingPrintPointFor(
        layout,
        point as [number, number, number],
      ),
    )
    const min = [0, 1, 2].map((axis) =>
      Math.min(corners[0]![axis]!, corners[1]![axis]!),
    ) as [number, number, number]
    const max = [0, 1, 2].map((axis) =>
      Math.max(corners[0]![axis]!, corners[1]![axis]!),
    ) as [number, number, number]
    const housing = await buildOpenGridOpenConnectTiltBin(value, context())
    const fill = makeBox(min, max)
    const filled = housing.fuse(fill)
    try {
      const mesh = meshBRep(filled, { tolerance: 0.05, angularTolerance: 0.1 })
      const report = await inspectOpenGridOpenConnectTiltBinShapeQuality(
        filled,
        value,
        mesh,
        lockedSlot,
      )
      expect(report.failures).toContain('gable-relief-0')
      expect(report.failures).not.toContain('gable-relief-1')
    } finally {
      deleteShape(housing)
      deleteShape(fill)
      deleteShape(filled)
    }
  })
})

describe('tilt bin assembly', () => {
  it.each(['closed', 'slid', 'tilted'] as const)(
    'passes the gate with three clear solids in the %s pose',
    async (assemblyPose) => {
      const value = parameters({ assemblyPose })
      const { shape, report } = await qualityOf(value)
      const solids = tiltBinSolidsOf(shape)
      try {
        expect(report.failures).toEqual([])
        expect(report.solidCount).toBe(3)
        expect(report.pairwiseOverlaps).toHaveLength(3)
        for (const volume of report.pairwiseOverlaps) {
          expect(volume).toBeLessThan(OVERLAP_LIMIT)
        }
        expect(solids).toHaveLength(3)
        expectBounds(
          boundsOf(shape),
          boundsForOpenGridOpenConnectTiltBin(value),
        )
      } finally {
        solids.forEach(deleteShape)
        deleteShape(shape)
      }
    },
  )

  it('fails an assembly whose bin is pushed into the housing', async () => {
    const value = parameters({ assemblyPose: 'closed' })
    const parts = await buildOpenGridOpenConnectTiltBinInstalledParts(
      value,
      context(),
    )
    // Two millimetres sideways puts the bin's pins and wall into the housing.
    const pushed = parts.bin.translate(2, 0, 0)
    const assembly = makeCompound([
      parts.backplate,
      parts.housing,
      pushed,
    ]).asShape3D()
    try {
      const mesh = meshBRep(assembly, {
        tolerance: 0.05,
        angularTolerance: 0.1,
      })
      const report = await inspectOpenGridOpenConnectTiltBinShapeQuality(
        assembly,
        value,
        mesh,
        lockedSlot,
      )
      expect(report.passed).toBe(false)
      expect(report.failures).toContain('assembly-overlap')
    } finally {
      deleteShape(assembly)
      deleteShape(parts.backplate)
      deleteShape(parts.housing)
      deleteShape(pushed)
    }
  })

  it.each([
    { clearance: 0.15, rows: 2 },
    { clearance: 0.6, rows: 2 },
    { clearance: 0.15, rows: 3 },
    { clearance: 0.6, rows: 3 },
  ])(
    'keeps the seated rails a clearance away from their grooves: %o',
    async (overrides) => {
      const value = parameters(overrides)
      const layout = openGridOpenConnectTiltBinLayoutFor(value)
      const parts = await buildOpenGridOpenConnectTiltBinInstalledParts(
        value,
        context(),
        openGridOpenConnectTiltBinPoseFor(value, 'closed'),
      )
      try {
        for (const centerZ of layout.rail.centersZ) {
          // Mid-rail, away from the rail stop and the detents.
          const region = (): Shape3D =>
            makeBox(
              [-4, -(layout.g + layout.t + 0.5), centerZ - 5],
              [4, 0.5, centerZ + 5],
            )
          const plateRegion = region()
          const housingRegion = region()
          const plate = parts.backplate.intersect(plateRegion)
          const housing = parts.housing.intersect(housingRegion)
          try {
            const distance = measureDistanceBetween(plate, housing)
            // The layout's designed flank clearance is c.
            expect(layout.groove.flankNormalClearance).toBe(value.clearance)
            expect(distance).toBeGreaterThanOrEqual(
              layout.groove.flankNormalClearance - 0.05,
            )
          } finally {
            deleteShape(plate)
            deleteShape(housing)
            deleteShape(plateRegion)
            deleteShape(housingRegion)
          }
        }
      } finally {
        deleteShape(parts.backplate)
        deleteShape(parts.housing)
        deleteShape(parts.bin)
      }
    },
  )

  const seatedCases = [
    [2, 2],
    [4, 3],
  ].flatMap(([cols, rows]) =>
    [0.15, 0.3, 0.6].flatMap((clearance) =>
      (['down', 'left'] as const).flatMap((openConnectDirection) =>
        (['opengrid-lite', 'flat'] as const).map((topSurface) => ({
          cols: cols!,
          rows: rows!,
          clearance,
          openConnectDirection,
          topSurface,
        })),
      ),
    ),
  )

  it.each(seatedCases)(
    'seats the housing on the backplate without overlap: %o',
    async (overrides) => {
      const value = parameters(overrides)
      const layout = openGridOpenConnectTiltBinLayoutFor(value)
      const parts = await buildOpenGridOpenConnectTiltBinInstalledParts(
        value,
        context(),
        openGridOpenConnectTiltBinPoseFor(value, 'closed'),
      )
      try {
        expect(overlapVolume(parts.backplate, parts.housing)).toBeLessThan(
          OVERLAP_LIMIT,
        )
        expect(overlapVolume(parts.backplate, parts.bin)).toBeLessThan(
          OVERLAP_LIMIT,
        )
        const housing = boundsOf(parts.housing)
        expect(Math.abs(housing.min[0] + layout.W / 2)).toBeLessThanOrEqual(
          0.01,
        )
        expect(Math.abs(housing.max[0] - layout.W / 2)).toBeLessThanOrEqual(
          0.01,
        )
        expect(Math.abs(housing.max[1] + layout.g)).toBeLessThanOrEqual(0.01)
      } finally {
        deleteShape(parts.backplate)
        deleteShape(parts.housing)
        deleteShape(parts.bin)
      }
    },
  )

  it('fills each detent dimple only with the bump and air', async () => {
    const value = parameters()
    const layout = openGridOpenConnectTiltBinLayoutFor(value)
    const parts = await buildOpenGridOpenConnectTiltBinInstalledParts(
      value,
      context(),
    )
    try {
      for (const z of layout.detent.centersZ) {
        // The bump tip sits inside the dimple, the housing around it.
        const tipY = -layout.detent.bumpHeight + 0.02
        expect(
          isSolidAt(
            parts.backplate,
            [layout.detent.x - 0.05, tipY, z - 0.05],
            [layout.detent.x + 0.05, tipY + 0.01, z + 0.05],
          ),
        ).toBe(true)
        expect(
          isEmptyAt(
            parts.housing,
            [layout.detent.x - 0.05, tipY, z - 0.05],
            [layout.detent.x + 0.05, tipY + 0.01, z + 0.05],
          ),
        ).toBe(true)
      }
    } finally {
      deleteShape(parts.backplate)
      deleteShape(parts.housing)
      deleteShape(parts.bin)
    }
  })
})

describe('tilt bin Lite top with Desk items (Q4)', () => {
  let snap: Shape3D
  let directBox: Shape3D
  let integratedBox: Shape3D
  let boardRest: number

  function placedOverlap(
    base: Shape3D,
    item: Shape3D,
    x: number,
    y: number,
    z: number,
  ): number {
    const placed = item.clone().translate(x, y, z)
    try {
      return overlapVolume(base, placed)
    } finally {
      deleteShape(placed)
    }
  }

  // Lowest clear height of the direct-rest box over a base, by bisection.
  function restHeight(base: Shape3D, x: number, y: number, z0: number): number {
    let low = z0 + 0.275
    let high = z0 + 4.1
    for (let step = 0; step < 20; step += 1) {
      const middle = (low + high) / 2
      if (placedOverlap(base, directBox, x, y, middle) > CLEAR_VOLUME)
        low = middle
      else high = middle
    }
    return high
  }

  beforeAll(async () => {
    const reference = await importOpenGridSnapReference(
      new Blob([
        readFileSync(fileURLToPath(OPENGRID_SNAP_REFERENCE_URLS.Standard.Lite)),
      ]),
      'Lite',
    )
    try {
      snap = await buildOpenGridSnap(
        {
          ...OPENGRID_SNAP_CONFIGURATION.defaultParameters,
          fourCornerLocatingHoles: true,
        },
        { getOpenGridSnapReference: async () => reference },
      )
    } finally {
      deleteShape(reference)
    }
    const box = {
      ...OPENGRID_STACKABLE_BOX_DEFAULT_PARAMETERS,
      x: 2,
      y: 2,
      topRimMode: 'stacking-rail' as const,
      bottomMode: 'stacking' as const,
    }
    directBox = buildOpenGridStackableBox({ ...box, cornerSeatMode: 'none' })
    integratedBox = buildOpenGridStackableBox({
      ...box,
      cornerSeatMode: 'integrated',
    })
    const board = await buildOpenGridBRep(openGridParametersForTiltBinTop(2, 2))
    try {
      boardRest = restHeight(board, 0, 0, 0)
    } finally {
      deleteShape(board)
    }
  }, Q4_SETUP_TIMEOUT_MS)

  afterAll(() => {
    deleteShape(snap)
    deleteShape(directBox)
    deleteShape(integratedBox)
  })

  it.each([2.4, 3.0])(
    'seats a snap on every edge cell and a Grid Box on top at t = %s',
    async (wallThickness) => {
      const value = parameters({ part: 'housing', wallThickness })
      const layout = openGridOpenConnectTiltBinLayoutFor(value)
      const housing = await buildTiltBinInstalledHousing(
        value,
        layout,
        context(),
      )
      const centerY =
        tiltBinHousingFacesY(layout).back - layout.lite.cellRows * 14
      const baseZ = layout.H - 4
      try {
        expect(layout.lite.cellRows).toBe(2)
        for (const [dx, dy] of [
          [-14, -14],
          [14, -14],
          [-14, 14],
          [14, 14],
        ] as const) {
          expect(
            placedOverlap(housing, snap, dx, centerY + dy, baseZ + SNAP_SEAT_Z),
          ).toBeLessThan(CLEAR_VOLUME)
          expect(
            placedOverlap(
              housing,
              snap,
              dx,
              centerY + dy,
              baseZ + SNAP_SEAT_Z - 0.05,
            ),
          ).toBeGreaterThan(CONTACT_VOLUME)
        }
        expect(
          placedOverlap(
            housing,
            integratedBox,
            0,
            centerY,
            baseZ + INTEGRATED_BOX_SEAT_Z,
          ),
        ).toBeLessThan(CLEAR_VOLUME)
        expect(restHeight(housing, 0, centerY, baseZ) - baseZ).toBeCloseTo(
          boardRest,
          4,
        )
      } finally {
        deleteShape(housing)
      }
    },
  )
})
