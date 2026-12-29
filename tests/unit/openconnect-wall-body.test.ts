import { describe, expect, it } from 'vitest'
import {
  openConnectWallBodyCentersForAxis,
  openConnectWallBodyInterfaceFor,
  openConnectWallBodySlotOriginsFor,
} from '../../src/cad-contract/units'

const configuration = { gridPitch: 28, rearThickness: 3.2, fusionOverlap: 0.05 }

describe('OpenConnect wall body helpers', () => {
  it('centres cavity centres around zero', () => {
    expect(openConnectWallBodyCentersForAxis(3, 10)).toEqual([-10, 0, 10])
  })

  it('grows connector cells only at whole 28 mm spans', () => {
    const interfaceFor = (bodyWidth: number, bodyThickness: number) =>
      openConnectWallBodyInterfaceFor(
        { bodyWidth, bodyDepth: 30, bodyThickness },
        0,
        configuration,
      )
    expect(interfaceFor(55.9, 40)).toMatchObject({
      connectorColumns: 1,
      connectorRows: 1,
      rearInterfaceHeight: 40,
    })
    expect(interfaceFor(56, 56)).toMatchObject({
      connectorColumns: 2,
      connectorRows: 2,
    })
  })

  it('places slot origins on the rear plate, one per connector cell', () => {
    const layout = openConnectWallBodyInterfaceFor(
      { bodyWidth: 28, bodyDepth: 30, bodyThickness: 20 },
      0,
      configuration,
    )
    expect(
      openConnectWallBodySlotOriginsFor(layout, configuration, {}),
    ).toEqual([[0, 3.2, 14]])
  })

  it('pivots the tilted body down the rear plate thickness', () => {
    const layout = openConnectWallBodyInterfaceFor(
      { bodyWidth: 28, bodyDepth: 30, bodyThickness: 20 },
      45,
      configuration,
    )
    expect(layout.installedBodyPivotZ).toBeCloseTo(-3.2, 9)
  })
})
