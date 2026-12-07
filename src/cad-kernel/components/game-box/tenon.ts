import { makeBox, type Shape3D } from 'replicad'
import {
  GAME_BOX_CONFIGURATION,
  gameBoxHolderTenonOffset,
  gameBoxHolderTenonSpan,
} from '../../../cad-contract/units'
import { fuseShape } from './shape-ops'

/**
 * The tenons of a holder that locks itself into the box slots.
 *
 * Every side of the holder carries two tenons: full-height plates that reach
 * into the divider slots of the box walls exactly as far as a divider plate
 * reaches. Both tenons of a side sit on the same slot grid, because their
 * distance is a whole number of slots.
 *
 * The dice holder and the mini-card adapter share this code: the adapter
 * locks into the same slots with the same rule (owner decision 2026-12-07),
 * so the rule lives here once instead of being copied.
 */
export type GameBoxHolderTenonFrame = {
  /** Half width of the holder body: the tenons start inside it. */
  bodyHalfWidth: number
  /** Half width of the tenons: as far out as a divider plate reaches. */
  tenonOuterHalfWidth: number
  /** Thickness of a tenon. */
  tenonThickness: number
  /** The Y centres of the two tenons, from the holder's front face. */
  centres: number[]
  /** Height of the holder: the tenons run its whole height. */
  height: number
}

/**
 * The centres of the two tenons of one side of a holder of the given
 * thickness: the first one is centred in the holder and the second one is a
 * whole number of slots behind it.
 */
export function gameBoxHolderTenonCentres(thickness: number): number[] {
  const offset = gameBoxHolderTenonOffset(thickness)
  return [offset, offset + gameBoxHolderTenonSpan(thickness)]
}

/**
 * The tenon of one side of the holder: a full-height plate that reaches into
 * the divider slot of the box wall exactly as far as a divider plate does.
 * Its root is buried in the body, so the tenon and the body are one solid.
 */
export function gameBoxHolderTenonShape(
  side: 1 | -1,
  centre: number,
  frame: GameBoxHolderTenonFrame,
): Shape3D {
  const root =
    side * (frame.bodyHalfWidth - GAME_BOX_CONFIGURATION.tenonRootDepth)
  const tip = side * frame.tenonOuterHalfWidth
  return makeBox(
    [Math.min(root, tip), centre - frame.tenonThickness / 2, 0],
    [Math.max(root, tip), centre + frame.tenonThickness / 2, frame.height],
  ) as Shape3D
}

/**
 * Fuses the tenons of both sides into the holder body: the body and its
 * tenons become one solid.
 */
export function addGameBoxHolderTenons(
  shape: Shape3D,
  frame: GameBoxHolderTenonFrame,
): Shape3D {
  let result = shape
  for (const side of [1, -1] as const) {
    for (const centre of frame.centres) {
      result = fuseShape(
        result,
        gameBoxHolderTenonShape(side, centre, frame),
      )
    }
  }
  return result
}
