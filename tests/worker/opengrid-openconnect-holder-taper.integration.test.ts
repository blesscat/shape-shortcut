import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { beforeAll, describe, expect, it } from 'vitest'
import { getOC, makeBox, measureVolume, setOC, type Shape3D } from 'replicad'
import {
  boundsForOpenGridOpenConnectHolder,
  openGridOpenConnectHolderBottomTaperFor,
  openGridOpenConnectHolderFileName,
  openGridOpenConnectHolderLayoutFor,
  openGridOpenConnectHolderTaperInsetAt,
  OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS,
  validateOpenGridOpenConnectHolderParameters,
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

const MESH_OPTIONS = { tolerance: 0.05, angularTolerance: 0.1 }
const ALL_TAPER_CHECKS = { floorOpen: true, floorRing: true }
const ALL_FRONT_OPENING_CHECKS = {
  cut: true,
  bottomMargin: true,
  sideMargins: true,
  rearRowsClosed: true,
}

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

async function build(value: OpenGridOpenConnectHolderParameters) {
  return buildOpenGridOpenConnectHolder(value, {
    getLockedSlot: async () => lockedSlot,
  })
}

async function withBuilt<Result>(
  value: OpenGridOpenConnectHolderParameters,
  check: (
    shape: Shape3D,
    quality: Awaited<
      ReturnType<typeof inspectOpenGridOpenConnectHolderShapeQuality>
    >,
  ) => Result | Promise<Result>,
): Promise<Result> {
  const shape = await build(value)
  try {
    const quality = await inspectOpenGridOpenConnectHolderShapeQuality(
      shape,
      value,
      meshBRep(shape, MESH_OPTIONS),
      lockedSlot,
    )
    return await check(shape, quality)
  } finally {
    shape.delete()
  }
}

async function volumeOf(value: OpenGridOpenConnectHolderParameters) {
  const shape = await build(value)
  try {
    return measureVolume(shape)
  } finally {
    shape.delete()
  }
}

// Volume of the shape inside an axis-aligned box.
function materialIn(
  shape: Shape3D,
  min: [number, number, number],
  max: [number, number, number],
): number {
  const probe = makeBox(min, max)
  let intersection: Shape3D | null = null
  try {
    intersection = shape.intersect(probe)
    return measureVolume(intersection)
  } finally {
    intersection?.delete()
    probe.delete()
  }
}

type Extent = { min: number[]; max: number[] }

function exactBoundsOf(wrapped: Shape3D['wrapped']): Extent {
  const oc = getOC()
  const box = new oc.Bnd_Box_1()
  try {
    oc.BRepBndLib.AddOptimal(wrapped, box, false, false)
    const low = box.CornerMin()
    const high = box.CornerMax()
    try {
      return {
        min: [low.X(), low.Y(), low.Z()],
        max: [high.X(), high.Y(), high.Z()],
      }
    } finally {
      low.delete()
      high.delete()
    }
  } finally {
    box.delete()
  }
}

/**
 * The exact extent of one compartment's opening edges on a horizontal plane:
 * every edge lying on that plane inside the compartment's envelope there
 * (plus a margin), so the body outline is left out.
 */
function openingExtentOnPlane(
  shape: Shape3D,
  center: readonly [number, number],
  envelope: { x: number; y: number },
  z: number,
): { x: number; y: number } {
  const reach = { x: envelope.x / 2 + 0.05, y: envelope.y / 2 + 0.05 }
  const union: Extent = {
    min: [Infinity, Infinity],
    max: [-Infinity, -Infinity],
  }
  for (const edge of shape.edges) {
    try {
      const bounds = exactBoundsOf(edge.wrapped)
      const onRim =
        Math.abs(bounds.min[2]! - z) < 1e-4 &&
        Math.abs(bounds.max[2]! - z) < 1e-4
      const inside = [0, 1].every(
        (axis) =>
          bounds.min[axis]! >= center[axis]! - Object.values(reach)[axis]! &&
          bounds.max[axis]! <= center[axis]! + Object.values(reach)[axis]!,
      )
      if (!onRim || !inside) continue
      for (const axis of [0, 1]) {
        union.min[axis] = Math.min(union.min[axis]!, bounds.min[axis]!)
        union.max[axis] = Math.max(union.max[axis]!, bounds.max[axis]!)
      }
    } finally {
      edge.delete()
    }
  }
  return {
    x: union.max[0]! - union.min[0]!,
    y: union.max[1]! - union.min[1]!,
  }
}

// A prismatoid with linearly varying sections: exact for these frustums.
const CORNER_PROBE_SIZE = 0.02

/**
 * Material in a small box just outside the floor or side corner of the
 * front-row compartment at +X, at height `z`: the wall the slanted front
 * fillet comes closest to. Below the floor the compartment keeps its bottom
 * outline; above it the outline follows the taper.
 */
function cornerWallMaterialAt(
  shape: Shape3D,
  value: OpenGridOpenConnectHolderParameters,
  z: number,
): { actual: number; expected: number } {
  const layout = openGridOpenConnectHolderLayoutFor(value)
  const taper = openGridOpenConnectHolderBottomTaperFor(value)!
  const outlineZ = Math.max(z + CORNER_PROBE_SIZE, value.bottomThickness)
  const inset = openGridOpenConnectHolderTaperInsetAt(
    taper,
    layout.bodyThickness,
    outlineZ,
  )
  const centers = layout.compartmentCenters
  const outerX = Math.max(...centers.map(([x]) => x))
  const frontY = Math.min(...centers.map(([, y]) => y))
  const cornerX = outerX + layout.compartmentEnvelope.x / 2 - inset.x
  const cornerY = frontY - layout.compartmentEnvelope.y / 2 + inset.y
  const size = CORNER_PROBE_SIZE
  return {
    actual: materialIn(
      shape,
      [cornerX, cornerY - size, z],
      [cornerX + size, cornerY, z + size],
    ),
    expected: size ** 3,
  }
}

function frustumVolume(
  height: number,
  areaAt: (fraction: number) => number,
): number {
  return (height / 6) * (areaAt(0) + 4 * areaAt(0.5) + areaAt(1))
}

function linear(from: number, to: number, fraction: number) {
  return from + (to - from) * fraction
}

describe('OpenGrid OpenConnect holder bottom taper', () => {
  it.each([
    [
      'rectangle',
      {},
      [4],
      (f: number) => linear(40, 32, f) * linear(25, 20, f),
    ],
    [
      'circle',
      { compartmentShape: 'circle' },
      [1],
      (f: number) => Math.PI * linear(15, 12, f) ** 2,
    ],
    [
      'ellipse',
      { compartmentShape: 'ellipse' },
      [4],
      (f: number) => Math.PI * linear(20, 16, f) * linear(12.5, 10, f),
    ],
  ] as const)(
    'keeps the %s material between the bottom and top sizes in cavity mode',
    async (_shape, overrides, sides, areaAt) => {
      const untapered = holder(overrides)
      const value = tapered(overrides)
      const untaperedVolume = await volumeOf(untapered)
      await withBuilt(value, (shape, quality) => {
        expect(quality.failures).toEqual([])
        expect(quality.solidCount).toBe(1)
        expect(quality.compartmentSideCounts).toEqual(sides)
        expect(quality.bottomTaper).toEqual({
          ...ALL_TAPER_CHECKS,
          bodyOutline: null,
        })
        // The compartment loses its prism and keeps the frustum, so the
        // material gained is the prism minus the frustum.
        const height = value.compartmentHeight
        const gained = height * areaAt(0) - frustumVolume(height, areaAt)
        expect(measureVolume(shape) - untaperedVolume).toBeCloseTo(gained, 1)
        // The outer body is not tapered: the bounds are the untapered ones.
        expect(boundsForOpenGridOpenConnectHolder(value)).toEqual(
          boundsForOpenGridOpenConnectHolder(untapered),
        )
      })
    },
  )

  it.each([
    ['cavity', {}],
    ['body', { bottomTaperMode: 'body' }],
    ['bottomless', { bottomThickness: 0 }],
    // Steep enough that the rim overrun is shortened below 0.02 mm.
    ['steep', { compartmentHeight: 1, bottomWidth: 2, bottomDepth: 1 }],
    // The major axis along Y.
    [
      'Y-major',
      {
        compartmentWidth: 25,
        compartmentDepth: 40,
        bottomWidth: 20,
        bottomDepth: 32,
      },
    ],
    // A round top whose continued section would swap its axes.
    [
      'round-topped',
      {
        compartmentWidth: 30,
        compartmentDepth: 30,
        bottomWidth: 24,
        bottomDepth: 20,
      },
    ],
  ] as const)(
    'opens a %s tapered ellipse at exactly its top size on the rim',
    async (_name, overrides) => {
      const value = tapered({ compartmentShape: 'ellipse', ...overrides })
      const layout = openGridOpenConnectHolderLayoutFor(value)
      const [center] = layout.compartmentCenters
      await withBuilt(value, (shape, quality) => {
        expect(quality.failures).toEqual([])
        const top = layout.compartmentEnvelope
        const opening = openingExtentOnPlane(
          shape,
          center!,
          top,
          layout.bodyThickness,
        )
        expect(opening.x).toBeCloseTo(top.x, 3)
        expect(opening.y).toBeCloseTo(top.y, 3)
      })
    },
  )

  it.each([
    ['cavity', {}],
    ['body', { bottomTaperMode: 'body' }],
    // Steep enough that the underside overrun is shortened below 0.02 mm.
    ['steep', { compartmentHeight: 1, bottomWidth: 2, bottomDepth: 1 }],
    // A round bottom whose continued section would swap its axes.
    ['round-bottomed', { bottomWidth: 20, bottomDepth: 20 }],
    [
      'Y-major',
      {
        compartmentWidth: 25,
        compartmentDepth: 40,
        bottomWidth: 20,
        bottomDepth: 32,
      },
    ],
  ] as const)(
    'opens a bottomless %s tapered ellipse at exactly its bottom size on the underside',
    async (_name, overrides) => {
      const value = tapered({
        compartmentShape: 'ellipse',
        bottomThickness: 0,
        ...overrides,
      })
      const layout = openGridOpenConnectHolderLayoutFor(value)
      const [center] = layout.compartmentCenters
      await withBuilt(value, (shape, quality) => {
        expect(quality.failures).toEqual([])
        const bottom = { x: value.bottomWidth, y: value.bottomDepth }
        const opening = openingExtentOnPlane(shape, center!, bottom, 0)
        expect(opening.x).toBeCloseTo(bottom.x, 3)
        expect(opening.y).toBeCloseTo(bottom.y, 3)
      })
    },
  )

  it('keeps the disabled holder identical whatever the taper values', async () => {
    const disabled = holder({
      bottomTaperMode: 'body',
      bottomWidth: 12,
      bottomDepth: 30,
    })
    expect(openGridOpenConnectHolderFileName(disabled)).toBe(
      openGridOpenConnectHolderFileName(holder()),
    )
    await withBuilt(disabled, async (shape, quality) => {
      expect(quality.failures).toEqual([])
      expect(quality.bottomTaper).toBeNull()
      expect(measureVolume(shape)).toBeCloseTo(await volumeOf(holder()), 6)
    })
  })

  it('tapers the left, right and front outer faces in body mode', async () => {
    const value = bodyTapered()
    const layout = openGridOpenConnectHolderLayoutFor(value)
    const taper = openGridOpenConnectHolderBottomTaperFor(value)!
    const cavityVolume = await volumeOf(tapered())
    await withBuilt(value, (shape, quality) => {
      expect(quality.failures).toEqual([])
      expect(quality.solidCount).toBe(1)
      expect(quality.compartmentSideCounts).toEqual([4])
      expect(quality.bottomTaper).toEqual({
        ...ALL_TAPER_CHECKS,
        bodyOutline: true,
      })
      expect(quality.printUndersideAtZero).toBe(true)
      expect(measureVolume(shape)).toBeLessThan(cavityVolume)
      const halfWidth = layout.bodyWidth / 2
      const underside = 0.05
      // Nothing outside the inset bottom outline at the underside…
      expect(
        materialIn(
          shape,
          [halfWidth - taper.bodyInset.x + 0.05, -layout.bodyDepth / 2, 0],
          [halfWidth, -layout.bodyDepth / 2 + 1, underside],
        ),
      ).toBeCloseTo(0, 4)
      expect(
        materialIn(
          shape,
          [-1, -layout.bodyDepth, 0],
          [1, -layout.bodyDepth + taper.bodyInset.y - 0.05, underside],
        ),
      ).toBeCloseTo(0, 4)
      // …while the rear face stays vertical and full width at the underside.
      expect(materialIn(shape, [-1, -0.5, 0], [1, 0, underside])).toBeCloseTo(
        2 * 0.5 * underside,
        4,
      )
      // The rim keeps the untapered outer size.
      const rim = layout.bodyThickness
      expect(
        materialIn(
          shape,
          [halfWidth - 0.6, -layout.bodyDepth / 2, rim - 0.1],
          [halfWidth - 0.1, -layout.bodyDepth / 2 + 1, rim - 0.05],
        ),
      ).toBeCloseTo(0.5 * 1 * 0.05, 4)
    })
  })

  it.each([0, 20, 45])(
    'keeps a body-tapered circle holder through a %i degree tilt',
    async (tiltAngle) => {
      const value = bodyTapered({
        compartmentShape: 'circle',
        columnCount: 2,
        tiltAngle,
      })
      await withBuilt(value, (_shape, quality) => {
        expect(quality.failures).toEqual([])
        expect(quality.solidCount).toBe(1)
        expect(quality.compartmentSideCounts).toEqual([1, 1])
        expect(quality.bottomTaper?.bodyOutline).toBe(true)
        expect(quality.minimumSlotSkin).toBeGreaterThanOrEqual(0.5)
      })
    },
  )

  it.each(['cavity', 'body'] as const)(
    'opens a bottomless %s-tapered holder through its bottom size',
    async (bottomTaperMode) => {
      const value = tapered({ bottomTaperMode, bottomThickness: 0 })
      const [[x, y]] =
        openGridOpenConnectHolderLayoutFor(value).compartmentCenters
      await withBuilt(value, (shape, quality) => {
        expect(quality.failures).toEqual([])
        expect(quality.compartmentFloorCount).toBe(0)
        // Open just inside the bottom size at the underside, solid just
        // outside it.
        expect(
          materialIn(shape, [x + 15.5, y - 1, 0], [x + 15.9, y + 1, 0.05]),
        ).toBeCloseTo(0, 5)
        expect(
          materialIn(shape, [x + 16.1, y - 1, 0], [x + 16.5, y + 1, 0.05]),
        ).toBeCloseTo(0.4 * 2 * 0.05, 5)
      })
    },
  )

  it.each(['cavity', 'body'] as const)(
    'cuts the front opening through a %s-tapered front wall',
    async (bottomTaperMode) => {
      const value = tapered({ bottomTaperMode, frontOpeningEnabled: true })
      await withBuilt(value, (_shape, quality) => {
        expect(quality.failures).toEqual([])
        expect(quality.frontOpening).toEqual(ALL_FRONT_OPENING_CHECKS)
      })
    },
  )

  it('opens a tapered ellipse front row of a tilted 3 x 2 holder', async () => {
    const value = tapered({
      compartmentShape: 'ellipse',
      columnCount: 3,
      rowCount: 2,
      compartmentWidth: 20,
      compartmentDepth: 16,
      compartmentHeight: 20,
      bottomWidth: 14,
      bottomDepth: 10,
      tiltAngle: 20,
      frontOpeningEnabled: true,
      frontOpeningWidth: 30,
      frontOpeningBottomMargin: 5,
    })
    await withBuilt(value, (_shape, quality) => {
      expect(quality.failures).toEqual([])
      expect(quality.compartmentCount).toBe(6)
      expect(quality.frontOpening).toEqual(ALL_FRONT_OPENING_CHECKS)
    })
  })

  it('expects three sides of a tapered rectangle the opening spans at its bottom', async () => {
    const value = tapered({
      columnCount: 3,
      rowCount: 2,
      compartmentWidth: 20,
      compartmentDepth: 16,
      compartmentHeight: 20,
      bottomWidth: 4,
      bottomDepth: 2,
      frontOpeningEnabled: true,
      frontOpeningWidth: 30,
      frontOpeningBottomMargin: 2,
    })
    await withBuilt(value, (_shape, quality) => {
      expect(quality.failures).toEqual([])
      // Only the middle front-row compartment narrows inside the cut.
      expect(quality.compartmentSideCounts).toEqual([4, 4, 3, 4, 4, 4])
    })
  })

  it('accepts the steepest body taper and the widest cavity taper', async () => {
    // A 1 mm radius, so the slanted fillets clear the thinner underside
    // walls of a near-30 degree taper on both axes.
    const steepBody = bodyTapered({
      compartmentHeight: 20,
      frontCornerRadius: 1,
      bottomWidth: 17,
      bottomDepth: 2,
    })
    const steepCavity = tapered({
      compartmentHeight: 10,
      bottomWidth: 2,
      bottomDepth: 1,
    })
    for (const value of [steepBody, steepCavity]) {
      await withBuilt(value, (_shape, quality) => {
        expect(quality.failures).toEqual([])
      })
    }
  })

  it.each([
    // The slanted outer front face faces down, so it is never a side.
    [
      'a bottomless body taper with a front opening',
      bodyTapered({ bottomThickness: 0, frontOpeningEnabled: true }),
    ],
    // The margin probe stays on the narrowed front face near the underside.
    [
      'a wide opening high on a body taper',
      bodyTapered({
        bottomWidth: 20,
        bottomDepth: 20,
        frontOpeningEnabled: true,
        frontOpeningWidth: 30,
        frontOpeningBottomMargin: 30,
      }),
    ],
    // The outer floor-ring probe stays clear of a large front fillet.
    [
      'a shallow body taper with a large front radius',
      bodyTapered({
        compartmentDepth: 4,
        frontCornerRadius: 3.8,
        bottomDepth: 3.8,
      }),
    ],
    [
      'a shallow cavity taper with a large front radius',
      tapered({
        compartmentDepth: 2,
        frontCornerRadius: 4,
        bottomWidth: 39.8,
        bottomDepth: 2,
      }),
    ],
    // The inner floor-ring probe fits a thin ellipse's narrow end.
    [
      'an elongated tapered ellipse',
      tapered({
        compartmentShape: 'ellipse',
        compartmentDepth: 1,
        bottomWidth: 20,
        bottomDepth: 1,
      }),
    ],
    // Just inside the slanted-fillet radius limits.
    [
      'a body taper at the slanted front radius limit',
      bodyTapered({
        compartmentWidth: 26,
        compartmentHeight: 20,
        frontCornerRadius: 2.98,
        bottomWidth: 7.8,
        bottomDepth: 25,
      }),
    ],
    [
      'a body taper near 30 degrees on both axes',
      bodyTapered({
        compartmentWidth: 20,
        compartmentDepth: 20,
        compartmentHeight: 10,
        frontCornerRadius: 4.09,
        bottomWidth: 8.92,
        bottomDepth: 8.92,
        frontOpeningEnabled: true,
        frontOpeningWidth: 6,
        frontOpeningBottomMargin: 3,
      }),
    ],
  ] as const)('passes the gate on %s', async (_name, value) => {
    expect(validateOpenGridOpenConnectHolderParameters(value).valid).toBe(true)
    await withBuilt(value, (_shape, quality) => {
      expect(quality.failures).toEqual([])
    })
  })

  // Each case is 0.2 mm under its corner limit, so a small box just outside
  // the compartment corner stays clear of the fillet if the limit is right.
  it.each([
    // X taper only, floored: the underside walls bind (limit 2.99 mm).
    [
      'an X-only floored taper',
      bodyTapered({
        compartmentWidth: 26,
        compartmentHeight: 20,
        frontCornerRadius: 2.78,
        bottomWidth: 7.8,
        bottomDepth: 25,
      }),
    ],
    // X taper only, bottomless: the thinned side wall binds (limit 3.82 mm).
    [
      'an X-only bottomless taper',
      bodyTapered({
        compartmentHeight: 20,
        bottomThickness: 0,
        frontCornerRadius: 3.62,
        bottomWidth: 17.2,
        bottomDepth: 25,
      }),
    ],
    // Both axes at a 0.5 slope with thin walls on both sides of the corner
    // (limit 1.83 mm).
    [
      'a two-axis taper with thin walls',
      bodyTapered({
        compartmentWidth: 26,
        compartmentDepth: 26,
        compartmentHeight: 12,
        frontCornerRadius: 1.63,
        bottomWidth: 14,
        bottomDepth: 14,
      }),
    ],
    // Both axes near 30 degrees with a wide side wall, at the Phase 1
    // 4.097 mm cap (corner limit 5.04 mm).
    [
      'a two-axis taper',
      bodyTapered({
        compartmentWidth: 20,
        compartmentDepth: 20,
        compartmentHeight: 10,
        frontCornerRadius: 4.09,
        bottomWidth: 8.92,
        bottomDepth: 8.92,
      }),
    ],
  ] as const)(
    'keeps the wall at the front-row compartment corner for %s near the radius limit',
    async (_name, value) => {
      expect(validateOpenGridOpenConnectHolderParameters(value).valid).toBe(
        true,
      )
      const layout = openGridOpenConnectHolderLayoutFor(value)
      await withBuilt(value, (shape) => {
        for (const z of [0.02, layout.bodyThickness / 2]) {
          const { actual, expected } = cornerWallMaterialAt(shape, value, z)
          expect(actual).toBeCloseTo(expected, 9)
        }
      })
    },
  )

  async function gateFailureFor(
    built: OpenGridOpenConnectHolderParameters,
    expected: OpenGridOpenConnectHolderParameters,
  ): Promise<string> {
    const shape = await build(built)
    try {
      await assertOpenGridOpenConnectHolderShapeQuality(
        shape,
        expected,
        meshBRep(shape, MESH_OPTIONS),
        lockedSlot,
      )
      return 'passed'
    } catch (error) {
      return (error as Error).message
    } finally {
      shape.delete()
    }
  }

  it.each([
    ['a missing taper', holder(), tapered(), /bottom-taper-floor-ring/],
    [
      'a smaller bottom',
      tapered({ bottomWidth: 24, bottomDepth: 16 }),
      tapered(),
      /bottom-taper-floor-open/,
    ],
    [
      'a larger bottom',
      tapered({ bottomWidth: 36, bottomDepth: 22 }),
      tapered(),
      /bottom-taper-floor-ring/,
    ],
    [
      'an untapered outer body',
      tapered(),
      bodyTapered(),
      /bottom-taper-body-outline/,
    ],
  ] as const)(
    'fails the gate on %s',
    async (_name, built, expected, failure) => {
      const message = await gateFailureFor(built, expected)
      expect(message).toMatch(/^OPENGRID_OPENCONNECT_HOLDER_QUALITY_FAILED:/)
      expect(message).toMatch(failure)
    },
  )
})
