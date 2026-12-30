import { describe, expect, it } from 'vitest'
import {
  OPENGRID_OPENCONNECT_ORGANIZER_CONFIGURATION as configuration,
  openConnectWallBodyCentersForAxis,
  openConnectWallBodyInterfaceFor,
  openConnectWallBodySlotOriginsFor,
} from '../../src/cad-contract/units'

const pitch = configuration.gridPitch

function interfaceFor(bodyWidth: number, bodyThickness: number, tiltAngle = 0) {
  return openConnectWallBodyInterfaceFor(
    { bodyWidth, bodyDepth: 30, bodyThickness },
    tiltAngle,
    configuration,
  )
}

describe('OpenConnect wall body helpers', () => {
  it('centres cavity centres around zero', () => {
    expect(openConnectWallBodyCentersForAxis(3, 10)).toEqual([-10, 0, 10])
  })

  it('grows connector cells only at whole pitch spans', () => {
    expect(interfaceFor(pitch * 2 - 0.1, pitch + 12)).toMatchObject({
      connectorColumns: 1,
      connectorRows: 1,
      rearInterfaceHeight: pitch + 12,
    })
    expect(interfaceFor(pitch * 2, pitch * 2)).toMatchObject({
      connectorColumns: 2,
      connectorRows: 2,
    })
  })

  it('places slot origins on the rear plate, one per connector cell', () => {
    const layout = interfaceFor(pitch, 20)
    expect(
      openConnectWallBodySlotOriginsFor(layout, configuration, {}),
    ).toEqual([[0, configuration.rearThickness, pitch / 2]])
  })

  it('shifts slot origins into spare interface space by alignment', () => {
    const layout = interfaceFor(pitch + 10, pitch + 10)
    const originFor = (alignment: {
      openConnectHorizontalAlignment: 'left' | 'right'
      openConnectVerticalAlignment: 'top' | 'bottom'
    }) =>
      openConnectWallBodySlotOriginsFor(layout, configuration, alignment)[0]!
    const topLeft = originFor({
      openConnectHorizontalAlignment: 'left',
      openConnectVerticalAlignment: 'top',
    })
    const bottomRight = originFor({
      openConnectHorizontalAlignment: 'right',
      openConnectVerticalAlignment: 'bottom',
    })
    expect(bottomRight[0] - topLeft[0]).toBeCloseTo(10, 9)
    expect(topLeft[2] - bottomRight[2]).toBeCloseTo(10, 9)
  })

  it('pivots the tilted body down by the rear plate thickness at 45°', () => {
    expect(interfaceFor(pitch, 20, 45).installedBodyPivotZ).toBeCloseTo(
      -configuration.rearThickness,
      9,
    )
  })
})
