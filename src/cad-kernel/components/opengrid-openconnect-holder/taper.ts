import {
  assembleWire,
  getOC,
  loft,
  makeEllipseArc,
  Solid,
  type Edge,
  type Shape3D,
  type Wire,
} from 'replicad'
import {
  openGridOpenConnectHolderEllipseMajorAlongX,
  type OpenGridOpenConnectHolderBottomTaper,
  type OpenGridOpenConnectHolderLayout,
  type OpenGridOpenConnectHolderParameters,
  type OpenGridOpenConnectHolderPoint2D,
  type OpenGridOpenConnectHolderPoint3D,
} from '../../../cad-contract/units'
import { deleteShape } from '../../lifetime/dispose'

/**
 * One horizontal section of a stack of axis-aligned rectangles, in the flat
 * build frame.
 */
export type HolderRectangleLevel = {
  z: number
  min: OpenGridOpenConnectHolderPoint2D
  max: OpenGridOpenConnectHolderPoint2D
}

function ringFor(
  level: HolderRectangleLevel,
): OpenGridOpenConnectHolderPoint3D[] {
  return [
    [level.min[0], level.min[1], level.z],
    [level.max[0], level.min[1], level.z],
    [level.max[0], level.max[1], level.z],
    [level.min[0], level.max[1], level.z],
  ]
}

type OpenCascade = ReturnType<typeof getOC>
type Deletable = { delete(): void }
type Own = <Owned extends Deletable>(owned: Owned) => Owned

// Runs `body` with `own`, which registers an OpenCascade object to delete
// when the body returns or throws, so no builder state is left for the
// garbage collector of the long-lived Worker instance.
function withOwned<Result>(body: (own: Own) => Result): Result {
  const owned: Deletable[] = []
  try {
    return body((object) => {
      owned.push(object)
      return object
    })
  } finally {
    for (const object of owned.reverse()) object.delete()
  }
}

function planarFaceThrough(
  oc: OpenCascade,
  points: readonly OpenGridOpenConnectHolderPoint3D[],
  own: Own,
) {
  const wireBuilder = own(new oc.BRepBuilderAPI_MakeWire_1())
  points.forEach((point, index) => {
    const next = points[(index + 1) % points.length]!
    const start = own(new oc.gp_Pnt_3(point[0], point[1], point[2]))
    const end = own(new oc.gp_Pnt_3(next[0], next[1], next[2]))
    const edgeBuilder = own(new oc.BRepBuilderAPI_MakeEdge_3(start, end))
    wireBuilder.Add_1(own(edgeBuilder.Edge()))
  })
  const wire = own(wireBuilder.Wire())
  const faceBuilder = own(new oc.BRepBuilderAPI_MakeFace_15(wire, true))
  if (!faceBuilder.IsDone()) {
    throw new Error('OPENGRID_OPENCONNECT_HOLDER_TAPER_FACE_FAILED')
  }
  return own(faceBuilder.Face())
}

/**
 * A closed solid bounded by planar polygons, each listed counter-clockwise
 * seen from outside. Every intermediate OpenCascade object is deleted here.
 */
function makeOwnedPolyhedron(
  polygons: readonly (readonly OpenGridOpenConnectHolderPoint3D[])[],
): Shape3D {
  const oc = getOC()
  return withOwned((own) => {
    const sewing = own(
      new oc.BRepBuilderAPI_Sewing(1e-6, true, true, true, false),
    )
    for (const polygon of polygons) {
      sewing.Add(planarFaceThrough(oc, polygon, own))
    }
    sewing.Perform(own(new oc.Message_ProgressRange_1()))
    const sewed = own(sewing.SewedShape())
    const shell = own(oc.TopoDS.Shell_1(sewed))
    const fixer = own(new oc.ShapeFix_Solid_1())
    return new Solid(fixer.SolidFromShell(shell))
  })
}

/**
 * A closed planar polyhedron through axis-aligned rectangles at increasing
 * heights. Every side face is planar because each rectangle edge stays
 * parallel to X or Y, so a rectangle frustum keeps four PLANE sides.
 */
export function makeHolderRectangleStack(
  levels: readonly HolderRectangleLevel[],
): Shape3D {
  const rings = levels.map(ringFor)
  const bottom = rings[0]!
  const top = rings[rings.length - 1]!
  const polygons: OpenGridOpenConnectHolderPoint3D[][] = [
    [...bottom].reverse(),
    top,
  ]
  for (let level = 0; level + 1 < rings.length; level += 1) {
    const lower = rings[level]!
    const upper = rings[level + 1]!
    for (let corner = 0; corner < 4; corner += 1) {
      const next = (corner + 1) % 4
      polygons.push([
        lower[corner]!,
        lower[next]!,
        upper[next]!,
        upper[corner]!,
      ])
    }
  }
  return makeOwnedPolyhedron(polygons)
}

type CutterSection = { z: number; x: number; y: number }

/**
 * The sections a rectangle or circle cutter passes through: the bottom size
 * at its start (and again at the floor plane when it overruns a bottomless
 * floor), the top size at the rim, and the top size again above the rim. The
 * overruns keep their end profile, so the cutter never reaches beyond the
 * compartment's top or bottom size.
 */
function cutterSectionsFor(
  parameters: OpenGridOpenConnectHolderParameters,
  taper: OpenGridOpenConnectHolderBottomTaper,
  span: { startZ: number; endZ: number },
): CutterSection[] {
  const bottom = taper.bottomEnvelope
  const top = {
    x: bottom.x + 2 * taper.inset.x,
    y: bottom.y + 2 * taper.inset.y,
  }
  const rimZ = parameters.bottomThickness + parameters.compartmentHeight
  const sections: CutterSection[] = [{ z: span.startZ, ...bottom }]
  if (span.startZ < parameters.bottomThickness) {
    sections.push({ z: parameters.bottomThickness, ...bottom })
  }
  sections.push({ z: rimZ, ...top }, { z: span.endZ, ...top })
  return sections
}

function rectangleCutter(
  sections: readonly CutterSection[],
  center: OpenGridOpenConnectHolderPoint2D,
): Shape3D {
  return makeHolderRectangleStack(
    sections.map((section) => ({
      z: section.z,
      min: [center[0] - section.x / 2, center[1] - section.y / 2],
      max: [center[0] + section.x / 2, center[1] + section.y / 2],
    })),
  )
}

// A revolved radial profile, so the tapered side is one analytic CONE.
function circleCutter(
  sections: readonly CutterSection[],
  center: OpenGridOpenConnectHolderPoint2D,
): Shape3D {
  const first = sections[0]!
  const last = sections[sections.length - 1]!
  const profile: OpenGridOpenConnectHolderPoint3D[] = [
    [center[0], center[1], first.z],
    ...sections.map((section): OpenGridOpenConnectHolderPoint3D => [
      center[0] + section.x / 2,
      center[1],
      section.z,
    ]),
    [center[0], center[1], last.z],
  ]
  const oc = getOC()
  return withOwned((own) => {
    const face = planarFaceThrough(oc, profile, own)
    const origin = own(new oc.gp_Pnt_3(center[0], center[1], 0))
    const direction = own(new oc.gp_Dir_4(0, 0, 1))
    const axis = own(new oc.gp_Ax1_2(origin, direction))
    const revolve = own(
      new oc.BRepPrimAPI_MakeRevol_1(face, axis, 2 * Math.PI, false),
    )
    if (!revolve.IsDone()) {
      throw new Error('OPENGRID_OPENCONNECT_HOLDER_TAPER_REVOLVE_FAILED')
    }
    const revolved = own(revolve.Shape())
    return new Solid(oc.TopoDS.Solid_1(revolved))
  })
}

function ellipseMajorDirectionFor(
  majorAlongX: boolean,
): OpenGridOpenConnectHolderPoint3D {
  if (majorAlongX) return [1, 0, 0]
  return [0, 1, 0]
}

/**
 * Four quarter arcs of one true ellipse. Every section uses the top's major
 * axis and the same arc parameters, so a ruled loft between sections stays
 * a true ellipse at every height and keeps tight bounding boxes.
 */
function ellipseSectionWire(
  section: CutterSection,
  center: OpenGridOpenConnectHolderPoint2D,
  majorAlongX: boolean,
): Wire {
  const major = (majorAlongX ? section.x : section.y) / 2
  const minor = (majorAlongX ? section.y : section.x) / 2
  const majorDirection = ellipseMajorDirectionFor(majorAlongX)
  const edges: Edge[] = []
  try {
    for (let quarter = 0; quarter < 4; quarter += 1) {
      edges.push(
        makeEllipseArc(
          major,
          minor,
          (quarter * Math.PI) / 2,
          ((quarter + 1) * Math.PI) / 2,
          [center[0], center[1], section.z],
          [0, 0, 1],
          majorDirection,
        ),
      )
    }
    return assembleWire(edges)
  } finally {
    edges.forEach(deleteShape)
  }
}

// Whether a section shares the top's major axis; a round section shares
// either.
function majorAxisKept(section: CutterSection, majorAlongX: boolean): boolean {
  if (section.x === section.y) return true
  return openGridOpenConnectHolderEllipseMajorAlongX(section) === majorAlongX
}

// The ellipse section where the taper's straight sides, continued past the
// floor or the rim, cross height `z`.
function continuedEllipseSectionAt(
  parameters: OpenGridOpenConnectHolderParameters,
  taper: OpenGridOpenConnectHolderBottomTaper,
  z: number,
): CutterSection {
  const share = (z - parameters.bottomThickness) / parameters.compartmentHeight
  const bottom = taper.bottomEnvelope
  return {
    z,
    x: bottom.x + 2 * taper.inset.x * share,
    y: bottom.y + 2 * taper.inset.y * share,
  }
}

function ellipseMajorAlongXFor(
  parameters: OpenGridOpenConnectHolderParameters,
): boolean {
  return openGridOpenConnectHolderEllipseMajorAlongX({
    x: parameters.compartmentWidth,
    y: parameters.compartmentDepth,
  })
}

/**
 * Where the ellipse cutter starts. A floored cutter starts on the floor. A
 * bottomless one continues its slope below the underside, so the section on
 * the underside is exactly the bottom size; that overrun is shortened to
 * `min(0.02, smaller bottom extent / (4 * steeper slope))` so a steep taper
 * never inverts the section. A section that would swap the major axis there
 * (a round bottom) keeps the bottom profile below the underside instead.
 */
function lowerEllipseSectionsFor(
  parameters: OpenGridOpenConnectHolderParameters,
  taper: OpenGridOpenConnectHolderBottomTaper,
  startZ: number,
): CutterSection[] {
  const bottom = taper.bottomEnvelope
  const floor = parameters.bottomThickness
  if (startZ >= floor) return [{ z: startZ, ...bottom }]
  const steepest = Math.max(taper.slope.x, taper.slope.y)
  const overrun = Math.min(
    floor - startZ,
    Math.min(bottom.x, bottom.y) / (4 * steepest),
  )
  const below = continuedEllipseSectionAt(parameters, taper, floor - overrun)
  if (majorAxisKept(below, ellipseMajorAlongXFor(parameters))) return [below]
  return [
    { z: startZ, ...bottom },
    { z: floor, ...bottom },
  ]
}

// How much wider than its top size an ellipse cutter may grow in the rim
// overrun, well inside the quality gate's 0.15 mm envelope tolerance.
const ELLIPSE_RIM_OVERRUN_WIDENING = 0.05

/**
 * Where the ellipse cutter ends. It continues its slope above the rim, so
 * the section on the rim is exactly the top size and above the rim, where
 * there is no material, it is slightly wider. That overrun is shortened to
 * `min(0.02, 0.05 / steeper slope)` so a steep taper never widens it by more
 * than 0.05 mm. A section that would swap the major axis there (a round top)
 * keeps the top profile through the overrun instead.
 */
function upperEllipseSectionsFor(
  parameters: OpenGridOpenConnectHolderParameters,
  taper: OpenGridOpenConnectHolderBottomTaper,
  endZ: number,
): CutterSection[] {
  const rim = parameters.bottomThickness + parameters.compartmentHeight
  const steepest = Math.max(taper.slope.x, taper.slope.y)
  const overrun = Math.min(endZ - rim, ELLIPSE_RIM_OVERRUN_WIDENING / steepest)
  const above = continuedEllipseSectionAt(parameters, taper, rim + overrun)
  if (majorAxisKept(above, ellipseMajorAlongXFor(parameters))) return [above]
  const top = continuedEllipseSectionAt(parameters, taper, rim)
  return [top, { ...top, z: endZ }]
}

/**
 * The sections an ellipse cutter passes through. Rectangles and circles keep
 * their end profiles through the overruns, but a section kept that way adds a
 * loft section, and on the 20 x 20 ellipse that extra weight reached the
 * 2 GiB heap ceiling. The loft is ruled and linear, so continuing the slope
 * keeps the rim and underside sections exact with two sections.
 */
function ellipseSectionsFor(
  parameters: OpenGridOpenConnectHolderParameters,
  taper: OpenGridOpenConnectHolderBottomTaper,
  span: { startZ: number; endZ: number },
): CutterSection[] {
  return [
    ...lowerEllipseSectionsFor(parameters, taper, span.startZ),
    ...upperEllipseSectionsFor(parameters, taper, span.endZ),
  ]
}

function taperedEllipseCutter(
  parameters: OpenGridOpenConnectHolderParameters,
  sections: readonly CutterSection[],
  center: OpenGridOpenConnectHolderPoint2D,
): Shape3D {
  const majorAlongX = ellipseMajorAlongXFor(parameters)
  const wires: Wire[] = []
  try {
    for (const section of sections) {
      wires.push(ellipseSectionWire(section, center, majorAlongX))
    }
    return loft(wires, { ruled: true })
  } finally {
    wires.forEach(deleteShape)
  }
}

/** One tapered compartment cutter over the given Z span. */
export function makeHolderTaperedCompartmentCutter(
  parameters: OpenGridOpenConnectHolderParameters,
  taper: OpenGridOpenConnectHolderBottomTaper,
  center: OpenGridOpenConnectHolderPoint2D,
  span: { startZ: number; endZ: number },
): Shape3D {
  if (parameters.compartmentShape === 'ellipse') {
    return taperedEllipseCutter(
      parameters,
      ellipseSectionsFor(parameters, taper, span),
      center,
    )
  }
  const sections = cutterSectionsFor(parameters, taper, span)
  if (parameters.compartmentShape === 'circle') {
    return circleCutter(sections, center)
  }
  return rectangleCutter(sections, center)
}

// Cutters reach this far past the body so no sliver is left at its faces.
const BODY_TAPER_TOOL_MARGIN = 1

// The prism swept by a planar polygon along a vector.
function prismOf(
  base: readonly OpenGridOpenConnectHolderPoint3D[],
  along: OpenGridOpenConnectHolderPoint3D,
): Shape3D {
  const swept = base.map(([x, y, z]): OpenGridOpenConnectHolderPoint3D => [
    x + along[0],
    y + along[1],
    z + along[2],
  ])
  const sides = base.map((point, index) => {
    const next = (index + 1) % base.length
    return [point, base[next]!, swept[next]!, swept[index]!]
  })
  return makeOwnedPolyhedron([[...base].reverse(), swept, ...sides])
}

/** A wedge prism: a planar quad swept along a vector. */
export type HolderBodyTaperWedge = {
  base: OpenGridOpenConnectHolderPoint3D[]
  along: OpenGridOpenConnectHolderPoint3D
}

/**
 * Wedges that cut the left, right and front faces of the flat body to the
 * `body` taper planes: each plane meets the untapered face at the rim and
 * is inset by `bodyInset` at the underside. The rear face stays vertical.
 * An axis without taper gets no wedge. The wedges overlap at the front
 * corners, so they must be cut one at a time: a compound of overlapping
 * tools makes the cut remove nothing in this OpenCascade build.
 */
export function holderBodyTaperWedgesFor(
  layout: OpenGridOpenConnectHolderLayout,
  taper: OpenGridOpenConnectHolderBottomTaper,
): HolderBodyTaperWedge[] {
  const margin = BODY_TAPER_TOOL_MARGIN
  const thickness = layout.bodyThickness
  const halfWidth = layout.bodyWidth / 2
  const depth = layout.bodyDepth
  // Each quad runs from the taper plane at Z = top and Z = below out past
  // the body, so the cut leaves no sliver at the rim or the underside.
  const top = thickness + margin
  const below = -margin
  const wedges: HolderBodyTaperWedge[] = []
  if (taper.slope.x > 0) {
    const planeX = (z: number) => halfWidth - taper.slope.x * (thickness - z)
    const outsideX = planeX(top) + margin
    for (const side of [-1, 1]) {
      wedges.push({
        base: [
          [side * planeX(top), -depth - margin, top],
          [side * outsideX, -depth - margin, top],
          [side * outsideX, -depth - margin, below],
          [side * planeX(below), -depth - margin, below],
        ],
        along: [0, depth + 2 * margin, 0],
      })
    }
  }
  if (taper.slope.y > 0) {
    const planeY = (z: number) => -depth + taper.slope.y * (thickness - z)
    const outsideY = planeY(top) - margin
    wedges.push({
      base: [
        [-halfWidth - margin, planeY(top), top],
        [-halfWidth - margin, outsideY, top],
        [-halfWidth - margin, outsideY, below],
        [-halfWidth - margin, planeY(below), below],
      ],
      along: [layout.bodyWidth + 2 * margin, 0, 0],
    })
  }
  return wedges
}

export function makeHolderBodyTaperWedge(wedge: HolderBodyTaperWedge): Shape3D {
  return prismOf(wedge.base, wedge.along)
}
