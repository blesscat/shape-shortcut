import { afterAll, describe, expect, it } from 'vitest'
import type { Shape3D } from 'replicad'
import {
  openGridOpenConnectTiltBinLayoutFor,
  type OpenGridOpenConnectTiltBinLayout,
  type OpenGridOpenConnectTiltBinParameters,
} from '../../src/cad-contract/units'
import { buildTiltBinInstalledBackplate } from '../../src/cad-kernel/components/opengrid-openconnect-tilt-bin/backplate'
import { buildTiltBin } from '../../src/cad-kernel/components/opengrid-openconnect-tilt-bin/bin'
import {
  buildTiltBinInstalledHousing,
  tiltBinHousingFacesY,
} from '../../src/cad-kernel/components/opengrid-openconnect-tilt-bin/housing'
import {
  binOverlapWith,
  context,
  deleteShape,
  motionPoses,
  OVERLAP_LIMIT,
  parameters,
  posedBin,
  useTiltBinOpenCascade,
} from './opengrid-openconnect-tilt-bin-motion.utils'

useTiltBinOpenCascade()

describe('tilt bin motion through closed, slid, and tilted states', () => {
  const backplates = new Map<string, Shape3D>()

  afterAll(() => {
    backplates.forEach(deleteShape)
  })

  async function backplateFor(
    value: OpenGridOpenConnectTiltBinParameters,
    layout: OpenGridOpenConnectTiltBinLayout,
  ): Promise<Shape3D> {
    const key = [
      value.cols,
      value.rows,
      value.wallThickness,
      value.clearance,
      value.openConnectDirection,
    ].join(':')
    const cached = backplates.get(key)
    if (cached) return cached
    const built = await buildTiltBinInstalledBackplate(value, layout, context())
    backplates.set(key, built)
    return built
  }

  const matrix = [40, 60, 80, 100].flatMap((depth) =>
    [
      [2, 2],
      [4, 3],
    ].flatMap(([cols, rows]) =>
      [0.15, 0.3, 0.6].flatMap((clearance) =>
        (['opengrid-lite', 'flat'] as const).flatMap((topSurface) =>
          (['down', 'left'] as const).map((openConnectDirection) => ({
            depth,
            cols: cols!,
            rows: rows!,
            clearance,
            topSurface,
            openConnectDirection,
          })),
        ),
      ),
    ),
  )

  it.each(matrix)(
    'moves the bin without touching the housing or the plate: %o',
    async (overrides) => {
      const value = parameters(overrides)
      const layout = openGridOpenConnectTiltBinLayoutFor(value)
      const backplate = await backplateFor(value, layout)
      const housing = await buildTiltBinInstalledHousing(
        value,
        layout,
        context(),
      )
      const bin = buildTiltBin(layout)
      try {
        for (const pose of motionPoses(value, layout)) {
          expect(
            binOverlapWith(housing, bin, layout, pose),
            JSON.stringify(pose),
          ).toBeLessThan(OVERLAP_LIMIT)
          expect(
            binOverlapWith(backplate, bin, layout, pose),
            JSON.stringify(pose),
          ).toBeLessThan(OVERLAP_LIMIT)
        }
        const closed = posedBin(bin, layout, { slide: 0, tiltDegrees: 0 })
        const binBox = closed.boundingBox
        try {
          const front = tiltBinHousingFacesY(layout).front
          expect(Math.abs(binBox.bounds[0][1] - front)).toBeLessThanOrEqual(
            0.01,
          )
        } finally {
          binBox.delete()
          deleteShape(closed)
        }
      } finally {
        deleteShape(housing)
        deleteShape(bin)
      }
    },
  )
})
