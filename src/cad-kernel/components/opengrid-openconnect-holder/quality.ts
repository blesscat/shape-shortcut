import {
  getOC,
  makeBox,
  makeCompound,
  measureVolume,
  type Shape3D,
} from 'replicad'
import {
  boundsForOpenGridOpenConnectHolder,
  openGridOpenConnectHolderLayoutFor,
  openGridOpenConnectHolderSlotOriginsFor,
  openGridOpenConnectHolderSlotSkinFor,
  openGridOpenConnectHolderTiltAxisFor,
  OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION,
  type ModelBounds,
  type OpenGridOpenConnectHolderLayout,
  type OpenGridOpenConnectHolderParameters,
  type OpenGridOpenConnectHolderPoint2D,
  type OpenGridOpenConnectHolderPoint3D,
} from '../../../cad-contract/units'
import { deleteShape } from '../../lifetime/dispose'
import { countSolids, isBRepValid } from '../../shape-query/solids'
import { placeOpenGridOpenConnectShelfLockedSlot } from '../opengrid-openconnect-shelf/slot'
import { openConnectWallBodyOrientForPrint } from '../shared/openconnect-wall-body'

type MeshLike = { bounds: { min: number[]; max: number[] } }

type FaceRecord = {
  surfaceType: string
  min: OpenGridOpenConnectHolderPoint3D
  max: OpenGridOpenConnectHolderPoint3D
  normal: OpenGridOpenConnectHolderPoint3D | null
}

type ProbeVolume = { actual: number; expected: number }

export type OpenGridOpenConnectHolderQualityReport = {
  passed: boolean
  failures: string[]
  validBRep: boolean
  volume: number
  solidCount: number
  bounds: ModelBounds
  compartmentCount: number
  compartmentSideCounts: number[]
  compartmentFloorCount: number
  slotCount: number
  slotResidualVolumes: number[]
  separationSkinCount: number
  minimumSlotSkin: number
  interfacePlaneParallelToWall: boolean
  outerWidth: number
  outerWidthIsTileMultiple: boolean
  printUndersideAtZero: boolean
  installedCompartmentAxis: OpenGridOpenConnectHolderPoint3D
  openingToFloorDelta: { y: number; z: number }
}

export type OpenGridOpenConnectHolderQualityContext = {
  yieldToEventLoop?: () => Promise<void>
  isGenerationCurrent?: () => boolean
}

const BOUNDS_TOLERANCE = 0.12
const GEOMETRY_TOLERANCE = 0.15
const UNDERSIDE_TOLERANCE = 0.02
const SLOT_RESIDUAL_VOLUME_TOLERANCE = 0.01
const PROBE_VOLUME_TOLERANCE = 0.002
const PROBE_HALF_SIZE = 0.2
const SKIN_PROBE_HALF_SIZE = 0.12
const SKIN_PROBE_INSET = 0.05
const QUALITY_BATCH_SIZE = 16

const SIDE_FACE_EXPECTATIONS = {
  rectangle: { surfaceType: 'PLANE', count: 4 },
  circle: { surfaceType: 'CYLINDRE', count: 1 },
  ellipse: { surfaceType: 'EXTRUSION_SURFACE', count: 1 },
} as const satisfies Record<
  OpenGridOpenConnectHolderParameters['compartmentShape'],
  { surfaceType: string; count: number }
>

function assertGenerationCurrent(
  context: OpenGridOpenConnectHolderQualityContext,
): void {
  if (context.isGenerationCurrent && !context.isGenerationCurrent()) {
    throw new Error('STALE_GENERATION')
  }
}

async function yieldAtQualityBoundary(
  context: OpenGridOpenConnectHolderQualityContext,
): Promise<void> {
  assertGenerationCurrent(context)
  await context.yieldToEventLoop?.()
  assertGenerationCurrent(context)
}

function closeEnough(
  first: number,
  second: number,
  tolerance = GEOMETRY_TOLERANCE,
): boolean {
  return Math.abs(first - second) <= tolerance
}

function boundsOf(shape: Shape3D): ModelBounds {
  const boundingBox = shape.boundingBox
  try {
    const [min, max] = boundingBox.bounds as [
      OpenGridOpenConnectHolderPoint3D,
      OpenGridOpenConnectHolderPoint3D,
    ]
    return { min: [...min], max: [...max] }
  } finally {
    boundingBox.delete()
  }
}

function boundsMatch(actual: ModelBounds, expected: ModelBounds): boolean {
  const actualValues = [...actual.min, ...actual.max]
  const expectedValues = [...expected.min, ...expected.max]
  return actualValues.every((value, index) =>
    closeEnough(value, expectedValues[index]!, BOUNDS_TOLERANCE),
  )
}

async function faceRecordsFor(
  shape: Shape3D,
  context: OpenGridOpenConnectHolderQualityContext,
): Promise<FaceRecord[]> {
  const faces = shape.faces
  const records: FaceRecord[] = []
  let nextIndex = 0
  try {
    while (nextIndex < faces.length) {
      const face = faces[nextIndex]!
      nextIndex += 1
      const boundingBox = face.boundingBox
      let normal: ReturnType<typeof face.normalAt> | null = null
      try {
        const surfaceType = face.surface.surfaceType
        if (surfaceType === 'PLANE') normal = face.normalAt()
        const [min, max] = boundingBox.bounds as [
          OpenGridOpenConnectHolderPoint3D,
          OpenGridOpenConnectHolderPoint3D,
        ]
        records.push({
          surfaceType,
          min: [...min],
          max: [...max],
          normal: normal ? [normal.x, normal.y, normal.z] : null,
        })
      } finally {
        normal?.delete()
        boundingBox.delete()
        face.delete()
      }
      if (nextIndex % QUALITY_BATCH_SIZE === 0) {
        await yieldAtQualityBoundary(context)
      }
    }
  } finally {
    for (let index = nextIndex; index < faces.length; index += 1) {
      deleteShape(faces[index])
    }
  }
  await yieldAtQualityBoundary(context)
  return records
}

function createOwnedShapes<Item>(
  items: readonly Item[],
  factory: (item: Item) => Shape3D,
): Shape3D[] {
  const shapes: Shape3D[] = []
  try {
    for (const item of items) shapes.push(factory(item))
    return shapes
  } catch (error) {
    shapes.forEach(deleteShape)
    throw error
  }
}

// Volume of `shape` inside the probes; the probes are released.
function volumeInOwnedProbes(shape: Shape3D, probes: Shape3D[]): ProbeVolume {
  const firstProbe = probes[0]
  if (!firstProbe) throw new Error('OPENGRID_OPENCONNECT_HOLDER_PROBES_EMPTY')
  let compound: Shape3D | null = null
  let intersection: Shape3D | null = null
  try {
    compound =
      probes.length === 1 ? firstProbe : makeCompound(probes).asShape3D()
    const expected = measureVolume(compound)
    intersection = shape.intersect(compound)
    return { actual: measureVolume(intersection), expected }
  } finally {
    deleteShape(intersection)
    if (compound !== firstProbe) deleteShape(compound)
    probes.forEach(deleteShape)
  }
}

function isMostlyFilled(probe: ProbeVolume): boolean {
  return probe.expected > 0 && probe.actual >= probe.expected * 0.9
}

function isEmpty(probe: ProbeVolume): boolean {
  return probe.actual <= PROBE_VOLUME_TOLERANCE
}

function recordFitsEnvelope(
  record: FaceRecord,
  center: OpenGridOpenConnectHolderPoint2D,
  layout: OpenGridOpenConnectHolderLayout,
): boolean {
  const halfX = layout.compartmentEnvelope.x / 2 + GEOMETRY_TOLERANCE
  const halfY = layout.compartmentEnvelope.y / 2 + GEOMETRY_TOLERANCE
  return (
    record.min[0] >= center[0] - halfX &&
    record.max[0] <= center[0] + halfX &&
    record.min[1] >= center[1] - halfY &&
    record.max[1] <= center[1] + halfY
  )
}

function isCompartmentSide(
  record: FaceRecord,
  parameters: OpenGridOpenConnectHolderParameters,
  layout: OpenGridOpenConnectHolderLayout,
  center: OpenGridOpenConnectHolderPoint2D,
): boolean {
  const expectation = SIDE_FACE_EXPECTATIONS[parameters.compartmentShape]
  if (record.surfaceType !== expectation.surfaceType) return false
  if (record.normal && Math.abs(record.normal[2]) > 0.01) return false
  const spansHeight =
    record.max[2] - record.min[2] >=
      parameters.compartmentHeight - GEOMETRY_TOLERANCE &&
    record.min[2] >= parameters.bottomThickness - GEOMETRY_TOLERANCE &&
    record.max[2] >= layout.bodyThickness - GEOMETRY_TOLERANCE
  return spansHeight && recordFitsEnvelope(record, center, layout)
}

function isCompartmentFloor(
  record: FaceRecord,
  parameters: OpenGridOpenConnectHolderParameters,
  layout: OpenGridOpenConnectHolderLayout,
  center: OpenGridOpenConnectHolderPoint2D,
): boolean {
  return (
    record.surfaceType === 'PLANE' &&
    closeEnough(record.min[2], parameters.bottomThickness) &&
    closeEnough(record.max[2], parameters.bottomThickness) &&
    record.min[0] <= center[0] &&
    record.max[0] >= center[0] &&
    record.min[1] <= center[1] &&
    record.max[1] >= center[1] &&
    recordFitsEnvelope(record, center, layout)
  )
}

function centerProbe(
  center: OpenGridOpenConnectHolderPoint2D,
  zMin: number,
  zMax: number,
): Shape3D {
  return makeBox(
    [center[0] - PROBE_HALF_SIZE, center[1] - PROBE_HALF_SIZE, zMin],
    [center[0] + PROBE_HALF_SIZE, center[1] + PROBE_HALF_SIZE, zMax],
  )
}

/**
 * Probes the floor slab inside a compartment, or with no floor the first
 * 0.1 mm above the print bed, which must then be empty.
 */
function floorProbeFor(
  center: OpenGridOpenConnectHolderPoint2D,
  parameters: OpenGridOpenConnectHolderParameters,
): Shape3D {
  if (parameters.bottomThickness === 0) {
    return centerProbe(
      center,
      0,
      Math.min(0.1, parameters.compartmentHeight / 2),
    )
  }
  const floorInset = Math.min(0.05, parameters.bottomThickness / 4)
  return centerProbe(
    center,
    floorInset,
    parameters.bottomThickness - floorInset,
  )
}

async function inspectCompartments(
  shape: Shape3D,
  parameters: OpenGridOpenConnectHolderParameters,
  layout: OpenGridOpenConnectHolderLayout,
  records: readonly FaceRecord[],
  failures: string[],
  context: OpenGridOpenConnectHolderQualityContext,
) {
  const expectedSides = SIDE_FACE_EXPECTATIONS[parameters.compartmentShape]
  const expectsFloor = parameters.bottomThickness > 0
  const sideCounts: number[] = []
  let floorCount = 0
  let compartmentCount = 0
  const centers = layout.compartmentCenters

  for (let start = 0; start < centers.length; start += QUALITY_BATCH_SIZE) {
    const batch = centers.slice(start, start + QUALITY_BATCH_SIZE)
    let topologyValidCount = 0
    batch.forEach((center, offset) => {
      const index = start + offset
      const sides = records.filter((record) =>
        isCompartmentSide(record, parameters, layout, center),
      ).length
      const floors = records.filter((record) =>
        isCompartmentFloor(record, parameters, layout, center),
      ).length
      sideCounts.push(sides)
      floorCount += floors
      const sidesValid = sides === expectedSides.count
      const floorsValid = floors === (expectsFloor ? 1 : 0)
      if (!sidesValid) failures.push(`compartment-side-count-${index}`)
      if (!floorsValid) failures.push(`compartment-floor-count-${index}`)
      if (sidesValid && floorsValid) topologyValidCount += 1
    })

    const middleZ =
      parameters.bottomThickness + parameters.compartmentHeight / 2
    const openProbe = volumeInOwnedProbes(
      shape,
      createOwnedShapes(batch, (center) =>
        centerProbe(center, middleZ - 0.05, middleZ + 0.05),
      ),
    )
    const compartmentsOpen = isEmpty(openProbe)
    if (!compartmentsOpen) failures.push(`compartment-open-batch-${start}`)

    const floorProbe = volumeInOwnedProbes(
      shape,
      createOwnedShapes(batch, (center) => floorProbeFor(center, parameters)),
    )
    const floorsCorrect = expectsFloor
      ? isMostlyFilled(floorProbe)
      : isEmpty(floorProbe)
    if (!floorsCorrect) {
      failures.push(
        `${expectsFloor ? 'bottom-thickness' : 'through-bottom'}-batch-${start}`,
      )
    }
    if (compartmentsOpen && floorsCorrect) {
      compartmentCount += topologyValidCount
    }
    await yieldAtQualityBoundary(context)
  }

  return {
    compartmentCount,
    compartmentSideCounts: sideCounts,
    compartmentFloorCount: floorCount,
  }
}

function printFrameShapeFor(
  installed: Shape3D,
  parameters: OpenGridOpenConnectHolderParameters,
  layout: OpenGridOpenConnectHolderLayout,
): Shape3D {
  return openConnectWallBodyOrientForPrint(installed, layout, parameters)
}

function skinProbeFor(origin: OpenGridOpenConnectHolderPoint3D): Shape3D {
  const separation =
    OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION.minimumInterfaceSeparation
  return makeBox(
    [
      origin[0] - SKIN_PROBE_HALF_SIZE,
      SKIN_PROBE_INSET,
      origin[2] - SKIN_PROBE_HALF_SIZE,
    ],
    [
      origin[0] + SKIN_PROBE_HALF_SIZE,
      separation - SKIN_PROBE_INSET,
      origin[2] + SKIN_PROBE_HALF_SIZE,
    ],
  )
}

function isStaleGeneration(error: unknown): boolean {
  return error instanceof Error && error.message === 'STALE_GENERATION'
}

async function inspectLockedSlots(
  shape: Shape3D,
  parameters: OpenGridOpenConnectHolderParameters,
  layout: OpenGridOpenConnectHolderLayout,
  lockedSlot: Shape3D,
  failures: string[],
  context: OpenGridOpenConnectHolderQualityContext,
) {
  const origins = openGridOpenConnectHolderSlotOriginsFor(parameters)
  const residualVolumes: number[] = []
  let slotCount = 0
  let separationSkinCount = 0

  for (let start = 0; start < origins.length; start += QUALITY_BATCH_SIZE) {
    assertGenerationCurrent(context)
    const batch = origins.slice(start, start + QUALITY_BATCH_SIZE)
    try {
      const cutters = createOwnedShapes(batch, (origin) =>
        printFrameShapeFor(
          placeOpenGridOpenConnectShelfLockedSlot(lockedSlot, origin),
          parameters,
          layout,
        ),
      )
      const residual = volumeInOwnedProbes(shape, cutters).actual
      residualVolumes.push(...batch.map(() => residual))
      if (residual <= SLOT_RESIDUAL_VOLUME_TOLERANCE) {
        slotCount += batch.length
      } else {
        failures.push(`locked-slot-batch-${start}`)
      }
    } catch (error) {
      if (isStaleGeneration(error)) throw error
      residualVolumes.push(...batch.map(() => Number.POSITIVE_INFINITY))
      failures.push(`locked-slot-batch-${start}`)
    }

    try {
      const coverage = volumeInOwnedProbes(
        shape,
        createOwnedShapes(batch, (origin) =>
          printFrameShapeFor(skinProbeFor(origin), parameters, layout),
        ),
      )
      if (coverage.expected - coverage.actual <= PROBE_VOLUME_TOLERANCE) {
        separationSkinCount += batch.length
      } else {
        failures.push(`separation-skin-batch-${start}`)
      }
    } catch (error) {
      if (isStaleGeneration(error)) throw error
      failures.push(`separation-skin-batch-${start}`)
    }
    await yieldAtQualityBoundary(context)
  }

  return { residualVolumes, slotCount, separationSkinCount }
}

// The wall-facing plate face, tilted back by the tilt angle in print.
function hasWallParallelInterface(
  records: readonly FaceRecord[],
  parameters: OpenGridOpenConnectHolderParameters,
  layout: OpenGridOpenConnectHolderLayout,
): boolean {
  const radians = (parameters.tiltAngle * Math.PI) / 180
  const expected: OpenGridOpenConnectHolderPoint3D = [
    0,
    Math.cos(radians),
    -Math.sin(radians),
  ]
  return records.some((record) => {
    if (!record.normal) return false
    const alignment =
      record.normal[0] * expected[0] +
      record.normal[1] * expected[1] +
      record.normal[2] * expected[2]
    return (
      Math.abs(Math.abs(alignment) - 1) <= 0.01 &&
      record.max[0] - record.min[0] >= layout.rearInterfaceWidth * 0.2
    )
  })
}

function isTileMultiple(width: number): boolean {
  const pitch = OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION.gridPitch
  const tiles = Math.round(width / pitch)
  return tiles >= 1 && closeEnough(width, tiles * pitch, BOUNDS_TOLERANCE)
}

function openingToFloorDeltaFor(
  parameters: OpenGridOpenConnectHolderParameters,
  axis: OpenGridOpenConnectHolderPoint3D,
) {
  return {
    y: parameters.compartmentHeight * axis[1],
    z: parameters.compartmentHeight * axis[2],
  }
}

function invalidBRepReport(
  parameters: OpenGridOpenConnectHolderParameters,
  bounds: ModelBounds,
): OpenGridOpenConnectHolderQualityReport {
  const axis = openGridOpenConnectHolderTiltAxisFor(parameters.tiltAngle)
  return {
    passed: false,
    failures: ['invalid-brep'],
    validBRep: false,
    volume: 0,
    solidCount: 0,
    bounds,
    compartmentCount: 0,
    compartmentSideCounts: [],
    compartmentFloorCount: 0,
    slotCount: 0,
    slotResidualVolumes: [],
    separationSkinCount: 0,
    minimumSlotSkin: openGridOpenConnectHolderSlotSkinFor(parameters),
    interfacePlaneParallelToWall: false,
    outerWidth: bounds.max[0] - bounds.min[0],
    outerWidthIsTileMultiple: false,
    printUndersideAtZero: false,
    installedCompartmentAxis: axis,
    openingToFloorDelta: openingToFloorDeltaFor(parameters, axis),
  }
}

export async function inspectOpenGridOpenConnectHolderShapeQuality(
  shape: Shape3D,
  parameters: OpenGridOpenConnectHolderParameters,
  mesh: MeshLike,
  lockedSlot: Shape3D,
  context: OpenGridOpenConnectHolderQualityContext = {},
): Promise<OpenGridOpenConnectHolderQualityReport> {
  assertGenerationCurrent(context)
  getOC().BRepTools.Clean(shape.wrapped, true)
  const actualBounds = boundsOf(shape)
  if (!isBRepValid(shape)) return invalidBRepReport(parameters, actualBounds)
  await yieldAtQualityBoundary(context)

  const layout = openGridOpenConnectHolderLayoutFor(parameters)
  const failures: string[] = []
  const expectedBounds = boundsForOpenGridOpenConnectHolder(parameters)
  if (!boundsMatch(actualBounds, expectedBounds)) failures.push('shape-bounds')
  const meshBounds: ModelBounds = {
    min: [...mesh.bounds.min] as OpenGridOpenConnectHolderPoint3D,
    max: [...mesh.bounds.max] as OpenGridOpenConnectHolderPoint3D,
  }
  if (!boundsMatch(meshBounds, expectedBounds)) failures.push('mesh-bounds')

  const volume = measureVolume(shape)
  if (!(volume > 0)) failures.push('positive-volume')
  const solidCount = countSolids(shape)
  if (solidCount !== 1) failures.push('single-solid')

  const records = await faceRecordsFor(shape, context)
  const compartments = await inspectCompartments(
    shape,
    parameters,
    layout,
    records,
    failures,
    context,
  )
  if (compartments.compartmentCount !== layout.compartmentCenters.length) {
    failures.push('compartment-count')
  }

  const interfacePlaneParallelToWall = hasWallParallelInterface(
    records,
    parameters,
    layout,
  )
  if (!interfacePlaneParallelToWall) failures.push('wall-parallel-interface')

  const slots = await inspectLockedSlots(
    shape,
    parameters,
    layout,
    lockedSlot,
    failures,
    context,
  )
  const expectedSlotCount = layout.connectorColumns * layout.connectorRows
  if (slots.slotCount !== expectedSlotCount) failures.push('receptacle-count')

  const minimumSlotSkin = openGridOpenConnectHolderSlotSkinFor(parameters)
  if (
    minimumSlotSkin <
    OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION.minimumInterfaceSeparation
  ) {
    failures.push('slot-skin')
  }

  const outerWidth = actualBounds.max[0] - actualBounds.min[0]
  const outerWidthIsTileMultiple = isTileMultiple(outerWidth)
  if (parameters.widthMode === 'tile-multiple' && !outerWidthIsTileMultiple) {
    failures.push('tile-multiple-width')
  }

  const printUndersideAtZero = closeEnough(
    actualBounds.min[2],
    0,
    UNDERSIDE_TOLERANCE,
  )
  if (!printUndersideAtZero) failures.push('print-underside')

  const axis = openGridOpenConnectHolderTiltAxisFor(parameters.tiltAngle)
  return {
    passed: failures.length === 0,
    failures,
    validBRep: true,
    volume,
    solidCount,
    bounds: actualBounds,
    ...compartments,
    slotCount: slots.slotCount,
    slotResidualVolumes: slots.residualVolumes,
    separationSkinCount: slots.separationSkinCount,
    minimumSlotSkin,
    interfacePlaneParallelToWall,
    outerWidth,
    outerWidthIsTileMultiple,
    printUndersideAtZero,
    installedCompartmentAxis: axis,
    openingToFloorDelta: openingToFloorDeltaFor(parameters, axis),
  }
}

export async function assertOpenGridOpenConnectHolderShapeQuality(
  shape: Shape3D,
  parameters: OpenGridOpenConnectHolderParameters,
  mesh: MeshLike,
  lockedSlot: Shape3D,
  context: OpenGridOpenConnectHolderQualityContext = {},
): Promise<void> {
  const report = await inspectOpenGridOpenConnectHolderShapeQuality(
    shape,
    parameters,
    mesh,
    lockedSlot,
    context,
  )
  if (!report.passed) {
    throw new Error(
      `OPENGRID_OPENCONNECT_HOLDER_QUALITY_FAILED:${report.failures.join(',')}`,
    )
  }
}
