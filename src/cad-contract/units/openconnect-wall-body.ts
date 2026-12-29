import {
  openConnectGridOffsets,
  type OpenConnectAlignmentParameters,
} from './openconnect-alignment'

export type OpenConnectWallBodyPoint2D = [number, number]
export type OpenConnectWallBodyPoint3D = [number, number, number]

export type OpenConnectWallBodyConfiguration = {
  gridPitch: number
  rearThickness: number
  fusionOverlap: number
}

export type OpenConnectWallBodyDimensions = {
  bodyWidth: number
  bodyDepth: number
  bodyThickness: number
}

export type OpenConnectWallBodyInterface = {
  rearInterfaceWidth: number
  rearInterfaceHeight: number
  connectorColumns: number
  connectorRows: number
  installedBodyPivotZ: number
}

export type OpenConnectWallBodyLayout = OpenConnectWallBodyDimensions &
  OpenConnectWallBodyInterface

export function openConnectWallBodyCentersForAxis(
  count: number,
  pitch: number,
): number[] {
  const first = -((count - 1) * pitch) / 2
  return Array.from({ length: count }, (_, index) => first + index * pitch)
}

function completedGridCountFor(span: number, gridPitch: number): number {
  return Math.max(1, Math.floor(span / gridPitch))
}

// The rear interface spans the body width; its height is at least one pitch
// cell. The body pivots about Z so the tilted body meets the rear plate.
export function openConnectWallBodyInterfaceFor(
  dimensions: OpenConnectWallBodyDimensions,
  tiltAngle: number,
  configuration: OpenConnectWallBodyConfiguration,
): OpenConnectWallBodyInterface {
  const rearInterfaceWidth = dimensions.bodyWidth
  const rearInterfaceHeight = Math.max(
    configuration.gridPitch,
    dimensions.bodyThickness,
  )
  const radians = (tiltAngle * Math.PI) / 180
  return {
    rearInterfaceWidth,
    rearInterfaceHeight,
    connectorColumns: completedGridCountFor(
      rearInterfaceWidth,
      configuration.gridPitch,
    ),
    connectorRows: completedGridCountFor(
      rearInterfaceHeight,
      configuration.gridPitch,
    ),
    installedBodyPivotZ: -configuration.rearThickness * Math.tan(radians),
  }
}

export function openConnectWallBodyTiltAxisFor(
  tiltAngle: number,
): OpenConnectWallBodyPoint3D {
  const radians = (tiltAngle * Math.PI) / 180
  return [0, -Math.sin(radians), Math.cos(radians)]
}

export function openConnectWallBodySlotOriginsFor(
  layout: OpenConnectWallBodyInterface,
  configuration: OpenConnectWallBodyConfiguration,
  alignment: OpenConnectAlignmentParameters,
): OpenConnectWallBodyPoint3D[] {
  const offset = openConnectGridOffsets(
    layout.rearInterfaceWidth,
    layout.rearInterfaceHeight,
    layout.connectorColumns,
    layout.connectorRows,
    configuration.gridPitch,
    alignment,
  )
  const origins: OpenConnectWallBodyPoint3D[] = []
  for (let row = 0; row < layout.connectorRows; row++) {
    const rowFromBottom = layout.connectorRows - row - 0.5
    const slotZ = offset.z + rowFromBottom * configuration.gridPitch
    for (let column = 0; column < layout.connectorColumns; column++) {
      const slotX = offset.x + (column + 0.5) * configuration.gridPitch
      origins.push([slotX, configuration.rearThickness, slotZ])
    }
  }
  return origins
}

// Rear-interface corners after the print-frame tilt about the body pivot.
export function openConnectWallBodyPrintInterfaceCornersFor(
  layout: OpenConnectWallBodyInterface,
  tiltAngle: number,
  configuration: OpenConnectWallBodyConfiguration,
): OpenConnectWallBodyPoint3D[] {
  const radians = (tiltAngle * Math.PI) / 180
  const cosine = Math.cos(radians)
  const sine = Math.sin(radians)
  const pivotZ = layout.installedBodyPivotZ
  const corners: OpenConnectWallBodyPoint3D[] = []
  for (const x of [
    -layout.rearInterfaceWidth / 2,
    layout.rearInterfaceWidth / 2,
  ]) {
    for (const y of [0, configuration.rearThickness]) {
      for (const z of [0, layout.rearInterfaceHeight]) {
        const relativeZ = z - pivotZ
        corners.push([
          x,
          y * cosine + relativeZ * sine,
          -y * sine + relativeZ * cosine,
        ])
      }
    }
  }
  return corners
}

// Maps a point from the flat body frame into installed coordinates.
export function openConnectWallBodyInstalledPointFor(
  point: OpenConnectWallBodyPoint3D,
  tiltAngle: number,
  installedBodyPivotZ: number,
): OpenConnectWallBodyPoint3D {
  const radians = (tiltAngle * Math.PI) / 180
  const cosine = Math.cos(radians)
  const sine = Math.sin(radians)
  const [x, y, z] = point
  return [x, y * cosine - z * sine, y * sine + z * cosine + installedBodyPivotZ]
}

// Corner points of the tilted body, rear interface and transition wedge.
export function openConnectWallBodyInstalledPointsFor(
  layout: OpenConnectWallBodyLayout,
  tiltAngle: number,
  configuration: OpenConnectWallBodyConfiguration,
): OpenConnectWallBodyPoint3D[] {
  const radians = (tiltAngle * Math.PI) / 180
  const cosine = Math.cos(radians)
  const sine = Math.sin(radians)
  const points: OpenConnectWallBodyPoint3D[] = []

  for (const x of [-layout.bodyWidth / 2, layout.bodyWidth / 2]) {
    for (const y of [-layout.bodyDepth, 0]) {
      for (const z of [0, layout.bodyThickness]) {
        points.push(
          openConnectWallBodyInstalledPointFor(
            [x, y, z],
            tiltAngle,
            layout.installedBodyPivotZ,
          ),
        )
      }
    }
  }

  for (const x of [
    -layout.rearInterfaceWidth / 2,
    layout.rearInterfaceWidth / 2,
  ]) {
    for (const y of [0, configuration.rearThickness]) {
      for (const z of [0, layout.rearInterfaceHeight]) points.push([x, y, z])
    }
  }

  const upperY = -layout.bodyThickness * sine
  const upperZ = layout.installedBodyPivotZ + layout.bodyThickness * cosine
  const transitionProfile: OpenConnectWallBodyPoint2D[] = [
    [0, layout.installedBodyPivotZ],
    [configuration.rearThickness, 0],
    [
      configuration.rearThickness,
      Math.max(upperZ, configuration.fusionOverlap),
    ],
    [upperY - configuration.fusionOverlap, upperZ],
  ]
  for (const x of [-layout.bodyWidth / 2, layout.bodyWidth / 2]) {
    for (const [y, z] of transitionProfile) points.push([x, y, z])
  }
  return points
}

export function openConnectWallBodyBoundsForPoints(
  points: readonly OpenConnectWallBodyPoint3D[],
) {
  return {
    min: [
      Math.min(...points.map(([x]) => x)),
      Math.min(...points.map(([, y]) => y)),
      Math.min(...points.map(([, , z]) => z)),
    ] as OpenConnectWallBodyPoint3D,
    max: [
      Math.max(...points.map(([x]) => x)),
      Math.max(...points.map(([, y]) => y)),
      Math.max(...points.map(([, , z]) => z)),
    ] as OpenConnectWallBodyPoint3D,
  }
}
