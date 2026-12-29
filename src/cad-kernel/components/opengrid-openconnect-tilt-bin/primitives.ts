import { Sketcher, type Shape3D } from 'replicad'
import { deleteShape } from '../../lifetime/dispose'
import { openConnectWallBodyApplyOwnedTransforms } from '../shared/openconnect-wall-body'

export type TiltBinPoint2D = [number, number]
export type TiltBinPoint3D = [number, number, number]

/** Axis a cone points along, from its base toward its tip. */
export type TiltBinConeAxis = '+x' | '-x' | '-y'

/**
 * A polygon drawn in the installed `(y, z)` plane and extruded along +X from
 * `xStart` to `xEnd`. Rails, grooves, and gable reliefs are built this way.
 */
export function prismAlongX(
  points: readonly TiltBinPoint2D[],
  xStart: number,
  xEnd: number,
): Shape3D {
  const sketcher = new Sketcher('YZ', [xStart, 0, 0])
  let sketch: ReturnType<Sketcher['close']> | null = null
  try {
    const [first, ...rest] = points
    sketcher.movePointerTo([...first!])
    for (const point of rest) sketcher.lineTo([...point])
    sketch = sketcher.close()
    return sketch.extrude(xEnd - xStart, { extrusionDirection: [1, 0, 0] })
  } finally {
    deleteShape(sketch)
    sketcher.delete()
  }
}

// A cone frustum on +Z with its base on z = 0. A zero tip radius gives a
// pointed cone.
function coneFrustumOnZ(
  baseRadius: number,
  tipRadius: number,
  height: number,
): Shape3D {
  const sketcher = new Sketcher('XZ')
  let sketch: ReturnType<Sketcher['close']> | null = null
  try {
    sketcher.movePointerTo([0, 0])
    sketcher.lineTo([baseRadius, 0])
    sketcher.lineTo([tipRadius, height])
    if (tipRadius > 0) sketcher.lineTo([0, height])
    sketch = sketcher.close()
    return sketch.revolve([0, 0, 1])
  } finally {
    deleteShape(sketch)
    sketcher.delete()
  }
}

const AXIS_ROTATIONS: Record<
  TiltBinConeAxis,
  { degrees: number; axis: TiltBinPoint3D }
> = {
  '+x': { degrees: 90, axis: [0, 1, 0] },
  '-x': { degrees: -90, axis: [0, 1, 0] },
  '-y': { degrees: 90, axis: [1, 0, 0] },
}

/** A cone frustum whose base centre is `base`, pointing along `axis`. */
export function coneFrustum(
  baseRadius: number,
  tipRadius: number,
  height: number,
  base: TiltBinPoint3D,
  axis: TiltBinConeAxis,
): Shape3D {
  const rotation = AXIS_ROTATIONS[axis]
  return openConnectWallBodyApplyOwnedTransforms(
    coneFrustumOnZ(baseRadius, tipRadius, height),
    [
      (current) => current.rotate(rotation.degrees, [0, 0, 0], rotation.axis),
      (current) => current.translate(base[0], base[1], base[2]),
    ],
  )
}
