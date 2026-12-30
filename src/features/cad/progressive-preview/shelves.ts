import { OPENGRID_CONFIGURATION } from '../../../cad-contract/units/opengrid'
import { boardPreview } from './components'
import {
  OPENGRID_OPEN_SHELF_CONFIGURATION as SHELF,
  openGridOpenShelfFootprintFor,
  openGridOpenShelfTopOuterRearZFor,
  openGridOpenShelfShelfLowerSurfaceZFor,
  openGridOpenShelfShelfCountFor,
  openGridOpenShelfDividerCentersFor,
  type OpenGridOpenShelfParameters,
} from '../../../cad-contract/units/opengrid-open-shelf'
import {
  OPENGRID_OPENCONNECT_SHELF_CONFIGURATION as CONNECT,
  openGridOpenConnectShelfWidthFor,
  openGridOpenConnectShelfDepthFor,
  openGridOpenConnectShelfRearHeightFor,
  type OpenGridOpenConnectShelfParameters,
} from '../../../cad-contract/units/opengrid-openconnect-shelf'
import {
  openGridOpenConnectOrganizerLayoutFor,
  OPENGRID_OPENCONNECT_ORGANIZER_CONFIGURATION as ORGANIZER,
  type OpenGridOpenConnectOrganizerParameters,
} from '../../../cad-contract/units/opengrid-openconnect-organizer'
import {
  openGridOpenConnectHolderBottomTaperFor,
  openGridOpenConnectHolderCompartmentEnvelopeFor,
  openGridOpenConnectHolderLayoutFor,
  openGridOpenConnectHolderTaperInsetAt,
  OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION as HOLDER,
  type OpenGridOpenConnectHolderBottomTaper,
  type OpenGridOpenConnectHolderLayout,
  type OpenGridOpenConnectHolderParameters,
} from '../../../cad-contract/units/opengrid-openconnect-holder'
import {
  tissueBoxLayout,
  tissueBoxPrintPoint,
  type TissueBoxParameters,
} from '../../../cad-contract/units/opengrid-openconnect-tissue-box'
import { cavityOutline } from './containers'
import {
  ellipse,
  rectangle,
  extrude,
  slab,
  sideProfile,
  transform,
  type Point2,
  type PreviewDescription,
  type PreviewSolid,
} from './description'

export function shelfPreview(
  p: OpenGridOpenShelfParameters,
): PreviewDescription {
  const [width, depth] = openGridOpenShelfFootprintFor(p)
  const rear = openGridOpenShelfTopOuterRearZFor(p)
  const side: Point2[] = [
    [-depth / 2, 0],
    [depth / 2, 0],
    [depth / 2, rear],
    [-depth / 2, p.height],
  ]
  const pieces: PreviewSolid[] = [
    slab(width, depth, SHELF.bottomThickness),
    sideProfile(side, -width / 2, SHELF.outerWallThickness),
    sideProfile(
      side,
      width / 2 - SHELF.outerWallThickness,
      SHELF.outerWallThickness,
    ),
    slab(
      width,
      SHELF.backboardThickness,
      rear,
      0,
      depth / 2 - SHELF.backboardThickness / 2,
    ),
  ]
  const plate = (front: number, back: number, thickness: number) =>
    sideProfile(
      [
        [-depth / 2, front - thickness],
        [depth / 2, back - thickness],
        [depth / 2, back],
        [-depth / 2, front],
      ],
      -width / 2,
      width,
    )
  pieces.push(plate(p.height, rear, SHELF.outerWallThickness))
  for (let i = 1; i <= openGridOpenShelfShelfCountFor(p); i++) {
    const [front, back] = openGridOpenShelfShelfLowerSurfaceZFor(p, i)
    pieces.push(
      plate(
        front + SHELF.innerPlateThickness,
        back + SHELF.innerPlateThickness,
        SHELF.innerPlateThickness,
      ),
    )
  }
  for (const x of openGridOpenShelfDividerCentersFor(p))
    pieces.push(
      sideProfile(
        side,
        x - SHELF.innerPlateThickness / 2,
        SHELF.innerPlateThickness,
      ),
    )
  return pieces
}

export function connectShelfPreview(
  p: OpenGridOpenConnectShelfParameters,
): PreviewDescription {
  const width = openGridOpenConnectShelfWidthFor(p),
    depth = openGridOpenConnectShelfDepthFor(p),
    height = openGridOpenConnectShelfRearHeightFor(p)
  const radians = (p.angle * Math.PI) / 180,
    sine = Math.sin(radians),
    cosine = Math.cos(radians)
  const board = boardPreview({
    ...OPENGRID_CONFIGURATION.defaultParameters,
    variant: 'Full',
    rows: p.rows,
    columns: p.columns,
  })
  const pieces: PreviewSolid[] = board.map((solid) =>
    transform(solid, ([x, y, z]) => [
      x,
      y - depth / 2,
      z + height - CONNECT.fullThickness,
    ]),
  )
  pieces.push(
    slab(width, CONNECT.rearThickness, height, 0, CONNECT.rearThickness / 2),
  )
  const profile: Point2[] = [
    [-depth, depth * Math.tan(radians)],
    [0, 0],
    [0, height - CONNECT.fullThickness],
    [-depth, height - CONNECT.fullThickness],
  ]
  for (let i = 0; i <= p.columns; i++) {
    const x = Math.min(
      width / 2 - CONNECT.supportThickness,
      -width / 2 + i * CONNECT.gridPitch,
    )
    pieces.push(sideProfile(profile, x, CONNECT.supportThickness))
  }
  for (let row = 1; row <= p.rows; row++) {
    const center = -row * CONNECT.gridPitch + CONNECT.supportThickness / 2
    const front = center - CONNECT.supportThickness / 2
    const back = center + CONNECT.supportThickness / 2
    pieces.push(
      sideProfile(
        [
          [front, -front * Math.tan(radians)],
          [back, -back * Math.tan(radians)],
          [back, height - CONNECT.fullThickness],
          [front, height - CONNECT.fullThickness],
        ],
        -width / 2,
        width,
      ),
    )
  }
  return pieces.map((solid) =>
    transform(solid, ([x, y, z]) => [
      x,
      y * cosine - z * sine,
      y * sine + z * cosine,
    ]),
  )
}

export function connectOrganizerPreview(
  p: OpenGridOpenConnectOrganizerParameters,
): PreviewDescription {
  const l = openGridOpenConnectOrganizerLayoutFor(p)
  const pieces: PreviewSolid[] = [
    slab(l.bodyWidth, l.bodyDepth, p.bottomThickness, 0, -l.bodyDepth / 2),
  ]
  const hole = cavityOutline(p)
  for (const [x, centeredY] of l.cavityCenters) {
    const y = centeredY - l.bodyDepth / 2
    const left =
      x - l.cavityPitch[0] / 2 <= -l.requiredSpan.x / 2
        ? -l.bodyWidth / 2
        : x - l.cavityPitch[0] / 2
    const right =
      x + l.cavityPitch[0] / 2 >= l.requiredSpan.x / 2
        ? l.bodyWidth / 2
        : x + l.cavityPitch[0] / 2
    const bottom =
      centeredY - l.cavityPitch[1] / 2 <= -l.requiredSpan.y / 2
        ? -l.bodyDepth
        : y - l.cavityPitch[1] / 2
    const top =
      centeredY + l.cavityPitch[1] / 2 >= l.requiredSpan.y / 2
        ? 0
        : y + l.cavityPitch[1] / 2
    pieces.push(
      extrude(
        [
          [left, bottom],
          [right, bottom],
          [right, top],
          [left, top],
        ],
        hole.map(([u, v]) => [u + x, v + y]),
        p.holeDepth,
        p.bottomThickness,
      ),
    )
  }
  const radians = (-p.tiltAngle * Math.PI) / 180,
    sine = Math.sin(radians),
    cosine = Math.cos(radians)
  const rear = slab(
    l.rearInterfaceWidth,
    ORGANIZER.rearThickness,
    l.rearInterfaceHeight,
    0,
    ORGANIZER.rearThickness / 2,
  )
  pieces.push(
    transform(rear, ([x, y, z]) => [
      x,
      y * cosine - (z - l.installedBodyPivotZ) * sine,
      y * sine + (z - l.installedBodyPivotZ) * cosine,
    ]),
  )
  return pieces
}

type HolderExtent = { x: number; y: number }

function holderCompartmentOutline(
  p: OpenGridOpenConnectHolderParameters,
  size: HolderExtent,
): Point2[] {
  if (p.compartmentShape === 'rectangle') return rectangle(size.x, size.y)
  return ellipse(size.x, size.y)
}

type HolderCellBounds = {
  left: number
  right: number
  front: number
  rear: number
}

// Each cell reaches halfway to its neighbours; an outermost cell reaches the
// body edge instead, so the outer walls (and any tile-multiple spare width)
// belong to the edge cells. A `body` taper moves the left, right and front
// body edges in by `outerInset`; the rear stays on the wall.
function holderCellBoundsFor(
  l: OpenGridOpenConnectHolderLayout,
  x: number,
  y: number,
  outerInset: HolderExtent,
): HolderCellBounds {
  const [pitchX, pitchY] = l.compartmentPitch
  const groupY = y + l.bodyDepth / 2
  const isLeftEdge = x - pitchX / 2 <= -l.spanX / 2
  const isRightEdge = x + pitchX / 2 >= l.spanX / 2
  const isFrontEdge = groupY - pitchY / 2 <= -l.spanY / 2
  const isRearEdge = groupY + pitchY / 2 >= l.spanY / 2
  return {
    left: isLeftEdge ? -l.bodyWidth / 2 + outerInset.x : x - pitchX / 2,
    right: isRightEdge ? l.bodyWidth / 2 - outerInset.x : x + pitchX / 2,
    front: isFrontEdge ? -l.bodyDepth + outerInset.y : y - pitchY / 2,
    rear: isRearEdge ? 0 : y + pitchY / 2,
  }
}

// A tapered compartment is previewed as this many stacked straight steps,
// each at the size its exact model has halfway up the step.
const HOLDER_TAPER_PREVIEW_STEPS = 3

type HolderPreviewLayer = {
  z: number
  height: number
  hole: HolderExtent
  outerInset: HolderExtent
}

function holderPreviewLayersFor(
  p: OpenGridOpenConnectHolderParameters,
  l: OpenGridOpenConnectHolderLayout,
  taper: OpenGridOpenConnectHolderBottomTaper | null,
): HolderPreviewLayer[] {
  const top = openGridOpenConnectHolderCompartmentEnvelopeFor(p)
  if (!taper) {
    return [
      {
        z: p.bottomThickness,
        height: p.compartmentHeight,
        hole: top,
        outerInset: { x: 0, y: 0 },
      },
    ]
  }
  const height = p.compartmentHeight / HOLDER_TAPER_PREVIEW_STEPS
  return Array.from({ length: HOLDER_TAPER_PREVIEW_STEPS }, (_, step) => {
    const z = p.bottomThickness + step * height
    const inset = openGridOpenConnectHolderTaperInsetAt(
      taper,
      l.bodyThickness,
      z + height / 2,
    )
    return {
      z,
      height,
      hole: { x: top.x - 2 * inset.x, y: top.y - 2 * inset.y },
      outerInset: bodyPreviewInsetFor(taper, inset),
    }
  })
}

function bodyPreviewInsetFor(
  taper: OpenGridOpenConnectHolderBottomTaper,
  inset: HolderExtent,
): HolderExtent {
  if (taper.mode !== 'body') return { x: 0, y: 0 }
  return inset
}

// The floor of a `body` taper, inset by the outer face at half its height.
function holderPreviewFloor(
  p: OpenGridOpenConnectHolderParameters,
  l: OpenGridOpenConnectHolderLayout,
  taper: OpenGridOpenConnectHolderBottomTaper | null,
): PreviewSolid {
  let inset: HolderExtent = { x: 0, y: 0 }
  if (taper?.mode === 'body') {
    inset = openGridOpenConnectHolderTaperInsetAt(
      taper,
      l.bodyThickness,
      p.bottomThickness / 2,
    )
  }
  const depth = l.bodyDepth - inset.y
  return slab(
    l.bodyWidth - 2 * inset.x,
    depth,
    p.bottomThickness,
    0,
    -depth / 2,
  )
}

// One extrusion per compartment cell (three stacked steps when tapered), a
// floor unless bottomless, and the vertical rear plate leaned back into the
// print frame. Corner rounding and receptacles are left to the exact model.
export function connectHolderPreview(
  p: OpenGridOpenConnectHolderParameters,
): PreviewDescription {
  const l = openGridOpenConnectHolderLayoutFor(p)
  const taper = openGridOpenConnectHolderBottomTaperFor(p)
  const pieces: PreviewSolid[] = []
  if (p.bottomThickness > 0) pieces.push(holderPreviewFloor(p, l, taper))
  for (const layer of holderPreviewLayersFor(p, l, taper)) {
    const hole = holderCompartmentOutline(p, layer.hole)
    for (const [x, y] of l.compartmentCenters) {
      const { left, right, front, rear } = holderCellBoundsFor(
        l,
        x,
        y,
        layer.outerInset,
      )
      pieces.push(
        extrude(
          [
            [left, front],
            [right, front],
            [right, rear],
            [left, rear],
          ],
          hole.map(([u, v]) => [u + x, v + y]),
          layer.height,
          layer.z,
        ),
      )
    }
  }
  const radians = (-p.tiltAngle * Math.PI) / 180,
    sine = Math.sin(radians),
    cosine = Math.cos(radians)
  const plate = slab(
    l.rearInterfaceWidth,
    HOLDER.rearThickness,
    l.rearInterfaceHeight,
    0,
    HOLDER.rearThickness / 2,
  )
  pieces.push(
    transform(plate, ([x, y, z]) => [
      x,
      y * cosine - (z - l.installedBodyPivotZ) * sine,
      y * sine + (z - l.installedBodyPivotZ) * cosine,
    ]),
  )
  return pieces
}

export function tissuePreview(p: TissueBoxParameters): PreviewDescription {
  const l = tissueBoxLayout(p)
  const wall = extrude(
    rectangle(l.width, l.depth),
    rectangle(p.x, p.y),
    l.height,
  )
  wall.origin = [0, l.depth / 2, 0]
  const bottom = extrude(
    rectangle(l.width, l.depth),
    rectangle(p.slotLength, p.slotWidth),
    p.bottomThickness,
  )
  bottom.origin = [0, l.depth / 2, 0]
  // Rear mounting plate follows the same slanted print-frame end planes.
  const rear = sideProfile(
    [
      [0, l.plateBottom],
      [l.plateThickness, ((-l.offsetY + l.plateThickness) * l.sine) / l.cosine],
      [
        l.plateThickness,
        (l.height - (l.offsetY - l.plateThickness) * l.sine) / l.cosine,
      ],
      [0, l.plateTop],
    ],
    -l.plateWidth / 2,
    l.plateWidth,
  )
  return [
    wall,
    bottom,
    transform(rear, (point) => tissueBoxPrintPoint(p, point)),
  ]
}
