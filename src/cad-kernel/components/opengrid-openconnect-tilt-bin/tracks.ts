import { Sketcher, makeBox, type Shape3D } from 'replicad'
import {
  OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION,
  type OpenGridOpenConnectTiltBinLayout,
} from '../../../cad-contract/units'
import { deleteShape } from '../../lifetime/dispose'
import { coneFrustum, type TiltBinPoint2D } from './primitives'

const configuration = OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION
const CUTTER_MARGIN = 0.1
// How far a bump profile reaches below the lower flank. The part below the
// flank lies outside the track cutter and so never matters.
const BUMP_FOOTING = 2

type WallSide = 1 | -1

function radians(degrees: number): number {
  return (degrees * Math.PI) / 180
}

const flankSlope = Math.tan(radians(configuration.track.flankAngleDegrees))

/** Half the track width at `depth` into the side wall, negative inside the cavity. */
export function tiltBinTrackHalfWidthAt(depth: number): number {
  const track = configuration.track
  return track.flatBottom / 2 + (track.depth - depth) * flankSlope
}

/** Installed `y` of a station `u` measured from the interior back face. */
export function tiltBinTrackY(
  layout: OpenGridOpenConnectTiltBinLayout,
  u: number,
): number {
  return -(u + layout.g + layout.t)
}

function wallFaceX(layout: OpenGridOpenConnectTiltBinLayout, side: WallSide) {
  return (side * layout.Wi) / 2
}

// The V-section across the track as `(x, offset from the track centre line)`,
// from just inside the cavity to the flat bottom.
function trackSection(
  layout: OpenGridOpenConnectTiltBinLayout,
  side: WallSide,
): TiltBinPoint2D[] {
  const face = wallFaceX(layout, side)
  const depth = configuration.track.depth
  const mouth = tiltBinTrackHalfWidthAt(-CUTTER_MARGIN)
  const bottom = tiltBinTrackHalfWidthAt(depth)
  return [
    [face - side * CUTTER_MARGIN, -mouth],
    [face + side * depth, -bottom],
    [face + side * depth, bottom],
    [face - side * CUTTER_MARGIN, mouth],
  ]
}

function closedSketch(
  sketcher: Sketcher,
  points: readonly TiltBinPoint2D[],
): ReturnType<Sketcher['close']> {
  const [first, ...rest] = points
  sketcher.movePointerTo([...first!])
  for (const point of rest) sketcher.lineTo([...point])
  return sketcher.close()
}

// The straight V-track from the rear cap station to just past the front face.
function straightTrack(
  layout: OpenGridOpenConnectTiltBinLayout,
  side: WallSide,
): Shape3D {
  const rearY = tiltBinTrackY(layout, layout.stations.rearCap)
  const frontY = tiltBinTrackY(layout, layout.Dh) - CUTTER_MARGIN
  const sketcher = new Sketcher('XZ', [0, rearY, 0])
  let sketch: ReturnType<Sketcher['close']> | null = null
  try {
    sketch = closedSketch(
      sketcher,
      trackSection(layout, side).map(([x, offset]) => [
        x,
        layout.pinAxisHeight + offset,
      ]),
    )
    return sketch.extrude(rearY - frontY, { extrusionDirection: [0, -1, 0] })
  } finally {
    deleteShape(sketch)
    sketcher.delete()
  }
}

// The stop arc: the track section revolved about the pivot axis from the
// point `stopSpacing` behind the pocket, up and toward the front, by θm.
function stopArc(
  layout: OpenGridOpenConnectTiltBinLayout,
  side: WallSide,
  tiltAngle: number,
): Shape3D {
  const pivotY = tiltBinTrackY(layout, layout.stations.pocket)
  const radius = configuration.pins.stopSpacing
  const sketcher = new Sketcher('XY', [0, 0, layout.pinAxisHeight])
  let sketch: ReturnType<Sketcher['close']> | null = null
  try {
    sketch = closedSketch(
      sketcher,
      trackSection(layout, side).map(([x, offset]) => [
        x,
        pivotY + radius + offset,
      ]),
    )
    return sketch.revolve([1, 0, 0], {
      origin: [0, pivotY, layout.pinAxisHeight],
      angle: tiltAngle,
    })
  } finally {
    deleteShape(sketch)
    sketcher.delete()
  }
}

// A track end matching the pin: the section revolved about a pin axis.
function trackCap(
  layout: OpenGridOpenConnectTiltBinLayout,
  side: WallSide,
  y: number,
  z: number,
): Shape3D {
  const depth = configuration.track.depth
  return coneFrustum(
    tiltBinTrackHalfWidthAt(-CUTTER_MARGIN),
    tiltBinTrackHalfWidthAt(depth),
    depth + CUTTER_MARGIN,
    [wallFaceX(layout, side) - side * CUTTER_MARGIN, y, z],
    side === 1 ? '+x' : '-x',
  )
}

/**
 * A bump on the track's lower flank: a trapezoid with 40° ramps in the
 * `(u, z)` plane, swept along the flank so it raises the whole flank by
 * `height` between its feet. It is removed from the track cutter, never added
 * to the housing.
 */
function lowerFlankBump(
  layout: OpenGridOpenConnectTiltBinLayout,
  side: WallSide,
  startU: number,
  height: number,
  flat: number,
): Shape3D {
  const run = height / Math.tan(radians(configuration.rampAngleDegrees))
  const rearY = tiltBinTrackY(layout, startU)
  const flank = layout.pinAxisHeight - tiltBinTrackHalfWidthAt(-CUTTER_MARGIN)
  const profile: TiltBinPoint2D[] = [
    [rearY, flank - BUMP_FOOTING],
    [rearY, flank],
    [rearY - run, flank + height],
    [rearY - run - flat, flank + height],
    [rearY - 2 * run - flat, flank],
    [rearY - 2 * run - flat, flank - BUMP_FOOTING],
  ]
  const span = configuration.track.depth + 2 * CUTTER_MARGIN
  const sketcher = new Sketcher('YZ', [
    wallFaceX(layout, side) - side * CUTTER_MARGIN,
    0,
    0,
  ])
  let sketch: ReturnType<Sketcher['close']> | null = null
  try {
    sketch = closedSketch(sketcher, profile)
    return sketch.extrude(span * Math.hypot(1, flankSlope), {
      extrusionDirection: [side, 0, flankSlope],
    })
  } finally {
    deleteShape(sketch)
    sketcher.delete()
  }
}

// The straight track less its lift-over tooth and closed detent.
function straightTrackWithBumps(
  layout: OpenGridOpenConnectTiltBinLayout,
  side: WallSide,
): Shape3D {
  const track = straightTrack(layout, side)
  const bumps = [
    lowerFlankBump(
      layout,
      side,
      layout.stations.toothStart,
      configuration.liftOverToothHeight,
      configuration.liftOverToothFlat,
    ),
    lowerFlankBump(
      layout,
      side,
      layout.stations.closedDetentStart,
      configuration.closedDetentHeight,
      configuration.closedDetentFlat,
    ),
  ]
  let current = track
  try {
    for (const bump of bumps) {
      const next = current.cut(bump)
      deleteShape(current)
      current = next
    }
    return current
  } catch (error) {
    deleteShape(current)
    throw error
  } finally {
    bumps.forEach(deleteShape)
  }
}

// Fuses owned pieces into one owned solid. A cut by a compound of overlapping
// tools leaves their shared volume behind, so each track system is one tool.
function fuseOwned(pieces: Shape3D[]): Shape3D {
  let [current, ...rest] = pieces
  try {
    for (const piece of rest) {
      const next: Shape3D = current!.fuse(piece)
      deleteShape(current!)
      deleteShape(piece)
      current = next
    }
    return current!
  } catch (error) {
    deleteShape(current!)
    rest.forEach(deleteShape)
    throw error
  }
}

// One wall's track system: the straight V-track with its rear cap, tooth,
// and closed detent, and the stop arc with its end cap.
function trackSystemFor(
  layout: OpenGridOpenConnectTiltBinLayout,
  side: WallSide,
  tiltAngle: number,
): Shape3D {
  const rearY = tiltBinTrackY(layout, layout.stations.rearCap)
  const arcEnd = layout.stations.arcEnd
  return fuseOwned([
    straightTrackWithBumps(layout, side),
    trackCap(layout, side, rearY, layout.pinAxisHeight),
    stopArc(layout, side, tiltAngle),
    trackCap(layout, side, tiltBinTrackY(layout, arcEnd.u), arcEnd.z),
  ])
}

/** One cutter per side wall, each the whole track system of that wall. */
export function tiltBinTrackCuttersFor(
  layout: OpenGridOpenConnectTiltBinLayout,
  tiltAngle: number,
): Shape3D[] {
  return ([1, -1] as const).map((side) =>
    trackSystemFor(layout, side, tiltAngle),
  )
}

/** The floor relief: the floor removed across the interior width in front of `floorReliefStart`. */
export function tiltBinFloorReliefCutter(
  layout: OpenGridOpenConnectTiltBinLayout,
): Shape3D {
  return makeBox(
    [
      -layout.Wi / 2,
      tiltBinTrackY(layout, layout.Dh) - CUTTER_MARGIN,
      -CUTTER_MARGIN,
    ],
    [
      layout.Wi / 2,
      tiltBinTrackY(layout, layout.stations.floorReliefStart),
      layout.t + CUTTER_MARGIN,
    ],
  )
}
