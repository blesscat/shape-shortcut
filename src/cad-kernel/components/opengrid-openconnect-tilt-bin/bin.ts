import { makeBox, makeCylinder, type Shape3D } from 'replicad'
import {
  OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION,
  openGridOpenConnectTiltBinBinPlacementFor,
  type OpenGridOpenConnectTiltBinBinPose,
  type OpenGridOpenConnectTiltBinLayout,
} from '../../../cad-contract/units'
import {
  openConnectWallBodyApplyOwnedTransforms,
  openConnectWallBodyFuseOwnedShapes,
} from '../shared/openconnect-wall-body'
import type { BooleanOperationReporter } from '../../boolean-progress'
import { deleteShape } from '../../lifetime/dispose'
import { coneFrustum, prismAlongX } from './primitives'

const configuration = OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION
const CUTTER_MARGIN = 0.1
// The inboard thickening reaches this far past the pin base on each side.
const THICKENING_MARGIN = 0.5
// A rib that would end closer than this to the rear wall runs into it instead,
// so no narrow slit is left between them.
const MINIMUM_RIB_GAP = 1.0

function radians(degrees: number): number {
  return (degrees * Math.PI) / 180
}

// The rear-top relief ramp: a wedge over the rear `length` of the top edge,
// `drop` deep at the rear face, so the tilting bin never rises into the
// ceiling gap. Its cut faces point up, so they print without support.
function rearReliefFor(layout: OpenGridOpenConnectTiltBinLayout): Shape3D {
  const { drop, length } = configuration.bin.rearRelief
  const halfWidth = layout.Wb / 2 + layout.pin.height + CUTTER_MARGIN
  const top = layout.Hb + CUTTER_MARGIN
  return prismAlongX(
    [
      [CUTTER_MARGIN, layout.Hb - drop - (CUTTER_MARGIN * drop) / length],
      [-length, layout.Hb],
      [-length, top],
      [CUTTER_MARGIN, top],
    ],
    -halfWidth,
    halfWidth,
  )
}

function openBoxFor(layout: OpenGridOpenConnectTiltBinLayout): Shape3D {
  const wall = configuration.bin.wallThickness
  const floor = configuration.bin.floorThickness
  let outer: Shape3D | null = null
  let inner: Shape3D | null = null
  let scoop: Shape3D | null = null
  let relief: Shape3D | null = null
  let box: Shape3D | null = null
  let scooped: Shape3D | null = null
  try {
    outer = makeBox(
      [-layout.Wb / 2, -layout.D, 0],
      [layout.Wb / 2, 0, layout.Hb],
    )
    inner = makeBox(
      [-layout.Wb / 2 + wall, -layout.D + wall, floor],
      [layout.Wb / 2 - wall, -wall, layout.Hb + CUTTER_MARGIN],
    )
    scoop = makeCylinder(
      configuration.bin.scoopRadius,
      wall + 2 * CUTTER_MARGIN,
      [0, -layout.D - CUTTER_MARGIN, layout.Hb],
      [0, 1, 0],
    )
    relief = rearReliefFor(layout)
    box = outer.cut(inner)
    scooped = box.cut(scoop)
    return scooped.cut(relief)
  } finally {
    deleteShape(scooped)
    deleteShape(box)
    deleteShape(outer)
    deleteShape(inner)
    deleteShape(scoop)
    deleteShape(relief)
  }
}

// One vertical rib per pin on the inner wall face, so the wall is
// `thickenedWall` thick behind the pin. It stands on the floor and its top
// faces up, so it prints without support.
function thickeningFor(
  layout: OpenGridOpenConnectTiltBinLayout,
  side: 1 | -1,
  offset: number,
): Shape3D {
  const pins = configuration.pins
  const overlap = configuration.fusionOverlap
  const wall = configuration.bin.wallThickness
  const halfWidth = pins.baseDiameter / 2 + THICKENING_MARGIN
  const outerX = side * (layout.Wb / 2 - wall + overlap)
  const innerX = side * (layout.Wb / 2 - pins.thickenedWall)
  const rearWallInner = -wall
  let rearY = -offset + halfWidth
  if (rearWallInner - rearY < MINIMUM_RIB_GAP) rearY = rearWallInner + overlap
  return makeBox(
    [
      Math.min(outerX, innerX),
      -offset - halfWidth,
      configuration.bin.floorThickness - overlap,
    ],
    [
      Math.max(outerX, innerX),
      rearY,
      pins.axisHeight + pins.baseDiameter / 2 + THICKENING_MARGIN,
    ],
  )
}

function pinFor(
  layout: OpenGridOpenConnectTiltBinLayout,
  side: 1 | -1,
  offset: number,
): Shape3D {
  const pins = configuration.pins
  const overlap = configuration.fusionOverlap
  const slope = Math.tan(radians(pins.halfAngleDegrees))
  return coneFrustum(
    pins.baseDiameter / 2 + overlap * slope,
    layout.pin.tipRadius,
    layout.pin.height + overlap,
    [side * (layout.Wb / 2 - overlap), -offset, pins.axisHeight],
    side === 1 ? '+x' : '-x',
  )
}

/**
 * The bin in its own frame, which is also its print frame: an open box with
 * 1.2 mm walls and floor, a half-round scoop cut from the top edge of the
 * front wall, and four 50° frustum pins with inboard thickenings.
 */
export function buildTiltBin(
  layout: OpenGridOpenConnectTiltBinLayout,
  booleanOperations?: BooleanOperationReporter,
): Shape3D {
  let current: Shape3D | null = openBoxFor(layout)
  const additions: Shape3D[] = []
  try {
    for (const side of [1, -1] as const) {
      for (const offset of layout.pin.offsets) {
        additions.push(
          thickeningFor(layout, side, offset),
          pinFor(layout, side, offset),
        )
      }
    }
    while (additions.length > 0) {
      current = openConnectWallBodyFuseOwnedShapes(
        current,
        additions.shift()!,
        booleanOperations,
      )
    }
    const result = current
    current = null
    return result
  } catch (error) {
    deleteShape(current)
    throw error
  } finally {
    additions.forEach(deleteShape)
  }
}

/** Moves the bin from its own frame into the installed frame for a pose. */
export function placeTiltBinInstalled(
  shape: Shape3D,
  layout: OpenGridOpenConnectTiltBinLayout,
  pose: OpenGridOpenConnectTiltBinBinPose,
): Shape3D {
  const placement = openGridOpenConnectTiltBinBinPlacementFor(layout, pose)
  const transforms = [
    (current: Shape3D) => current.translate(...placement.translation),
  ]
  if (placement.tiltDegrees !== 0) {
    transforms.push((current) =>
      current.rotate(placement.tiltDegrees, placement.pivot, [1, 0, 0]),
    )
  }
  return openConnectWallBodyApplyOwnedTransforms(shape, transforms)
}
