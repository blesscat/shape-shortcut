import { makeBox, type Shape3D } from 'replicad'
import {
  OPENGRID_CONFIGURATION,
  OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION,
  type OpenGridOpenConnectTiltBinLayout,
  type OpenGridOpenConnectTiltBinParameters,
  type OpenGridParameters,
} from '../../../cad-contract/units'
import {
  openConnectWallBodyApplyOwnedTransforms,
  openConnectWallBodyCutInBatches,
  openConnectWallBodyFuseOwnedShapes,
  openConnectWallBodyYieldAtSafeBoundary,
} from '../shared/openconnect-wall-body'
import {
  buildOpenGridBRep,
  type OpenGridBuildContext,
} from '../opengrid/builder'
import { deleteShape } from '../../lifetime/dispose'
import { coneFrustum, prismAlongX, type TiltBinPoint2D } from './primitives'
import type { TiltBinBuildContext } from './context'
import { tiltBinFloorReliefCutter, tiltBinTrackCuttersFor } from './tracks'

const configuration = OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION
const CUTTER_MARGIN = 0.1

function radians(degrees: number): number {
  return (degrees * Math.PI) / 180
}

/** OpenGrid Lite board parameters for the housing top: whole cells only. */
export function openGridParametersForTiltBinTop(
  cols: number,
  cellRows: number,
): OpenGridParameters {
  const defaults = OPENGRID_CONFIGURATION.defaultParameters
  return {
    ...defaults,
    variant: 'Lite',
    rows: cellRows,
    columns: cols,
    halfCellX: 'none',
    halfCellY: 'none',
    targetWidth: 0,
    targetDepth: 0,
    fitToTarget: false,
    targetFrameShape: 'none',
    targetFrameSides: { ...defaults.targetFrameSides },
    chamfers: 'none',
    chamferCorners: { ...defaults.chamferCorners },
    connectorHoles: 'none',
    connectorSides: { ...defaults.connectorSides },
    screwKind: 'official-default',
    screwMode: 'none',
    screwCenter: false,
  }
}

function openGridContextFor(
  context: TiltBinBuildContext,
): OpenGridBuildContext {
  const {
    getLockedSlot: _getLockedSlot,
    reportProgress: _reportProgress,
    ...shared
  } = context
  return shared
}

/** Installed y of the housing back face, interior back face, and front face. */
export function tiltBinHousingFacesY(
  layout: OpenGridOpenConnectTiltBinLayout,
): {
  back: number
  interiorBack: number
  front: number
} {
  return {
    back: -layout.g,
    interiorBack: -layout.g - layout.t,
    front: -layout.g - layout.housingDepth,
  }
}

function shellFor(
  parameters: OpenGridOpenConnectTiltBinParameters,
  layout: OpenGridOpenConnectTiltBinLayout,
): Shape3D {
  const faces = tiltBinHousingFacesY(layout)
  const flat = parameters.topSurface === 'flat'
  const top = flat ? layout.H : layout.H - configuration.liteTopThickness
  let outer: Shape3D | null = null
  let cavity: Shape3D | null = null
  try {
    outer = makeBox(
      [-layout.W / 2, faces.front, 0],
      [layout.W / 2, faces.back, top],
    )
    cavity = makeBox(
      [-layout.Wi / 2, faces.front - CUTTER_MARGIN, layout.t],
      [
        layout.Wi / 2,
        faces.interiorBack,
        flat ? layout.H - layout.t : top + CUTTER_MARGIN,
      ],
    )
    return outer.cut(cavity)
  } finally {
    deleteShape(outer)
    deleteShape(cavity)
  }
}

/**
 * Groove section in the installed `(y, z)` plane: the dovetail from just
 * outside the back face to the interior face, then the gable roof above it.
 * Inside the cavity the gable cuts only air; it leaves material, and so a
 * roof, only in the entry-side wall.
 */
export function tiltBinGrooveSection(
  layout: OpenGridOpenConnectTiltBinLayout,
  centerZ: number,
): TiltBinPoint2D[] {
  const slope = Math.tan(radians(configuration.rail.flankAngleDegrees))
  const faces = tiltBinHousingFacesY(layout)
  const halfAt = (depth: number) => layout.groove.opening / 2 + depth * slope
  // The section starts CUTTER_MARGIN behind the back face (at depth −margin).
  const overshoot = CUTTER_MARGIN
  return [
    [faces.back + overshoot, centerZ - halfAt(-overshoot)],
    [faces.interiorBack, centerZ - halfAt(layout.t)],
    [faces.interiorBack - layout.groove.reliefRise, centerZ],
    [faces.interiorBack, centerZ + halfAt(layout.t)],
    [faces.back + overshoot, centerZ + halfAt(-overshoot)],
  ]
}

function grooveCuttersFor(layout: OpenGridOpenConnectTiltBinLayout): Shape3D[] {
  const blindX = layout.rail.stopX
  const openX = layout.rail.entryX + layout.entrySign * CUTTER_MARGIN
  return layout.rail.centersZ.map((centerZ) =>
    prismAlongX(
      tiltBinGrooveSection(layout, centerZ),
      Math.min(blindX, openX),
      Math.max(blindX, openX),
    ),
  )
}

function dimpleCuttersFor(layout: OpenGridOpenConnectTiltBinLayout): Shape3D[] {
  const faces = tiltBinHousingFacesY(layout)
  const slope = Math.tan(
    radians(configuration.snapDetent.dimpleHalfAngleDegrees),
  )
  return layout.detent.centersZ.map((z) =>
    coneFrustum(
      layout.detent.dimpleMouthRadius + CUTTER_MARGIN * slope,
      0,
      layout.detent.dimpleDepth + CUTTER_MARGIN,
      [layout.detent.x, faces.back + CUTTER_MARGIN, z],
      '-y',
    ),
  )
}

async function liteTopFor(
  parameters: OpenGridOpenConnectTiltBinParameters,
  layout: OpenGridOpenConnectTiltBinLayout,
  context: TiltBinBuildContext,
): Promise<Shape3D[]> {
  const pitch = configuration.gridPitch
  const faces = tiltBinHousingFacesY(layout)
  const thickness = configuration.liteTopThickness
  const board = await buildOpenGridBRep(
    openGridParametersForTiltBinTop(parameters.cols, layout.lite.cellRows),
    openGridContextFor(context),
  )
  const placed = openConnectWallBodyApplyOwnedTransforms(board, [
    (current) =>
      current.translate(
        0,
        faces.back - (layout.lite.cellRows * pitch) / 2,
        layout.H - thickness,
      ),
  ])
  const boardFront = faces.back - layout.lite.cellRows * pitch
  if (layout.lite.frontStrip <= 0) return [placed]
  try {
    const strip = makeBox(
      [-layout.W / 2, faces.front, layout.H - thickness],
      [layout.W / 2, boardFront, layout.H],
    )
    return [placed, strip]
  } catch (error) {
    deleteShape(placed)
    throw error
  }
}

/**
 * The housing in the installed frame: a five-sided shell open at the front,
 * a through-slot dovetail groove per rail with a gable relief in the
 * entry-side wall and a blind end at the stop-side wall's inner face, two
 * detent dimples, a V-track system in each side wall, the floor relief, and
 * either a flat top or a back-aligned OpenGrid Lite board.
 */
export async function buildTiltBinInstalledHousing(
  parameters: OpenGridOpenConnectTiltBinParameters,
  layout: OpenGridOpenConnectTiltBinLayout,
  context: TiltBinBuildContext,
): Promise<Shape3D> {
  let current: Shape3D | null = shellFor(parameters, layout)
  const additions: Shape3D[] = []
  try {
    if (parameters.topSurface === 'opengrid-lite') {
      additions.push(...(await liteTopFor(parameters, layout, context)))
      while (additions.length > 0) {
        current = openConnectWallBodyFuseOwnedShapes(
          current,
          additions.shift()!,
          context.booleanOperations,
        )
      }
      await openConnectWallBodyYieldAtSafeBoundary(context)
    }
    const cutters = [
      () => grooveCuttersFor(layout),
      () => dimpleCuttersFor(layout),
      () => tiltBinTrackCuttersFor(layout, parameters.tiltAngle),
      () => [tiltBinFloorReliefCutter(layout)],
    ]
    const cut = await openConnectWallBodyCutInBatches(
      current,
      cutters,
      cutters.length,
      (batch) => batch.flatMap((create) => create()),
      context,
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

/** Back face on Z = 0 with +Z toward the user: installed `(x, y, z) → (x, z, −y − g)`. */
export function orientTiltBinHousingForPrint(
  shape: Shape3D,
  layout: OpenGridOpenConnectTiltBinLayout,
): Shape3D {
  return openConnectWallBodyApplyOwnedTransforms(shape, [
    (current) => current.rotate(-90, [0, 0, 0], [1, 0, 0]),
    (current) => current.translate(0, 0, -layout.g),
  ])
}
