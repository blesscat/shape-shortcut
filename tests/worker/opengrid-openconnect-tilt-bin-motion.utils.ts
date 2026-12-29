import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { beforeAll } from 'vitest'
import { makeBox, measureVolume, setOC, type Shape3D } from 'replicad'
import {
  OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION,
  OPENGRID_OPENCONNECT_TILT_BIN_DEFAULT_PARAMETERS,
  openGridOpenConnectTiltBinLayoutFor,
  type OpenGridOpenConnectTiltBinBinPose,
  type OpenGridOpenConnectTiltBinLayout,
  type OpenGridOpenConnectTiltBinParameters,
} from '../../src/cad-contract/units'
import { buildTiltBinInstalledBackplate } from '../../src/cad-kernel/components/opengrid-openconnect-tilt-bin/backplate'
import {
  buildTiltBin,
  placeTiltBinInstalled,
} from '../../src/cad-kernel/components/opengrid-openconnect-tilt-bin/bin'
import {
  buildTiltBinInstalledHousing,
  tiltBinHousingFacesY,
} from '../../src/cad-kernel/components/opengrid-openconnect-tilt-bin/housing'
import {
  tiltBinTrackHalfWidthAt,
  tiltBinTrackY,
} from '../../src/cad-kernel/components/opengrid-openconnect-tilt-bin/tracks'
import { importOpenGridOpenConnectShelfLockedSlot } from '../../src/cad-kernel/components/opengrid-openconnect-shelf/slot'
import { openGridOpenConnectShelfLockedSlotAssetUrl } from '../../src/cad-kernel/components/opengrid-openconnect-shelf/slot'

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

export const OVERLAP_LIMIT = 0.001
export const CLEAR_VOLUME = 1e-5
const PROBE_VOLUME_TOLERANCE = 0.002
const configuration = OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION
const TAN_50 = Math.tan((50 * Math.PI) / 180)

let lockedSlot: Shape3D

/** Loads OpenCascade and the locked slot asset before the file's tests. */
export function useTiltBinOpenCascade(): void {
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
}

export function parameters(
  overrides: Partial<OpenGridOpenConnectTiltBinParameters> = {},
): OpenGridOpenConnectTiltBinParameters {
  return { ...OPENGRID_OPENCONNECT_TILT_BIN_DEFAULT_PARAMETERS, ...overrides }
}

export function context() {
  return { getLockedSlot: async () => lockedSlot }
}

export function deleteShape(
  shape: { delete: () => void } | null | undefined,
): void {
  try {
    shape?.delete()
  } catch {
    // Cleanup must not hide the primary geometry assertion.
  }
}

function boundsOf(shape: Shape3D): number[][] {
  const box = shape.boundingBox
  try {
    return box.bounds as number[][]
  } finally {
    box.delete()
  }
}

// Shapes whose bounding boxes are apart cannot overlap; skipping their
// boolean keeps the OpenCascade heap small over a long matrix.
function boxesApart(first: Shape3D, second: Shape3D): boolean {
  const [firstMin, firstMax] = boundsOf(first)
  const [secondMin, secondMax] = boundsOf(second)
  return [0, 1, 2].some(
    (axis) =>
      firstMax![axis]! < secondMin![axis]! ||
      secondMax![axis]! < firstMin![axis]!,
  )
}

export function overlapVolume(first: Shape3D, second: Shape3D): number {
  if (boxesApart(first, second)) return 0
  const intersection = first.intersect(second)
  try {
    return Math.abs(measureVolume(intersection))
  } finally {
    deleteShape(intersection)
  }
}

function boxVolume(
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

export function isSolidAt(
  shape: Shape3D,
  min: [number, number, number],
  max: [number, number, number],
): boolean {
  const { actual, expected } = boxVolume(shape, min, max)
  return expected - actual <= PROBE_VOLUME_TOLERANCE
}

export function isEmptyAt(
  shape: Shape3D,
  min: [number, number, number],
  max: [number, number, number],
): boolean {
  return boxVolume(shape, min, max).actual <= PROBE_VOLUME_TOLERANCE
}

// The bin in a pose, optionally pushed sideways by `shiftX` toward one wall.
export function posedBin(
  bin: Shape3D,
  layout: OpenGridOpenConnectTiltBinLayout,
  pose: OpenGridOpenConnectTiltBinBinPose,
  shiftX = 0,
): Shape3D {
  const placed = placeTiltBinInstalled(bin.clone(), layout, pose)
  return shiftX === 0 ? placed : placed.translate(shiftX, 0, 0)
}

export function binOverlapWith(
  part: Shape3D,
  bin: Shape3D,
  layout: OpenGridOpenConnectTiltBinLayout,
  pose: OpenGridOpenConnectTiltBinBinPose,
  shiftX = 0,
): number {
  const placed = posedBin(bin, layout, pose, shiftX)
  try {
    return overlapVolume(part, placed)
  } finally {
    deleteShape(placed)
  }
}

export function motionPoses(
  value: OpenGridOpenConnectTiltBinParameters,
  layout: OpenGridOpenConnectTiltBinLayout,
): OpenGridOpenConnectTiltBinBinPose[] {
  const travel = layout.slideTravel
  return [
    { slide: 0, tiltDegrees: 0 },
    { slide: travel / 2, tiltDegrees: 0 },
    { slide: travel, tiltDegrees: 0 },
    { slide: travel, tiltDegrees: value.tiltAngle / 2 },
    { slide: travel, tiltDegrees: value.tiltAngle },
  ]
}

// Radial gap, in the side view, between a pin and the track flank at the
// same depth: the track is 1.93 mm wide at the wall face, the pin 1.7 mm at
// its base, and both narrow at 50°.
export function pinFlankGap(sideGap: number): number {
  const pinBaseRadius = configuration.pins.baseDiameter / 2
  return tiltBinTrackHalfWidthAt(0) - pinBaseRadius + sideGap * TAN_50
}

export function degrees(radians: number): number {
  return (radians * 180) / Math.PI
}
