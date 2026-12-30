import {
  getOC,
  makeBox,
  makeCompound,
  measureArea,
  measureVolume,
  Solid,
  type Face,
  type Shape3D,
} from 'replicad'
import {
  boundsForOpenGridOpenConnectTiltBin,
  OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION,
  openGridOpenConnectTiltBinBackplatePrintPointFor,
  openGridOpenConnectTiltBinBedAreaFor,
  openGridOpenConnectTiltBinHousingPrintPointFor,
  openGridOpenConnectTiltBinLayoutFor,
  openGridOpenConnectTiltBinSlotOriginsFor,
  type ModelBounds,
  type OpenGridOpenConnectTiltBinLayout,
  type OpenGridOpenConnectTiltBinParameters,
  type OpenGridOpenConnectTiltBinPoint3D,
} from '../../../cad-contract/units'
import { openGridOpenConnectShelfSlotBoundsForOrigin } from '../opengrid-openconnect-shelf/slot'
import { openConnectWallBodyPlaceLockedSlot } from '../shared/openconnect-wall-body'
import { deleteShape } from '../../lifetime/dispose'
import type { TopAbs_ShapeEnum } from 'replicad-opencascadejs'
import { countSolids, isBRepValid } from '../../shape-query/solids'
import { orientTiltBinBackplateForPrint } from './backplate'
import { tiltBinHousingFacesY } from './housing'

type Point3D = OpenGridOpenConnectTiltBinPoint3D

type MeshLike = { bounds: { min: number[]; max: number[] } }

/** Outward normal below which a non-bed face needs support: `−sin 45° − 0.0001`. */
export const TILT_BIN_OVERHANG_NORMAL_Z_LIMIT = -0.7072

export type TiltBinOverhangExceptionName = 'slot-asset' | 'lite-cell'

export type TiltBinFaceRecord = {
  surfaceType: string
  minNormalZ: number
  min: Point3D
  max: Point3D
  area: number
}

export type TiltBinOverhangException = {
  name: TiltBinOverhangExceptionName
  matches: (face: TiltBinFaceRecord) => boolean
}

export type TiltBinOverhangScan = {
  bedArea: number
  offending: TiltBinFaceRecord[]
  exceptions: Record<TiltBinOverhangExceptionName, TiltBinFaceRecord[]>
}

export type OpenGridOpenConnectTiltBinQualityReport = {
  passed: boolean
  failures: string[]
  part: OpenGridOpenConnectTiltBinParameters['part']
  validBRep: boolean
  solidCount: number
  bounds: ModelBounds
  bedArea: number
  expectedBedArea: number
  overhang: TiltBinOverhangScan
  slotCount: number
  skinCount: number
  slotResidualVolumes: number[]
  liteCellCount: number
  pairwiseOverlaps: number[]
}

export type OpenGridOpenConnectTiltBinQualityContext = {
  yieldToEventLoop?: () => Promise<void>
  isGenerationCurrent?: () => boolean
}

const BOUNDS_TOLERANCE =
  OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION.boundsTolerance
const BED_Z_TOLERANCE = 0.01
const PRINT_BASE_TOLERANCE = 0.02
const BED_AREA_RELATIVE_TOLERANCE = 0.01
const SLOT_RESIDUAL_VOLUME_TOLERANCE = 0.01
// A probe passes when at most this share of its volume disagrees, so a small
// probe cannot pass vacuously.
const PROBE_RELATIVE_TOLERANCE = 0.01
const OVERLAP_LIMIT = 0.001
const SKIN_PROBE_HALF = 0.12
const SKIN_PROBE_INSET = 0.05
const FACE_BATCH_SIZE = 32
const UV_SAMPLES = 5
// Named exception bounds (spec: slot roofs ≤ 9.0 × 0.8, slivers ≤ 0.3 × 0.8;
// Lite faces ≤ 19 along X and ≤ 2.0 across the slab), compared with the
// contract's 0.12 mm geometric tolerance.
const SLOT_ROOF_LIMITS: readonly [number, number] = [9.0, 0.8]
const SLOT_SLIVER_LIMITS: readonly [number, number] = [0.8, 0.3]
const LITE_CELL_MAX_ALONG_X = 19
const LITE_CELL_MAX_ACROSS_SLAB = 2.0
const PROBE_HALF = 0.1

function assertGenerationCurrent(
  context: OpenGridOpenConnectTiltBinQualityContext,
): void {
  if (context.isGenerationCurrent && !context.isGenerationCurrent()) {
    throw new Error('STALE_GENERATION')
  }
}

async function yieldAtBoundary(
  context: OpenGridOpenConnectTiltBinQualityContext,
): Promise<void> {
  assertGenerationCurrent(context)
  await context.yieldToEventLoop?.()
  assertGenerationCurrent(context)
}

// Exact bounds from the geometry. `shape.boundingBox` grows by the mesh
// deflection once the shape is triangulated, which would move a curved
// part's base below Z = 0 by more than the print-base tolerance.
export function tiltBinExactBoundsOf(shape: Shape3D): ModelBounds {
  const oc = getOC()
  const box = new oc.Bnd_Box_1()
  try {
    oc.BRepBndLib.AddOptimal(shape.wrapped, box, false, false)
    const min = box.CornerMin()
    const max = box.CornerMax()
    try {
      return {
        min: [min.X(), min.Y(), min.Z()],
        max: [max.X(), max.Y(), max.Z()],
      }
    } finally {
      min.delete()
      max.delete()
    }
  } finally {
    box.delete()
  }
}

function boundsMatch(actual: ModelBounds, expected: ModelBounds): boolean {
  const actualValues = [...actual.min, ...actual.max]
  const expectedValues = [...expected.min, ...expected.max]
  return actualValues.every(
    (value, index) =>
      Math.abs(value - expectedValues[index]!) <= BOUNDS_TOLERANCE,
  )
}

// Unit outward normals of a face: exact for planes, a 5 × 5 UV grid otherwise.
function faceNormalZs(face: Face): number[] {
  const oc = getOC()
  if (face.surface.surfaceType === 'PLANE') {
    const normal = face.normalAt()
    try {
      return [normal.z]
    } finally {
      normal.delete()
    }
  }
  const { uMin, uMax, vMin, vMax } = face.UVBounds
  const properties = new oc.BRepGProp_Face_2(face.wrapped, false)
  const point = new oc.gp_Pnt_1()
  const vector = new oc.gp_Vec_1()
  const values: number[] = []
  try {
    for (let i = 0; i < UV_SAMPLES; i += 1) {
      for (let j = 0; j < UV_SAMPLES; j += 1) {
        const u = uMin + ((uMax - uMin) * i) / (UV_SAMPLES - 1)
        const v = vMin + ((vMax - vMin) * j) / (UV_SAMPLES - 1)
        properties.Normal(u, v, point, vector)
        const magnitude = vector.Magnitude()
        if (magnitude > 1e-9) values.push(vector.Z() / magnitude)
      }
    }
    return values
  } finally {
    properties.delete()
    point.delete()
    vector.delete()
  }
}

function faceRecordFor(face: Face): TiltBinFaceRecord {
  const box = face.boundingBox
  try {
    const [min, max] = box.bounds as [Point3D, Point3D]
    const normals = faceNormalZs(face)
    return {
      surfaceType: face.surface.surfaceType,
      minNormalZ: normals.length > 0 ? Math.min(...normals) : 0,
      min: [...min],
      max: [...max],
      area: measureArea(face),
    }
  } finally {
    box.delete()
  }
}

function isBedFace(record: TiltBinFaceRecord): boolean {
  return (
    record.surfaceType === 'PLANE' &&
    record.min[2] >= -BED_Z_TOLERANCE &&
    record.max[2] <= BED_Z_TOLERANCE &&
    record.minNormalZ < -0.999
  )
}

/**
 * The overhang rule in the print frame: a non-bed face needs support when its
 * outward normal has `n_z < −0.7072`. Each such face is either claimed by a
 * named exception or recorded as offending.
 */
export async function scanTiltBinOverhangs(
  shape: Shape3D,
  exceptions: readonly TiltBinOverhangException[],
  context: OpenGridOpenConnectTiltBinQualityContext = {},
): Promise<TiltBinOverhangScan> {
  const scan: TiltBinOverhangScan = {
    bedArea: 0,
    offending: [],
    exceptions: { 'slot-asset': [], 'lite-cell': [] },
  }
  const faces = shape.faces
  let index = 0
  try {
    for (; index < faces.length; index += 1) {
      const face = faces[index]!
      try {
        const record = faceRecordFor(face)
        if (isBedFace(record)) {
          scan.bedArea += record.area
          continue
        }
        if (record.minNormalZ >= TILT_BIN_OVERHANG_NORMAL_Z_LIMIT) continue
        const exception = exceptions.find((candidate) =>
          candidate.matches(record),
        )
        if (exception) scan.exceptions[exception.name].push(record)
        else scan.offending.push(record)
      } finally {
        face.delete()
      }
      if ((index + 1) % FACE_BATCH_SIZE === 0) await yieldAtBoundary(context)
    }
  } finally {
    for (let rest = index + 1; rest < faces.length; rest += 1) {
      deleteShape(faces[rest])
    }
  }
  return scan
}

function sortedExtents(record: TiltBinFaceRecord): number[] {
  return [0, 1, 2]
    .map((axis) => record.max[axis]! - record.min[axis]!)
    .sort((first, second) => second - first)
}

function within(extents: number[], limits: readonly [number, number]): boolean {
  return (
    extents[0]! <= limits[0] + BOUNDS_TOLERANCE &&
    extents[1]! <= limits[1] + BOUNDS_TOLERANCE
  )
}

function contains(outer: ModelBounds, record: TiltBinFaceRecord): boolean {
  return [0, 1, 2].every(
    (axis) =>
      record.min[axis]! >= outer.min[axis]! - BOUNDS_TOLERANCE &&
      record.max[axis]! <= outer.max[axis]! + BOUNDS_TOLERANCE,
  )
}

function boundsOfPoints(points: readonly Point3D[]): ModelBounds {
  return {
    min: [0, 1, 2].map((axis) =>
      Math.min(...points.map((point) => point[axis]!)),
    ) as Point3D,
    max: [0, 1, 2].map((axis) =>
      Math.max(...points.map((point) => point[axis]!)),
    ) as Point3D,
  }
}

function rotatedAboutPlateNormal(
  point: Point3D,
  origin: Point3D,
  degrees: number,
): Point3D {
  const angle = (degrees * Math.PI) / 180
  const x = point[0] - origin[0]
  const z = point[2] - origin[2]
  return [
    origin[0] + x * Math.cos(angle) + z * Math.sin(angle),
    point[1],
    origin[2] - x * Math.sin(angle) + z * Math.cos(angle),
  ]
}

/** Print-frame bounds of every placed slot cutter of the backplate. */
export function tiltBinSlotPrintBoundsFor(
  parameters: OpenGridOpenConnectTiltBinParameters,
): ModelBounds[] {
  const layout = openGridOpenConnectTiltBinLayoutFor(parameters)
  return openGridOpenConnectTiltBinSlotOriginsFor(parameters).map((origin) => {
    const source = openGridOpenConnectShelfSlotBoundsForOrigin(origin)
    const corners: Point3D[] = []
    for (const x of [source.min[0], source.max[0]]) {
      for (const y of [source.min[1], source.max[1]]) {
        for (const z of [source.min[2], source.max[2]]) {
          const installed = rotatedAboutPlateNormal(
            [x, y, z],
            origin,
            layout.slotRotationDegrees,
          )
          corners.push(
            openGridOpenConnectTiltBinBackplatePrintPointFor(layout, installed),
          )
        }
      }
    }
    return boundsOfPoints(corners)
  })
}

/** `slot-asset`: the slot's own roofs, inside a placed slot, bounded in size. */
export function tiltBinSlotAssetException(
  parameters: OpenGridOpenConnectTiltBinParameters,
): TiltBinOverhangException {
  const slots = tiltBinSlotPrintBoundsFor(parameters)
  return {
    name: 'slot-asset',
    matches: (record) => {
      if (!slots.some((slot) => contains(slot, record))) return false
      const extents = sortedExtents(record)
      if (record.surfaceType === 'PLANE')
        return within(extents, SLOT_ROOF_LIMITS)
      if (record.surfaceType === 'CYLINDRE')
        return within(extents, SLOT_SLIVER_LIMITS)
      return false
    },
  }
}

/** `lite-cell`: bridged cell roofs fully inside the Lite board slab. */
export function tiltBinLiteCellException(
  parameters: OpenGridOpenConnectTiltBinParameters,
): TiltBinOverhangException {
  const layout = openGridOpenConnectTiltBinLayoutFor(parameters)
  const thickness = OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION.liteTopThickness
  const slab: ModelBounds = {
    min: [-layout.W / 2, layout.H - thickness, 0],
    max: [
      layout.W / 2,
      layout.H,
      layout.lite.cellRows *
        OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION.gridPitch,
    ],
  }
  return {
    name: 'lite-cell',
    matches: (record) =>
      contains(slab, record) &&
      record.max[0] - record.min[0] <=
        LITE_CELL_MAX_ALONG_X + BOUNDS_TOLERANCE &&
      record.max[1] - record.min[1] <=
        LITE_CELL_MAX_ACROSS_SLAB + BOUNDS_TOLERANCE,
  }
}

function exceptionsFor(
  parameters: OpenGridOpenConnectTiltBinParameters,
): TiltBinOverhangException[] {
  if (parameters.part === 'backplate') {
    return [tiltBinSlotAssetException(parameters)]
  }
  if (
    parameters.part === 'housing' &&
    parameters.topSurface === 'opengrid-lite'
  ) {
    return [tiltBinLiteCellException(parameters)]
  }
  return []
}

function probeCompoundFor(probes: Shape3D[]): Shape3D {
  if (probes.length === 1) return probes[0]!
  return makeCompound(probes).asShape3D()
}

function volumeInOwnedProbes(
  shape: Shape3D,
  probes: Shape3D[],
): {
  actual: number
  expected: number
} {
  let compound: Shape3D | null = null
  let intersection: Shape3D | null = null
  try {
    compound = probeCompoundFor(probes)
    const expected = measureVolume(compound)
    intersection = shape.intersect(compound)
    return { actual: measureVolume(intersection), expected }
  } finally {
    deleteShape(intersection)
    if (compound && compound !== probes[0]) deleteShape(compound)
    probes.forEach(deleteShape)
  }
}

type Probe = { min: Point3D; max: Point3D }

function isSolidProbe(shape: Shape3D, probe: Probe): boolean {
  const result = volumeInOwnedProbes(shape, [makeBox(probe.min, probe.max)])
  if (result.expected <= 0) return false
  return (
    result.expected - result.actual <=
    result.expected * PROBE_RELATIVE_TOLERANCE
  )
}

function isEmptyProbe(shape: Shape3D, probe: Probe): boolean {
  const result = volumeInOwnedProbes(shape, [makeBox(probe.min, probe.max)])
  if (result.expected <= 0) return false
  return result.actual <= result.expected * PROBE_RELATIVE_TOLERANCE
}

function printProbe(
  corners: [Point3D, Point3D],
  toPrint: (point: Point3D) => Point3D,
): Probe {
  const points: Point3D[] = []
  for (const x of [corners[0][0], corners[1][0]]) {
    for (const y of [corners[0][1], corners[1][1]]) {
      for (const z of [corners[0][2], corners[1][2]]) {
        points.push(toPrint([x, y, z]))
      }
    }
  }
  return boundsOfPoints(points)
}

async function inspectBackplateSlots(
  shape: Shape3D,
  parameters: OpenGridOpenConnectTiltBinParameters,
  layout: OpenGridOpenConnectTiltBinLayout,
  lockedSlot: Shape3D,
  failures: string[],
  context: OpenGridOpenConnectTiltBinQualityContext,
): Promise<{ slotCount: number; skinCount: number; residuals: number[] }> {
  const toPrint = (point: Point3D) =>
    openGridOpenConnectTiltBinBackplatePrintPointFor(layout, point)
  const separation =
    OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION.minimumInterfaceSeparation
  let slotCount = 0
  let skinCount = 0
  const residuals: number[] = []
  for (const [index, origin] of openGridOpenConnectTiltBinSlotOriginsFor(
    parameters,
  ).entries()) {
    assertGenerationCurrent(context)
    const cutter = orientTiltBinBackplateForPrint(
      openConnectWallBodyPlaceLockedSlot(
        lockedSlot,
        origin,
        layout.slotRotationDegrees,
      ),
      layout,
    )
    const residual = volumeInOwnedProbes(shape, [cutter]).actual
    residuals.push(residual)
    if (residual <= SLOT_RESIDUAL_VOLUME_TOLERANCE) slotCount += 1
    else failures.push(`locked-slot-${index}`)
    const skin = printProbe(
      [
        [
          origin[0] - SKIN_PROBE_HALF,
          SKIN_PROBE_INSET,
          origin[2] - SKIN_PROBE_HALF,
        ],
        [
          origin[0] + SKIN_PROBE_HALF,
          separation - SKIN_PROBE_INSET,
          origin[2] + SKIN_PROBE_HALF,
        ],
      ],
      toPrint,
    )
    if (isSolidProbe(shape, skin)) skinCount += 1
    else failures.push(`separation-skin-${index}`)
    await yieldAtBoundary(context)
  }
  return { slotCount, skinCount, residuals }
}

function inspectBackplateRails(
  shape: Shape3D,
  layout: OpenGridOpenConnectTiltBinLayout,
  failures: string[],
): void {
  const toPrint = (point: Point3D) =>
    openGridOpenConnectTiltBinBackplatePrintPointFor(layout, point)
  const railHeight = OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION.rail.height
  const x = (layout.rail.stopX + layout.rail.entryX) / 2
  for (const [index, centerZ] of layout.rail.centersZ.entries()) {
    // The dovetail is tip-wide only at its tip, so the solid probe sits there.
    const tip = printProbe(
      [
        [
          x - PROBE_HALF,
          -railHeight + 0.05,
          centerZ - layout.rail.tipWidth / 2 + 0.25,
        ],
        [
          x + PROBE_HALF,
          -railHeight + 0.1,
          centerZ + layout.rail.tipWidth / 2 - 0.25,
        ],
      ],
      toPrint,
    )
    const beyond = printProbe(
      [
        [
          x - PROBE_HALF,
          -railHeight + 0.05,
          centerZ + layout.rail.tipWidth / 2 + 0.05,
        ],
        [
          x + PROBE_HALF,
          -railHeight + 0.25,
          centerZ + layout.rail.tipWidth / 2 + 0.25,
        ],
      ],
      toPrint,
    )
    if (!isSolidProbe(shape, tip) || !isEmptyProbe(shape, beyond)) {
      failures.push(`rail-section-${index}`)
    }
  }
}

function inspectHousingFeatures(
  shape: Shape3D,
  parameters: OpenGridOpenConnectTiltBinParameters,
  layout: OpenGridOpenConnectTiltBinLayout,
  failures: string[],
): number {
  const toPrint = (point: Point3D) =>
    openGridOpenConnectTiltBinHousingPrintPointFor(layout, point)
  const faces = tiltBinHousingFacesY(layout)
  const half = layout.groove.opening / 2
  const entryWallX = layout.entrySign * (layout.W / 2 - layout.t / 2)
  const stopWallX = -entryWallX
  const ridgeY = faces.interiorBack - layout.groove.reliefRise
  for (const [index, centerZ] of layout.rail.centersZ.entries()) {
    const openingEmpty = printProbe(
      [
        [-PROBE_HALF, faces.back - 0.1, centerZ - half + 0.05],
        [PROBE_HALF, faces.back - 0.02, centerZ + half - 0.05],
      ],
      toPrint,
    )
    // Shallow enough that the widening flank stays below the probe.
    const openingEdge = printProbe(
      [
        [-PROBE_HALF, faces.back - 0.03, centerZ + half + 0.05],
        [PROBE_HALF, faces.back - 0.01, centerZ + half + 0.25],
      ],
      toPrint,
    )
    if (
      !isEmptyProbe(shape, openingEmpty) ||
      !isSolidProbe(shape, openingEdge)
    ) {
      failures.push(`groove-opening-${index}`)
    }
    const underRidge = printProbe(
      [
        [entryWallX - PROBE_HALF, ridgeY + 0.15, centerZ - 0.05],
        [entryWallX + PROBE_HALF, ridgeY + 0.25, centerZ + 0.05],
      ],
      toPrint,
    )
    const overRidge = printProbe(
      [
        [entryWallX - PROBE_HALF, ridgeY - 0.25, centerZ - 0.05],
        [entryWallX + PROBE_HALF, ridgeY - 0.05, centerZ + 0.05],
      ],
      toPrint,
    )
    if (!isEmptyProbe(shape, underRidge) || !isSolidProbe(shape, overRidge)) {
      failures.push(`gable-relief-${index}`)
    }
    const stopWall = printProbe(
      [
        [stopWallX - PROBE_HALF, faces.interiorBack - 0.5, centerZ - 0.05],
        [stopWallX + PROBE_HALF, faces.interiorBack - 0.1, centerZ + 0.05],
      ],
      toPrint,
    )
    if (!isSolidProbe(shape, stopWall))
      failures.push(`stop-wall-relief-${index}`)
  }

  const backWall = layout.track.backWall
  const middleY = (faces.interiorBack + faces.front) / 2
  for (const side of [1, -1]) {
    const outerX = side * (layout.W / 2)
    const remainder = printProbe(
      [
        [
          outerX - side * 0.05,
          middleY - PROBE_HALF,
          layout.pinAxisHeight - PROBE_HALF,
        ],
        [
          outerX - side * (backWall - 0.05),
          middleY + PROBE_HALF,
          layout.pinAxisHeight + PROBE_HALF,
        ],
      ],
      toPrint,
    )
    if (!isSolidProbe(shape, remainder))
      failures.push(`track-back-wall-${side}`)
    // The track itself is open about the pin axis, 0.6 mm into the wall.
    const groove = printProbe(
      [
        [
          side * (layout.Wi / 2 + 0.55),
          middleY - PROBE_HALF,
          layout.pinAxisHeight - PROBE_HALF,
        ],
        [
          side * (layout.Wi / 2 + 0.65),
          middleY + PROBE_HALF,
          layout.pinAxisHeight + PROBE_HALF,
        ],
      ],
      toPrint,
    )
    if (!isEmptyProbe(shape, groove)) failures.push(`track-groove-${side}`)
  }

  if (parameters.topSurface !== 'opengrid-lite') return 0
  const pitch = OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION.gridPitch
  const thickness = OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION.liteTopThickness
  const z0 = layout.H - thickness + 0.2
  const z1 = layout.H - 0.2
  let open = 0
  for (let column = 0; column < parameters.cols; column += 1) {
    for (let row = 0; row < layout.lite.cellRows; row += 1) {
      const x = -layout.W / 2 + (column + 0.5) * pitch
      const y = faces.back - (row + 0.5) * pitch
      const cell = printProbe(
        [
          [x - PROBE_HALF, y - PROBE_HALF, z0],
          [x + PROBE_HALF, y + PROBE_HALF, z1],
        ],
        toPrint,
      )
      if (isEmptyProbe(shape, cell)) open += 1
    }
  }
  if (open !== layout.lite.cellCount) failures.push('lite-cell-count')
  return open
}

/** The solids of a compound, each an owned shape the caller deletes. */
export function tiltBinSolidsOf(shape: Shape3D): Solid[] {
  const oc = getOC()
  const explorer = new oc.TopExp_Explorer_2(
    shape.wrapped,
    oc.TopAbs_ShapeEnum.TopAbs_SOLID as unknown as TopAbs_ShapeEnum,
    oc.TopAbs_ShapeEnum.TopAbs_SHAPE as unknown as TopAbs_ShapeEnum,
  )
  const solids: Solid[] = []
  try {
    while (explorer.More()) {
      solids.push(new Solid(oc.TopoDS.Solid_1(explorer.Current())))
      explorer.Next()
    }
    return solids
  } catch (error) {
    solids.forEach(deleteShape)
    throw error
  } finally {
    explorer.delete()
  }
}

function pairwiseOverlaps(shape: Shape3D): number[] {
  const solids = tiltBinSolidsOf(shape)
  const overlaps: number[] = []
  try {
    for (let first = 0; first < solids.length; first += 1) {
      for (let second = first + 1; second < solids.length; second += 1) {
        const intersection = solids[first]!.intersect(solids[second]!)
        try {
          overlaps.push(Math.abs(measureVolume(intersection)))
        } finally {
          deleteShape(intersection)
        }
      }
    }
    return overlaps
  } finally {
    solids.forEach(deleteShape)
  }
}

/**
 * The tilt-bin quality gate. Every single part: one valid solid, shape and
 * mesh bounds within 0.12 mm, minimum Z within 0.02 mm of 0, the Z = 0 face
 * area within 1 %, and the overhang rule with only its named exceptions. The
 * backplate adds slot residual and skin probes and the rail section; the
 * housing adds groove, relief, track back wall, and Lite cell probes. The
 * assembly needs three solids, its posed bounds, and no pairwise overlap.
 */
export async function inspectOpenGridOpenConnectTiltBinShapeQuality(
  shape: Shape3D,
  parameters: OpenGridOpenConnectTiltBinParameters,
  mesh: MeshLike,
  lockedSlot: Shape3D,
  context: OpenGridOpenConnectTiltBinQualityContext = {},
): Promise<OpenGridOpenConnectTiltBinQualityReport> {
  assertGenerationCurrent(context)
  const layout = openGridOpenConnectTiltBinLayoutFor(parameters)
  const failures: string[] = []
  const bounds = tiltBinExactBoundsOf(shape)
  const expectedBounds = boundsForOpenGridOpenConnectTiltBin(parameters)
  if (!boundsMatch(bounds, expectedBounds)) failures.push('shape-bounds')
  const meshBounds: ModelBounds = {
    min: [...mesh.bounds.min] as Point3D,
    max: [...mesh.bounds.max] as Point3D,
  }
  if (!boundsMatch(meshBounds, expectedBounds)) failures.push('mesh-bounds')
  const validBRep = isBRepValid(shape)
  if (!validBRep) failures.push('invalid-brep')
  const solidCount = countSolids(shape)
  const report: OpenGridOpenConnectTiltBinQualityReport = {
    passed: false,
    failures,
    part: parameters.part,
    validBRep,
    solidCount,
    bounds,
    bedArea: 0,
    expectedBedArea: 0,
    overhang: {
      bedArea: 0,
      offending: [],
      exceptions: { 'slot-asset': [], 'lite-cell': [] },
    },
    slotCount: 0,
    skinCount: 0,
    slotResidualVolumes: [],
    liteCellCount: 0,
    pairwiseOverlaps: [],
  }

  if (parameters.part === 'assembly') {
    if (solidCount !== 3) failures.push('assembly-solid-count')
    report.pairwiseOverlaps = pairwiseOverlaps(shape)
    if (report.pairwiseOverlaps.some((volume) => volume >= OVERLAP_LIMIT)) {
      failures.push('assembly-overlap')
    }
    report.passed = failures.length === 0
    return report
  }

  if (solidCount !== 1) failures.push('single-solid')
  if (Math.abs(bounds.min[2]) > PRINT_BASE_TOLERANCE)
    failures.push('print-base')
  await yieldAtBoundary(context)
  report.overhang = await scanTiltBinOverhangs(
    shape,
    exceptionsFor(parameters),
    context,
  )
  if (report.overhang.offending.length > 0) failures.push('overhang')
  report.bedArea = report.overhang.bedArea
  report.expectedBedArea = openGridOpenConnectTiltBinBedAreaFor(parameters)
  if (
    Math.abs(report.bedArea - report.expectedBedArea) >
    report.expectedBedArea * BED_AREA_RELATIVE_TOLERANCE
  ) {
    failures.push('bed-area')
  }

  if (parameters.part === 'backplate') {
    const slots = await inspectBackplateSlots(
      shape,
      parameters,
      layout,
      lockedSlot,
      failures,
      context,
    )
    report.slotCount = slots.slotCount
    report.skinCount = slots.skinCount
    report.slotResidualVolumes = slots.residuals
    inspectBackplateRails(shape, layout, failures)
  }
  if (parameters.part === 'housing') {
    report.liteCellCount = inspectHousingFeatures(
      shape,
      parameters,
      layout,
      failures,
    )
  }
  report.passed = failures.length === 0
  return report
}

export async function assertOpenGridOpenConnectTiltBinShapeQuality(
  shape: Shape3D,
  parameters: OpenGridOpenConnectTiltBinParameters,
  mesh: MeshLike,
  lockedSlot: Shape3D,
  context: OpenGridOpenConnectTiltBinQualityContext = {},
): Promise<OpenGridOpenConnectTiltBinQualityReport> {
  const report = await inspectOpenGridOpenConnectTiltBinShapeQuality(
    shape,
    parameters,
    mesh,
    lockedSlot,
    context,
  )
  if (!report.passed) {
    throw new Error(
      `OPENGRID_OPENCONNECT_TILT_BIN_QUALITY_FAILED:${report.failures.join(',')}`,
    )
  }
  return report
}
