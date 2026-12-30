import { makeBox, type Shape3D } from 'replicad'
import {
  OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION,
  openGridOpenConnectTiltBinSlotOriginsFor,
  type OpenGridOpenConnectTiltBinLayout,
  type OpenGridOpenConnectTiltBinParameters,
} from '../../../cad-contract/units'
import {
  openConnectWallBodyApplyOwnedTransforms,
  openConnectWallBodyCutLockedSlots,
  openConnectWallBodyFuseOwnedShapes,
  type OpenConnectWallBodyBuildContext,
} from '../shared/openconnect-wall-body'
import { deleteShape } from '../../lifetime/dispose'
import { coneFrustum, prismAlongX, type TiltBinPoint2D } from './primitives'

const configuration = OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION

function radians(degrees: number): number {
  return (degrees * Math.PI) / 180
}

// Rail section in the installed (y, z) plane: neck on the plate face, tip
// `height` toward the housing. The neck starts `fusionOverlap` inside the
// plate so the fuse never meets a coplanar face.
export function tiltBinRailSection(centerZ: number): TiltBinPoint2D[] {
  const rail = configuration.rail
  const overlap = configuration.fusionOverlap
  const slope = Math.tan(radians(rail.flankAngleDegrees))
  const neckHalf = rail.neckWidth / 2 - overlap * slope
  const tipHalf = rail.neckWidth / 2 + rail.height * slope
  return [
    [overlap, centerZ - neckHalf],
    [-rail.height, centerZ - tipHalf],
    [-rail.height, centerZ + tipHalf],
    [overlap, centerZ + neckHalf],
  ]
}

function railsFor(layout: OpenGridOpenConnectTiltBinLayout): Shape3D[] {
  const xStart = Math.min(layout.rail.stopX, layout.rail.entryX)
  const xEnd = Math.max(layout.rail.stopX, layout.rail.entryX)
  return layout.rail.centersZ.map((centerZ) =>
    prismAlongX(tiltBinRailSection(centerZ), xStart, xEnd),
  )
}

function detentBumpsFor(layout: OpenGridOpenConnectTiltBinLayout): Shape3D[] {
  const overlap = configuration.fusionOverlap
  const slope = Math.tan(radians(configuration.snapDetent.bumpHalfAngleDegrees))
  return layout.detent.centersZ.map((z) =>
    coneFrustum(
      configuration.snapDetent.baseRadius + overlap * slope,
      layout.detent.bumpTipRadius,
      layout.detent.bumpHeight + overlap,
      [layout.detent.x, overlap, z],
      '-y',
    ),
  )
}

/**
 * The backplate in the installed frame: the `W × 3.2 × H` plate, raised 50°
 * rails on its housing side, two detent bumps, and one locked slot per cell
 * turned to the chosen direction.
 */
export async function buildTiltBinInstalledBackplate(
  parameters: OpenGridOpenConnectTiltBinParameters,
  layout: OpenGridOpenConnectTiltBinLayout,
  context: OpenConnectWallBodyBuildContext,
): Promise<Shape3D> {
  let current: Shape3D | null = makeBox(
    [-layout.W / 2, 0, 0],
    [layout.W / 2, configuration.rearThickness, layout.H],
  )
  const additions: Shape3D[] = []
  try {
    additions.push(...railsFor(layout), ...detentBumpsFor(layout))
    while (additions.length > 0) {
      current = openConnectWallBodyFuseOwnedShapes(
        current,
        additions.shift()!,
        context.booleanOperations,
      )
    }
    const cut = await openConnectWallBodyCutLockedSlots(
      current,
      openGridOpenConnectTiltBinSlotOriginsFor(parameters),
      context,
      { rotationDegrees: layout.slotRotationDegrees },
    )
    current = null
    return cut
  } catch (error) {
    deleteShape(current)
    throw error
  } finally {
    additions.forEach(deleteShape)
  }
}

/**
 * Turns the installed backplate by `−θ(direction)` about the plate normal so
 * every slot returns to its authored attitude, then stands it on Z = 0.
 */
export function orientTiltBinBackplateForPrint(
  shape: Shape3D,
  layout: OpenGridOpenConnectTiltBinLayout,
): Shape3D {
  const quarterTurn = layout.slotRotationDegrees % 180 !== 0
  const lift = (quarterTurn ? layout.W : layout.H) / 2
  return openConnectWallBodyApplyOwnedTransforms(shape, [
    (current) =>
      current.rotate(
        -layout.slotRotationDegrees,
        [0, 0, layout.H / 2],
        [0, 1, 0],
      ),
    (current) => current.translate(0, 0, lift - layout.H / 2),
  ])
}
