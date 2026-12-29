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
import { coneFrustum } from './primitives'

const configuration = OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION
const CUTTER_MARGIN = 0.1
// The inboard thickening reaches this far past the pin base on each side.
const THICKENING_MARGIN = 0.5

function radians(degrees: number): number {
  return (degrees * Math.PI) / 180
}

function openBoxFor(layout: OpenGridOpenConnectTiltBinLayout): Shape3D {
  const wall = configuration.bin.wallThickness
  const floor = configuration.bin.floorThickness
  const outer = makeBox(
    [-layout.Wb / 2, -layout.D, 0],
    [layout.Wb / 2, 0, layout.Hb],
  )
  const inner = makeBox(
    [-layout.Wb / 2 + wall, -layout.D + wall, floor],
    [layout.Wb / 2 - wall, -wall, layout.Hb + CUTTER_MARGIN],
  )
  const scoop = makeCylinder(
    configuration.bin.scoopRadius,
    wall + 2 * CUTTER_MARGIN,
    [0, -layout.D - CUTTER_MARGIN, layout.Hb],
    [0, 1, 0],
  )
  let box: Shape3D | null = null
  try {
    box = outer.cut(inner)
    return box.cut(scoop)
  } finally {
    deleteShape(box)
    deleteShape(outer)
    deleteShape(inner)
    deleteShape(scoop)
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
  return makeBox(
    [
      Math.min(outerX, innerX),
      -offset - halfWidth,
      configuration.bin.floorThickness - overlap,
    ],
    [
      Math.max(outerX, innerX),
      -offset + halfWidth,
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
  return openConnectWallBodyApplyOwnedTransforms(shape, [
    (current) => current.translate(...placement.translation),
    (current) =>
      placement.tiltDegrees === 0
        ? current
        : current.rotate(placement.tiltDegrees, placement.pivot, [1, 0, 0]),
  ])
}
