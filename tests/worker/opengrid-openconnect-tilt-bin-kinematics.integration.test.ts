import { describe, expect, it } from 'vitest'
import { makeBox, measureVolume } from 'replicad'
import {
  OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION,
  openGridOpenConnectTiltBinLayoutFor,
} from '../../src/cad-contract/units'
import { buildTiltBin } from '../../src/cad-kernel/components/opengrid-openconnect-tilt-bin/bin'
import { tiltBinExactBoundsOf } from '../../src/cad-kernel/components/opengrid-openconnect-tilt-bin/quality'
import {
  buildTiltBinInstalledHousing,
  tiltBinHousingFacesY,
} from '../../src/cad-kernel/components/opengrid-openconnect-tilt-bin/housing'
import {
  tiltBinTrackHalfWidthAt,
  tiltBinTrackY,
} from '../../src/cad-kernel/components/opengrid-openconnect-tilt-bin/tracks'
import {
  binOverlapWith,
  CLEAR_VOLUME,
  context,
  degrees,
  deleteShape,
  isEmptyAt,
  isSolidAt,
  motionPoses,
  OVERLAP_LIMIT,
  parameters,
  pinFlankGap,
  posedBin,
  useTiltBinOpenCascade,
} from './opengrid-openconnect-tilt-bin-motion.utils'

useTiltBinOpenCascade()

const configuration = OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION

describe('tilt bin tilt stop, ceiling gap, and lateral play', () => {
  it.each([
    [40, 0.15, 'opengrid-lite'],
    [40, 0.15, 'flat'],
    [100, 0.6, 'opengrid-lite'],
    [100, 0.3, 'flat'],
  ] as const)(
    'keeps the tilting top edge out of the ceiling gap at depth %s, c %s, %s top',
    async (depth, clearance, topSurface) => {
      const value = parameters({ depth, clearance, topSurface })
      const layout = openGridOpenConnectTiltBinLayoutFor(value)
      const faces = tiltBinHousingFacesY(layout)
      const ceiling = layout.t + layout.Hi
      // R_max = 0, so the whole gap but 0.05 mm stays clear at every angle.
      const slab = makeBox(
        [-layout.Wi / 2, faces.front, ceiling - (2 * layout.c - 0.05)],
        [layout.Wi / 2, faces.interiorBack, ceiling],
      )
      const bin = buildTiltBin(layout)
      try {
        expect(layout.ceiling.maximumRise).toBe(0)
        for (const tiltDegrees of [0, 5, 10, 15, 20, 30, value.tiltAngle]) {
          expect(
            binOverlapWith(slab, bin, layout, {
              slide: layout.slideTravel,
              tiltDegrees,
            }),
            `tilt ${tiltDegrees}`,
          ).toBeLessThan(CLEAR_VOLUME)
        }
      } finally {
        deleteShape(slab)
        deleteShape(bin)
      }
    },
  )

  it.each([0.15, 0.3, 0.6])(
    'keeps a bin pressed against one wall clear and engaged at c %s',
    async (clearance) => {
      const value = parameters({ clearance })
      const layout = openGridOpenConnectTiltBinLayoutFor(value)
      const housing = await buildTiltBinInstalledHousing(
        value,
        layout,
        context(),
      )
      const bin = buildTiltBin(layout)
      try {
        // Pressed against either wall, the near-side pin reaches the track
        // bottom without overlap in every state.
        for (const shiftX of [clearance, -clearance]) {
          for (const pose of motionPoses(value, layout)) {
            expect(
              binOverlapWith(housing, bin, layout, pose, shiftX),
              `${shiftX} ${JSON.stringify(pose)}`,
            ).toBeLessThan(OVERLAP_LIMIT)
          }
        }
        // Near side: the full 1.2 mm projection; far side: 1.2 − 2c.
        // The pin projection is measured on the built bin, not copied.
        const binBounds = tiltBinExactBoundsOf(bin)
        const projection = (binBounds.max[0] - binBounds.min[0] - layout.Wb) / 2
        expect(projection).toBeCloseTo(configuration.pins.height, 6)
        const nearPenetration = projection
        const farPenetration = projection - 2 * clearance
        expect(nearPenetration).toBeGreaterThanOrEqual(
          configuration.track.depth - 1e-6,
        )
        expect(nearPenetration + farPenetration).toBeGreaterThanOrEqual(
          configuration.track.depth - 1e-6,
        )
        // The near-side pin alone stops the tilt at the arc end, once its
        // smaller 0.23 mm flank gap closes.
        const nearStop =
          value.tiltAngle +
          degrees(pinFlankGap(0) / configuration.pins.stopSpacing)
        const stopped = {
          slide: layout.slideTravel,
          tiltDegrees: nearStop + 1,
        }
        expect(
          binOverlapWith(housing, bin, layout, stopped, clearance),
        ).toBeGreaterThan(OVERLAP_LIMIT)
      } finally {
        deleteShape(housing)
        deleteShape(bin)
      }
    },
  )

  it.each([0.15, 0.6])(
    'meets the stop at the arc end within the pin play at c %s',
    async (clearance) => {
      const value = parameters({ clearance })
      const layout = openGridOpenConnectTiltBinLayoutFor(value)
      const housing = await buildTiltBinInstalledHousing(
        value,
        layout,
        context(),
      )
      const bin = buildTiltBin(layout)
      // The centred pin may turn past θm by its flank gap over the 10 mm arc
      // radius: 2.3° at c = 0.15 and 5.4° at c = 0.6.
      const play = degrees(
        pinFlankGap(clearance) / configuration.pins.stopSpacing,
      )
      try {
        expect(play).toBeLessThan(5.5)
        const beforeContact = {
          slide: layout.slideTravel,
          tiltDegrees: value.tiltAngle + play - 0.5,
        }
        expect(
          binOverlapWith(housing, bin, layout, beforeContact),
        ).toBeLessThan(OVERLAP_LIMIT)
        const placed = posedBin(bin, layout, {
          slide: layout.slideTravel,
          tiltDegrees: value.tiltAngle + play + 1,
        })
        const contact = housing.intersect(placed)
        const contactBox = contact.boundingBox
        try {
          expect(Math.abs(measureVolume(contact))).toBeGreaterThan(
            OVERLAP_LIMIT,
          )
          // The contact is in the side walls at the arc end, not elsewhere.
          const [min, max] = contactBox.bounds
          expect(Math.min(Math.abs(min[0]), Math.abs(max[0]))).toBeGreaterThan(
            layout.Wi / 2 - 0.01,
          )
          const arcEndY = tiltBinTrackY(layout, layout.stations.arcEnd.u)
          expect(Math.abs((min[1] + max[1]) / 2 - arcEndY)).toBeLessThan(3)
          expect(
            Math.abs((min[2] + max[2]) / 2 - layout.stations.arcEnd.z),
          ).toBeLessThan(3)
        } finally {
          contactBox.delete()
          deleteShape(contact)
          deleteShape(placed)
        }
      } finally {
        deleteShape(housing)
        deleteShape(bin)
      }
    },
  )
})

describe('tilt bin tracks, floor relief, and rear ramp', () => {
  it('cuts the pocket, tooth, detent, stop arc, and floor relief at their stations', async () => {
    const value = parameters({ topSurface: 'flat' })
    const layout = openGridOpenConnectTiltBinLayoutFor(value)
    const housing = await buildTiltBinInstalledHousing(value, layout, context())
    const stations = layout.stations
    const zP = layout.pinAxisHeight
    const run = (height: number) =>
      height / Math.tan((configuration.rampAngleDegrees * Math.PI) / 180)
    // A probe 0.6 mm into the right wall, across `u ± 0.05`.
    const inTrack = (u: number, z0: number, z1: number) => {
      const x = layout.Wi / 2 + 0.55
      const y = tiltBinTrackY(layout, u)
      return [
        [x, y - 0.05, z0],
        [x + 0.1, y + 0.05, z1],
      ] as [[number, number, number], [number, number, number]]
    }
    const flankAt = (depth: number) => zP - tiltBinTrackHalfWidthAt(depth)
    try {
      // The pivot pocket is open around the pin axis.
      expect(
        isEmptyAt(housing, ...inTrack(stations.pocket, zP - 0.3, zP + 0.3)),
      ).toBe(true)
      // The tooth top raises the lower flank in front of the pocket.
      const toothTop =
        stations.toothStart +
        run(configuration.liftOverToothHeight) +
        configuration.liftOverToothFlat / 2
      const flank = flankAt(0.6)
      expect(
        isSolidAt(
          housing,
          ...inTrack(
            toothTop,
            flank + 0.05,
            flank + configuration.liftOverToothHeight - 0.05,
          ),
        ),
      ).toBe(true)
      expect(
        isEmptyAt(
          housing,
          ...inTrack(
            stations.pocket,
            flank + 0.05,
            flank + configuration.liftOverToothHeight - 0.05,
          ),
        ),
      ).toBe(true)
      // The closed detent raises it in front of the stop pin.
      const detentTop =
        stations.closedDetentStart +
        run(configuration.closedDetentHeight) +
        configuration.closedDetentFlat / 2
      expect(
        isSolidAt(
          housing,
          ...inTrack(
            detentTop,
            flank + 0.05,
            flank + configuration.closedDetentHeight - 0.05,
          ),
        ),
      ).toBe(true)
      // The stop arc ends in a cap at the stop pin's tilted position.
      const arcEnd = stations.arcEnd
      expect(
        isEmptyAt(
          housing,
          ...inTrack(arcEnd.u, arcEnd.z - 0.3, arcEnd.z + 0.3),
        ),
      ).toBe(true)
      const beyond = (value.tiltAngle * Math.PI) / 180 + 0.25
      const radius = configuration.pins.stopSpacing
      const beyondU = stations.pocket - radius * Math.cos(beyond)
      const beyondZ = zP + radius * Math.sin(beyond)
      expect(
        isSolidAt(housing, ...inTrack(beyondU, beyondZ - 0.05, beyondZ + 0.05)),
      ).toBe(true)
      // Floor: gone in front of the relief start, intact behind it.
      const faces = tiltBinHousingFacesY(layout)
      expect(
        isEmptyAt(
          housing,
          [-layout.Wi / 2 + 0.1, faces.front, 0.05],
          [
            layout.Wi / 2 - 0.1,
            tiltBinTrackY(layout, stations.floorReliefStart) - 0.05,
            layout.t - 0.05,
          ],
        ),
      ).toBe(true)
      expect(
        isSolidAt(
          housing,
          [
            -layout.Wi / 2 + 0.1,
            tiltBinTrackY(layout, stations.floorReliefStart) + 0.05,
            0.05,
          ],
          [
            layout.Wi / 2 - 0.1,
            tiltBinTrackY(layout, stations.floorReliefStart) + 1,
            layout.t - 0.05,
          ],
        ),
      ).toBe(true)
    } finally {
      deleteShape(housing)
    }
  })

  it('lowers the bin rear top edge along the relief ramp', () => {
    const layout = openGridOpenConnectTiltBinLayoutFor(parameters())
    const bin = buildTiltBin(layout)
    const { drop, length } = configuration.bin.rearRelief
    const halfWidth = layout.Wb / 2
    const ramp = (lambda: number) => layout.Hb - drop * (1 - lambda / length)
    try {
      for (const lambda of [0.6, 7, 13]) {
        const top = ramp(lambda)
        // Side wall: solid just below the ramp, empty just above it.
        expect(
          isSolidAt(
            bin,
            [halfWidth - 1, -lambda - 0.05, top - 0.3],
            [halfWidth - 0.2, -lambda + 0.05, top - 0.1],
          ),
        ).toBe(true)
        expect(
          isEmptyAt(
            bin,
            [halfWidth - 1, -lambda - 0.05, top + 0.1],
            [halfWidth - 0.2, -lambda + 0.05, layout.Hb],
          ),
        ).toBe(true)
      }
      expect(
        isSolidAt(
          bin,
          [halfWidth - 1, -length - 1, layout.Hb - 0.2],
          [halfWidth - 0.2, -length - 0.5, layout.Hb - 0.05],
        ),
      ).toBe(true)
    } finally {
      deleteShape(bin)
    }
  })
})
