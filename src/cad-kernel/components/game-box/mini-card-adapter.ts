import { makeBox, type Shape3D } from 'replicad'
import {
  CARD_BOX_CONFIGURATION,
  GAME_BOX_CONFIGURATION,
  gameBoxHolderBodyWidth,
  gameBoxHolderOuterWidth,
  gameBoxHolderTenonSpan,
  gameBoxMiniCardAdapterThickness,
} from '../../../cad-contract/units'
import { deleteShape } from '../../lifetime/dispose'
import { cutShape } from './shape-ops'
import {
  addGameBoxHolderTenons,
  gameBoxHolderTenonCentres,
  type GameBoxHolderTenonFrame,
} from './tenon'

export type GameBoxMiniCardAdapterOptions = {
  cardWidth: number
  cardHeight: number
  miniCardWidth: number
  miniCardHeight: number
  /** Thickness of the card stack the pocket holds, in millimetres. */
  stackThickness: number
}

/** The derived dimensions of a mini-card adapter (mm). */
export type GameBoxMiniCardAdapterFrame = {
  /** Width of the adapter body. */
  bodyWidth: number
  /** Outer width including the tenons. */
  outerWidth: number
  /** Thickness of the adapter (the direction of the box depth). */
  thickness: number
  /** Height of the adapter. */
  height: number
  /** Width of the pocket (the small card plus both clearances). */
  pocketWidth: number
  /** Depth of the pocket (the stack plus both clearances). */
  pocketDepth: number
  /** z of the pocket floor (its top face). */
  pocketFloorZ: number
  /** Thickness of the pocket's front wall. */
  frontWall: number
  /** Thickness of the pocket's back wall. */
  backWall: number
  /** z where the pocket front and back walls stop. */
  rimZ: number
}

/** Floating point slack for the derived-dimension comparisons. */
const TOLERANCE = 1e-9

/**
 * Derives the dimensions of a mini-card adapter: the body is as wide as the
 * dice holder's (both lock into the same slots), the pocket holds the stack
 * with a print-tolerance clearance on every side, and the front and the back
 * wall of the pocket are the dice holder's walls (1.6 mm in front, 1.2 mm at
 * the back).
 */
export function gameBoxMiniCardAdapterFrame(
  options: GameBoxMiniCardAdapterOptions,
): GameBoxMiniCardAdapterFrame {
  const bodyWidth = gameBoxHolderBodyWidth(options.cardWidth)
  const thickness = gameBoxMiniCardAdapterThickness(options.stackThickness)
  const pocketWidth =
    options.miniCardWidth + 2 * GAME_BOX_CONFIGURATION.miniCardPocketClearance
  const pocketDepth =
    options.stackThickness + 2 * GAME_BOX_CONFIGURATION.miniCardPocketClearance
  return {
    bodyWidth,
    outerWidth: gameBoxHolderOuterWidth(options.cardWidth),
    thickness,
    height: options.cardHeight,
    pocketWidth,
    pocketDepth,
    pocketFloorZ:
      options.cardHeight -
      options.miniCardHeight -
      GAME_BOX_CONFIGURATION.miniCardStackTopMargin,
    frontWall: GAME_BOX_CONFIGURATION.miniCardFrontWall,
    backWall: GAME_BOX_CONFIGURATION.miniCardBackWall,
    rimZ: options.cardHeight - GAME_BOX_CONFIGURATION.miniCardRimDrop,
  }
}

/**
 * The tenons of the adapter: the shared tenon code (`tenon.ts`) builds them,
 * so the adapter locks into the box slots exactly like the dice holder.
 */
function adapterTenonFrame(
  frame: GameBoxMiniCardAdapterFrame,
): GameBoxHolderTenonFrame {
  return {
    bodyHalfWidth: frame.bodyWidth / 2,
    tenonOuterHalfWidth: frame.outerWidth / 2,
    tenonThickness: GAME_BOX_CONFIGURATION.dividerPlateThickness,
    centres: gameBoxHolderTenonCentres(frame.thickness),
    height: frame.height,
  }
}

/**
 * Builds the mini-card adapter: a body with a top-open pocket for the small
 * card stack, a solid riser below the pocket, front and back walls that stop
 * short of the top so the stack can be pulled out, and two tenons on each
 * side that lock into the divider slots of the box walls. The adapter is
 * built in its print orientation: standing upright, opening up, z ≥ 0.
 *
 * Everything below the pocket is solid, so the full body cross-section forms
 * the bottom face. The slicer's infill setting controls its material.
 */
export function buildGameBoxMiniCardAdapter(
  options: GameBoxMiniCardAdapterOptions,
): Shape3D {
  const frame = gameBoxMiniCardAdapterFrame(options)
  // The riser carries the whole stack; validation keeps it above the shared
  // wall minimum, and a direct caller outside the contract is rejected the
  // same way the dice holder rejects an impossible layout.
  if (frame.pocketFloorZ < GAME_BOX_CONFIGURATION.miniCardWall - TOLERANCE) {
    throw new Error('GAME_BOX_GEOMETRY_INVALID:adapter-riser')
  }
  // The two tenons must stand in two different slots, so the adapter needs
  // room for a whole slot between them.
  if (
    gameBoxHolderTenonSpan(frame.thickness) <
    CARD_BOX_CONFIGURATION.dividerSlotPitch
  ) {
    throw new Error('GAME_BOX_GEOMETRY_INVALID:adapter-tenon-span')
  }
  const {
    bodyWidth,
    thickness,
    height,
    pocketWidth,
    pocketFloorZ,
    frontWall,
    backWall,
    rimZ,
  } = frame

  let shape = makeBox(
    [-bodyWidth / 2, 0, 0],
    [bodyWidth / 2, thickness, height],
  ) as Shape3D
  try {
    // The pocket, open at the top: the stack slides in with a clearance on
    // every side, between the 1.6 mm front and the 1.2 mm back wall.
    shape = cutShape(
      shape,
      makeBox(
        [-pocketWidth / 2, frontWall, pocketFloorZ],
        [pocketWidth / 2, thickness - backWall, height + 1],
      ) as Shape3D,
    )
    // The grip gap: the front and back walls stop `miniCardRimDrop` below
    // the top, so the top of the stack stands proud between the two side
    // walls and can be pulled out by its edges.
    shape = cutShape(
      shape,
      makeBox(
        [-pocketWidth / 2, -0.01, rimZ],
        [pocketWidth / 2, thickness + 0.01, height + 1],
      ) as Shape3D,
    )
    // The tenons that lock the adapter into the divider slots of the walls.
    shape = addGameBoxHolderTenons(shape, adapterTenonFrame(frame))
    return shape
  } catch (error) {
    deleteShape(shape)
    throw error
  }
}
