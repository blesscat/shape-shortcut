import { describe, expect, it } from 'vitest'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import {
  OPENGRID_OPENCONNECT_TILT_BIN_ASSEMBLY_POSES,
  OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION,
  OPENGRID_OPENCONNECT_TILT_BIN_DEFAULT_PARAMETERS,
  OPENGRID_OPENCONNECT_TILT_BIN_DIRECTIONS,
  OPENGRID_OPENCONNECT_TILT_BIN_PARTS,
  OPENGRID_OPENCONNECT_TILT_BIN_TOP_SURFACES,
  boundsForOpenGridOpenConnectTiltBin,
  openGridOpenConnectTiltBinLayoutFor,
  type OpenGridOpenConnectTiltBinParameters,
} from '../../src/cad-contract/units'
import type { MeshSnapshot } from '../../src/cad-contract/messages'
import { createSimplifiedMesh } from '../../src/features/cad/progressive-preview/geometry'
import { createViewportBaseGeometry } from '../../src/features/cad/viewport/base-geometry'

const MODEL_ID = 'opengrid-openconnect-tilt-bin'
const BOUNDS_TOLERANCE = 1
const configuration = OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION

type Vector = readonly [number, number, number]

function tiltBin(
  overrides: Partial<OpenGridOpenConnectTiltBinParameters> = {},
): OpenGridOpenConnectTiltBinParameters {
  return { ...OPENGRID_OPENCONNECT_TILT_BIN_DEFAULT_PARAMETERS, ...overrides }
}

function previewFor(parameters: OpenGridOpenConnectTiltBinParameters) {
  const mesh = createSimplifiedMesh(MODEL_ID, parameters)
  if (!mesh) throw new Error('PREVIEW_MISSING')
  return mesh
}

/** Distances along the ray at which it crosses the preview surface. */
function hits(snapshot: MeshSnapshot, origin: Vector, direction: Vector) {
  const geometry = createViewportBaseGeometry(snapshot)
  const material = new MeshBasicMaterial({ side: DoubleSide })
  try {
    const object = new Mesh(geometry, material)
    object.updateMatrixWorld()
    return new Raycaster(
      new Vector3(...origin),
      new Vector3(...direction).normalize(),
    )
      .intersectObject(object)
      .map((hit) => hit.point)
  } finally {
    geometry.dispose()
    material.dispose()
  }
}

/** Z of the highest surface below a point, or null when the ray misses. */
function topZAt(snapshot: MeshSnapshot, x: number, y: number): number | null {
  const found = hits(snapshot, [x, y, snapshot.bounds.max[2] + 10], [0, 0, -1])
  if (found.length === 0) return null
  return Math.max(...found.map((point) => point.z))
}

/** X where a ray along +X at print height `z`, row `y` crosses the surface. */
function backWallCrossingsX(snapshot: MeshSnapshot, z: number, y: number) {
  const start = snapshot.bounds.min[0] - 10
  return hits(snapshot, [start, y, z], [1, 0, 0])
    .map((point) => Math.round(point.x * 1e4) / 1e4 + 0)
    .sort((a, b) => a - b)
}

function expectBoundsNear(
  snapshot: MeshSnapshot,
  parameters: OpenGridOpenConnectTiltBinParameters,
) {
  const expected = boundsForOpenGridOpenConnectTiltBin(parameters)
  for (let axis = 0; axis < 3; axis++) {
    expect(
      Math.abs(snapshot.bounds.min[axis] - expected.min[axis]),
    ).toBeLessThanOrEqual(BOUNDS_TOLERANCE)
    expect(
      Math.abs(snapshot.bounds.max[axis] - expected.max[axis]),
    ).toBeLessThanOrEqual(BOUNDS_TOLERANCE)
  }
}

describe('tilt bin progressive preview', () => {
  it('stays within 1 mm of the exact bounds for every part, pose and option', () => {
    for (const part of OPENGRID_OPENCONNECT_TILT_BIN_PARTS) {
      for (const assemblyPose of OPENGRID_OPENCONNECT_TILT_BIN_ASSEMBLY_POSES) {
        for (const topSurface of OPENGRID_OPENCONNECT_TILT_BIN_TOP_SURFACES) {
          for (const openConnectDirection of OPENGRID_OPENCONNECT_TILT_BIN_DIRECTIONS) {
            for (const size of [
              { cols: 2, rows: 2, depth: 40 },
              { cols: 4, rows: 3, depth: 100 },
            ]) {
              const parameters = tiltBin({
                part,
                assemblyPose,
                topSurface,
                openConnectDirection,
                ...size,
              })
              expectBoundsNear(previewFor(parameters), parameters)
            }
          }
        }
      }
    }
  })

  it('stands the backplate on the edge its direction prints on', () => {
    const layout = openGridOpenConnectTiltBinLayoutFor(tiltBin({ cols: 3 }))
    for (const openConnectDirection of OPENGRID_OPENCONNECT_TILT_BIN_DIRECTIONS) {
      const mesh = previewFor(
        tiltBin({ part: 'backplate', cols: 3, openConnectDirection }),
      )
      const quarterTurn =
        openConnectDirection === 'left' || openConnectDirection === 'right'
      expect(mesh.bounds.min[2]).toBeCloseTo(0, 4)
      expect(mesh.bounds.max[2]).toBeCloseTo(
        quarterTurn ? layout.W : layout.H,
        6,
      )
      expect(mesh.bounds.max[0] - mesh.bounds.min[0]).toBeCloseTo(
        quarterTurn ? layout.H : layout.W,
        6,
      )
    }
  })

  it('shows raised rails on the housing side of the plate, one per rail centre', () => {
    for (const rows of [2, 3]) {
      const parameters = tiltBin({ part: 'backplate', rows })
      const layout = openGridOpenConnectTiltBinLayoutFor(parameters)
      const mesh = previewFor(parameters)
      const firstHitY = (z: number) =>
        Math.min(...hits(mesh, [0, -20, z], [0, 1, 0]).map((point) => point.y))
      for (const centerZ of layout.rail.centersZ) {
        expect(firstHitY(centerZ)).toBeCloseTo(-configuration.rail.height, 4)
      }
      // Between the rails and the plate edge the ray meets the bare plate.
      expect(firstHitY(layout.detent.centersZ[0]!)).toBeCloseTo(0, 4)
    }
  })

  it('leaves the housing cavity open toward the user and cuts the groove stripe', () => {
    const parameters = tiltBin({ part: 'housing', topSurface: 'flat' })
    const layout = openGridOpenConnectTiltBinLayoutFor(parameters)
    const mesh = previewFor(parameters)
    // Print frame: back face on Z = 0, the open front on top.
    expect(mesh.bounds.max[2]).toBeCloseTo(layout.housingDepth, 4)
    expect(topZAt(mesh, 0, layout.H / 2 + 10)).toBeCloseTo(layout.t, 4)
    // The groove runs through the back wall from the open entry edge to the
    // blind end, so inside the wall only the stop-side strip remains.
    const railZ = layout.rail.centersZ[0]!
    expect(backWallCrossingsX(mesh, layout.t / 2, railZ)).toEqual(
      [-layout.entrySign * (layout.W / 2), layout.rail.stopX].sort(
        (a, b) => a - b,
      ),
    )
    expect(backWallCrossingsX(mesh, layout.t / 2, layout.H / 2 + 10)).toEqual([
      -layout.W / 2,
      layout.W / 2,
    ])
  })

  it('mirrors the groove stripe for the left direction', () => {
    const layout = openGridOpenConnectTiltBinLayoutFor(tiltBin())
    const railZ = layout.rail.centersZ[0]!
    const stripFor = (openConnectDirection: 'down' | 'left') =>
      backWallCrossingsX(
        previewFor(tiltBin({ part: 'housing', openConnectDirection })),
        layout.t / 2,
        railZ,
      )
    expect(stripFor('down')).toEqual([-layout.W / 2, -layout.W / 2 + layout.t])
    expect(stripFor('left')).toEqual([layout.W / 2 - layout.t, layout.W / 2])
  })

  it('opens one Lite cell per back-aligned grid cell and keeps the flat top solid', () => {
    for (const depth of [40, 60, 100]) {
      const lite = tiltBin({ depth })
      const layout = openGridOpenConnectTiltBinLayoutFor(lite)
      const liteMesh = previewFor(lite)
      const flatMesh = previewFor({ ...lite, topSurface: 'flat' })
      const flatLayout = openGridOpenConnectTiltBinLayoutFor({
        ...lite,
        topSurface: 'flat',
      })
      const pitch = configuration.gridPitch
      let openCells = 0
      for (let row = 0; row < layout.lite.cellRows; row++) {
        for (let column = 0; column < lite.cols; column++) {
          const x = -layout.W / 2 + (column + 0.5) * pitch
          const y = -layout.g - (row + 0.5) * pitch
          if (
            (topZAt(liteMesh, x, y) ?? 0) <
            layout.H - configuration.liteTopThickness
          )
            openCells += 1
          expect(topZAt(flatMesh, x, y)).toBeCloseTo(flatLayout.H, 4)
        }
      }
      expect(openCells).toBe(layout.lite.cellCount)
      // The strip in front of the cells is solid.
      const stripY =
        -layout.g - layout.housingDepth + layout.lite.frontStrip / 2
      expect(topZAt(liteMesh, 0, stripY)).toBeCloseTo(layout.H, 4)
    }
  })

  it('shows the bin open with the scoop notch and the rear relief ramp', () => {
    const parameters = tiltBin({ part: 'bin' })
    const layout = openGridOpenConnectTiltBinLayoutFor(parameters)
    const mesh = previewFor(parameters)
    const wall = configuration.bin.wallThickness
    expect(mesh.bounds.min[2]).toBeCloseTo(0, 4)
    expect(mesh.bounds.max[2]).toBeCloseTo(layout.Hb, 4)
    expect(topZAt(mesh, 0, -layout.D / 2)).toBeCloseTo(
      configuration.bin.floorThickness,
      4,
    )
    const frontWallY = -layout.D + wall / 2
    const scoopBottom = topZAt(mesh, 0.5, frontWallY)!
    expect(scoopBottom).toBeGreaterThan(
      layout.Hb - configuration.bin.scoopRadius - 0.1,
    )
    expect(scoopBottom).toBeLessThan(
      layout.Hb - configuration.bin.scoopRadius + 1,
    )
    expect(topZAt(mesh, layout.Wb / 2 - wall - 2, frontWallY)).toBeCloseTo(
      layout.Hb,
      4,
    )
    const sideWallX = layout.Wb / 2 - wall / 2
    const ramp = configuration.bin.rearRelief
    expect(topZAt(mesh, sideWallX, -0.01)).toBeCloseTo(layout.Hb - ramp.drop, 1)
    expect(topZAt(mesh, sideWallX, -ramp.length - 1)).toBeCloseTo(layout.Hb, 4)
  })

  it('translates the bin by the slide travel and tilts it nose-down', () => {
    const closed = tiltBin({ assemblyPose: 'closed' })
    const layout = openGridOpenConnectTiltBinLayoutFor(closed)
    const closedMesh = previewFor(closed)
    const slidMesh = previewFor({ ...closed, assemblyPose: 'slid' })
    const tiltedMesh = previewFor({ ...closed, assemblyPose: 'tilted' })
    expect(slidMesh.bounds.min[1]).toBeCloseTo(
      closedMesh.bounds.min[1] - layout.slideTravel,
      4,
    )
    // In front of the housing only the slid bin is there, floor at its gap.
    const outsideY = -layout.g - layout.housingDepth - layout.slideTravel / 2
    expect(topZAt(closedMesh, 0, outsideY)).toBeNull()
    expect(topZAt(slidMesh, 0, outsideY)).toBeCloseTo(
      layout.t + layout.binBottomGap + configuration.bin.floorThickness,
      4,
    )
    expect(tiltedMesh.bounds.min[2]).toBeCloseTo(
      boundsForOpenGridOpenConnectTiltBin({
        ...closed,
        assemblyPose: 'tilted',
      }).min[2],
      4,
    )
    expect(tiltedMesh.bounds.min[2]).toBeLessThan(0)
  })

  it('ignores the pose for single parts', () => {
    for (const part of OPENGRID_OPENCONNECT_TILT_BIN_PARTS) {
      if (part === 'assembly') continue
      const closed = previewFor(tiltBin({ part, assemblyPose: 'closed' }))
      const tilted = previewFor(tiltBin({ part, assemblyPose: 'tilted' }))
      expect(new Float32Array(tilted.positions)).toEqual(
        new Float32Array(closed.positions),
      )
    }
  })
})
