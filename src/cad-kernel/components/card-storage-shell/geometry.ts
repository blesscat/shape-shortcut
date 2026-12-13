import type { CardBoxParameters } from '../../../cad-contract/units'

/**
 * Plain geometry input for the shared card-storage shell part builders (mm).
 *
 * Components that build on the shell (for example `game-box`) compute their
 * own parameter set and hand it over as geometry, so the builders never
 * depend on a `CardBoxParameters` snapshot.
 */
export type CardBoxGeometry = {
  /** Card width; the interior width adds the fixed 0.5 mm sheet allowance. */
  cardWidth: number
  /** Card height, which is also the interior height. */
  cardHeight: number
  /** Storage depth of the cavity. */
  storageDepth: number
}

/**
 * Geometry subset of a card-shaped parameter snapshot: the three fields the
 * box, lid and divider builders read. The remaining parameters (art, text,
 * tab position) belong to the front end of the component that builds on the
 * shell.
 */
export function cardBoxGeometryOf(
  parameters: CardBoxParameters,
): CardBoxGeometry {
  return {
    cardWidth: parameters.cardWidth,
    cardHeight: parameters.cardHeight,
    storageDepth: parameters.storageDepth,
  }
}
