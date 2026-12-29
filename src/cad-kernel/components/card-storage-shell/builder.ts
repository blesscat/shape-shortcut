import { type Shape3D } from 'replicad'
import { deleteShape } from '../../lifetime/dispose'

/**
 * Flips the lid 180° around X so its flat plate top lies on the bed and
 * translates it to z ≥ 0 (print orientation).
 */
export function flipLidForPrint(lid: Shape3D): Shape3D {
  const flipped = lid.rotate(180, [0, 0, 0], [1, 0, 0])
  if (flipped !== lid) deleteShape(lid)
  const bottomZ = flipped.boundingBox.bounds[0]![2]!
  const placed = flipped.translate(0, 0, -bottomZ)
  if (placed !== flipped) deleteShape(flipped)
  return placed
}
