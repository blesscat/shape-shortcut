import { OPENGRID_CONFIGURATION } from '../../../cad-contract/units/opengrid'
import {
  OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION as TILT_BIN,
  openGridOpenConnectTiltBinBackplatePrintPointFor,
  openGridOpenConnectTiltBinHousingPrintPointFor,
  openGridOpenConnectTiltBinInstalledBinPointFor,
  openGridOpenConnectTiltBinLayoutFor,
  openGridOpenConnectTiltBinPoseFor,
  type OpenGridOpenConnectTiltBinLayout,
  type OpenGridOpenConnectTiltBinParameters,
} from '../../../cad-contract/units/opengrid-openconnect-tilt-bin'
import { boardPreview } from './components'
import {
  ellipse,
  extrude,
  sideProfile,
  slab,
  transform,
  type Point2,
  type PreviewDescription,
  type PreviewSolid,
} from './description'

// Fixed low tessellation for the scoop arc and the pins.
const SCOOP_SEGMENTS = 8
const PIN_SEGMENTS = 12

/** A box from its minimum and maximum corners. */
function box(
  min: readonly [number, number, number],
  max: readonly [number, number, number],
): PreviewSolid {
  return slab(
    max[0] - min[0],
    max[1] - min[1],
    max[2] - min[2],
    (min[0] + max[0]) / 2,
    (min[1] + max[1]) / 2,
    min[2],
  )
}

/**
 * Backplate in the installed frame: the plate and its raised dovetail rails.
 * Slot recesses and detent bumps wait for the exact model.
 */
function installedBackplate(
  layout: OpenGridOpenConnectTiltBinLayout,
): PreviewSolid[] {
  const rail = TILT_BIN.rail
  const railStart = Math.min(layout.rail.stopX, layout.rail.entryX)
  const railLength = Math.abs(layout.rail.entryX - layout.rail.stopX)
  const pieces = [
    box(
      [-layout.W / 2, 0, 0],
      [layout.W / 2, TILT_BIN.rearThickness, layout.H],
    ),
  ]
  for (const centerZ of layout.rail.centersZ) {
    const section: Point2[] = [
      [0, centerZ - rail.neckWidth / 2],
      [-rail.height, centerZ - layout.rail.tipWidth / 2],
      [-rail.height, centerZ + layout.rail.tipWidth / 2],
      [0, centerZ + rail.neckWidth / 2],
    ]
    pieces.push(sideProfile(section, railStart, railLength))
  }
  return pieces
}

// The back wall, split around each groove: the groove runs through the wall
// from the open entry edge to the blind end, so only the stop-side strip
// stands inside a groove band.
function backWall(
  layout: OpenGridOpenConnectTiltBinLayout,
  topZ: number,
): PreviewSolid[] {
  const back = -layout.g
  const interiorBack = back - layout.t
  const halfOpening = layout.groove.opening / 2
  const stopEdgeX = -layout.entrySign * (layout.W / 2)
  const pieces: PreviewSolid[] = []
  let bandBottom = 0
  for (const centerZ of layout.rail.centersZ) {
    pieces.push(
      box(
        [-layout.W / 2, interiorBack, bandBottom],
        [layout.W / 2, back, centerZ - halfOpening],
      ),
      box(
        [
          Math.min(stopEdgeX, layout.rail.stopX),
          interiorBack,
          centerZ - halfOpening,
        ],
        [Math.max(stopEdgeX, layout.rail.stopX), back, centerZ + halfOpening],
      ),
    )
    bandBottom = centerZ + halfOpening
  }
  pieces.push(
    box([-layout.W / 2, interiorBack, bandBottom], [layout.W / 2, back, topZ]),
  )
  return pieces
}

// Back-aligned whole Lite cells, one extrusion per cell, and the solid strip
// in front of them.
function liteTop(
  parameters: OpenGridOpenConnectTiltBinParameters,
  layout: OpenGridOpenConnectTiltBinLayout,
): PreviewSolid[] {
  const thickness = TILT_BIN.liteTopThickness
  const back = -layout.g
  const front = back - layout.housingDepth
  const boardDepth = layout.lite.cellRows * TILT_BIN.gridPitch
  const board = boardPreview({
    ...OPENGRID_CONFIGURATION.defaultParameters,
    variant: 'Lite',
    rows: layout.lite.cellRows,
    columns: parameters.cols,
    halfCellX: 'none',
    halfCellY: 'none',
    fitToTarget: false,
  })
  const pieces = board.map((cell) =>
    transform(cell, ([x, y, z]) => [
      x,
      y + back - boardDepth / 2,
      z + layout.H - thickness,
    ]),
  )
  if (layout.lite.frontStrip > 0) {
    pieces.push(
      box(
        [-layout.W / 2, front, layout.H - thickness],
        [layout.W / 2, back - boardDepth, layout.H],
      ),
    )
  }
  return pieces
}

/**
 * Housing in the installed frame: floor, side walls and back wall around the
 * open front, the groove stripe in the back wall, and a solid top slab or
 * the per-cell Lite board.
 */
function installedHousing(
  parameters: OpenGridOpenConnectTiltBinParameters,
  layout: OpenGridOpenConnectTiltBinLayout,
): PreviewSolid[] {
  const back = -layout.g
  const interiorBack = back - layout.t
  const front = back - layout.housingDepth
  const topZ = layout.H - layout.topThickness
  const pieces = [
    box([-layout.W / 2, front, 0], [layout.W / 2, interiorBack, layout.t]),
    box([-layout.W / 2, front, layout.t], [-layout.Wi / 2, interiorBack, topZ]),
    box([layout.Wi / 2, front, layout.t], [layout.W / 2, interiorBack, topZ]),
    ...backWall(layout, topZ),
  ]
  if (parameters.topSurface === 'flat') {
    pieces.push(
      box([-layout.W / 2, front, topZ], [layout.W / 2, back, layout.H]),
    )
    return pieces
  }
  return [...pieces, ...liteTop(parameters, layout)]
}

// The front wall seen from the user, with the half-round scoop open at its
// top edge.
function binFrontWall(layout: OpenGridOpenConnectTiltBinLayout): PreviewSolid {
  const wall = TILT_BIN.bin.wallThickness
  const radius = TILT_BIN.bin.scoopRadius
  const scoop: Point2[] = Array.from({ length: SCOOP_SEGMENTS + 1 }, (_, i) => {
    const angle = (i * Math.PI) / SCOOP_SEGMENTS
    return [radius * Math.cos(angle), layout.Hb - radius * Math.sin(angle)]
  })
  const outline: Point2[] = [
    [-layout.Wb / 2, 0],
    [layout.Wb / 2, 0],
    [layout.Wb / 2, layout.Hb],
    ...scoop,
    [-layout.Wb / 2, layout.Hb],
  ]
  return {
    ...extrude(outline, null, wall),
    origin: [0, -layout.D + wall, 0],
    u: [1, 0, 0],
    v: [0, 0, 1],
    w: [0, -1, 0],
  }
}

function binPin(
  layout: OpenGridOpenConnectTiltBinLayout,
  side: 1 | -1,
  offset: number,
): PreviewSolid {
  const diameter = TILT_BIN.pins.baseDiameter
  return {
    ...extrude(
      ellipse(diameter, diameter, PIN_SEGMENTS),
      null,
      layout.pin.height,
    ),
    origin: [(side * layout.Wb) / 2, -offset, TILT_BIN.pins.axisHeight],
    u: [0, side, 0],
    v: [0, 0, 1],
    w: [side, 0, 0],
  }
}

/**
 * Bin in its own frame, which is also its print frame: floor, walls whose
 * top edge drops along the rear relief ramp, the scooped front wall, and the
 * four pins.
 */
function binSolids(layout: OpenGridOpenConnectTiltBinLayout): PreviewSolid[] {
  const wall = TILT_BIN.bin.wallThickness
  const ramp = TILT_BIN.bin.rearRelief
  const sideWall: Point2[] = [
    [-layout.D, 0],
    [0, 0],
    [0, layout.Hb - ramp.drop],
    [-ramp.length, layout.Hb],
    [-layout.D, layout.Hb],
  ]
  const pieces = [
    box(
      [-layout.Wb / 2, -layout.D, 0],
      [layout.Wb / 2, 0, TILT_BIN.bin.floorThickness],
    ),
    sideProfile(sideWall, -layout.Wb / 2, wall),
    sideProfile(sideWall, layout.Wb / 2 - wall, wall),
    box([-layout.Wb / 2, -wall, 0], [layout.Wb / 2, 0, layout.Hb - ramp.drop]),
    binFrontWall(layout),
  ]
  for (const side of [1, -1] as const) {
    for (const offset of layout.pin.offsets) {
      pieces.push(binPin(layout, side, offset))
    }
  }
  return pieces
}

/** The three parts in the installed frame, the bin in the selected pose. */
function assemblySolids(
  parameters: OpenGridOpenConnectTiltBinParameters,
  layout: OpenGridOpenConnectTiltBinLayout,
): PreviewSolid[] {
  const pose = openGridOpenConnectTiltBinPoseFor(parameters)
  const bin = binSolids(layout).map((solid) =>
    transform(solid, (point) =>
      openGridOpenConnectTiltBinInstalledBinPointFor(layout, pose, point),
    ),
  )
  return [
    ...installedBackplate(layout),
    ...installedHousing(parameters, layout),
    ...bin,
  ]
}

/**
 * Synchronous, CAD-free preview in the exact model's frame: the assembly in
 * the installed frame for its pose, every single part in its print frame.
 */
export function tiltBinPreview(
  parameters: OpenGridOpenConnectTiltBinParameters,
): PreviewDescription {
  const layout = openGridOpenConnectTiltBinLayoutFor(parameters)
  switch (parameters.part) {
    case 'assembly':
      return assemblySolids(parameters, layout)
    case 'backplate':
      return installedBackplate(layout).map((solid) =>
        transform(solid, (point) =>
          openGridOpenConnectTiltBinBackplatePrintPointFor(layout, point),
        ),
      )
    case 'housing':
      return installedHousing(parameters, layout).map((solid) =>
        transform(solid, (point) =>
          openGridOpenConnectTiltBinHousingPrintPointFor(layout, point),
        ),
      )
    case 'bin':
      return binSolids(layout)
  }
}
