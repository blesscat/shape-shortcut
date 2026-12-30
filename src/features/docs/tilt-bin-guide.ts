import {
  OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION,
  OPENGRID_OPENCONNECT_TILT_BIN_DEFAULT_PARAMETERS,
  openGridOpenConnectTiltBinLayoutFor,
  type OpenGridOpenConnectTiltBinTopSurface,
} from '../../cad-contract/units/opengrid-openconnect-tilt-bin'

export type TiltBinKeepOutRow = {
  depth: number
  drop: string
  reachFlat: string
  reachLite: string
}

/** Bin depths the docs table lists: the range ends and two steps between. */
export const TILT_BIN_KEEP_OUT_DEPTHS = [40, 60, 80, 100] as const

function keepOutFor(
  depth: number,
  topSurface: OpenGridOpenConnectTiltBinTopSurface,
) {
  return openGridOpenConnectTiltBinLayoutFor({
    ...OPENGRID_OPENCONNECT_TILT_BIN_DEFAULT_PARAMETERS,
    depth,
    topSurface,
  }).keepOut
}

/**
 * The swing keep-out at the default wall thickness, clearance and tilt stop,
 * from the contract's drop and reach formulas, to one decimal. The drop does
 * not depend on the top surface; the reach does.
 */
export function tiltBinKeepOutRows(): TiltBinKeepOutRow[] {
  return TILT_BIN_KEEP_OUT_DEPTHS.map((depth) => ({
    depth,
    drop: keepOutFor(depth, 'opengrid-lite').drop.toFixed(1),
    reachFlat: keepOutFor(depth, 'flat').reach.toFixed(1),
    reachLite: keepOutFor(depth, 'opengrid-lite').reach.toFixed(1),
  }))
}

/** The defaults the keep-out table assumes, for its caption. */
export const TILT_BIN_KEEP_OUT_ASSUMPTIONS = {
  tiltAngle: OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION.tiltAngle.default,
  wallThickness:
    OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION.wallThickness.default,
  clearance: OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION.clearance.default,
} as const
