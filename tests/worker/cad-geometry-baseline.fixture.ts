import {
  GAME_BOX_CONFIGURATION,
  HEXAGONAL_COLUMN_CONFIGURATION,
  OPENGRID_CONFIGURATION,
  OPENGRID_DIVIDER_CONFIGURATION,
  OPENGRID_LABEL_CARD_CONFIGURATION,
  OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS,
  OPENGRID_OPENCONNECT_ORGANIZER_DEFAULT_PARAMETERS,
  OPENGRID_OPENCONNECT_SHELF_DEFAULT_PARAMETERS,
  OPENGRID_OPEN_SHELF_DEFAULT_PARAMETERS,
  OPENGRID_ORGANIZER_BOX_DEFAULT_PARAMETERS,
  OPENGRID_SNAP_CONFIGURATION,
  OPENGRID_STACKABLE_BOX_DEFAULT_PARAMETERS,
  OPENGRID_STACKABLE_CYLINDER_DEFAULT_PARAMETERS,
  OPENGRID_WALL_COVER_CONFIGURATION,
  PILLAR_CONFIGURATION,
  PROTOTYPE_CONFIGURATION,
  type ModelId,
  type ModelParameterValues,
} from '../../src/cad-contract/units'
import { OPENGRID_LABEL_LEDGE_TEST_CONFIGURATION } from '../../src/cad-contract/units/opengrid-label-ledge-test'
import { OPENGRID_LABEL_SLOT_TEST_CONFIGURATION } from '../../src/cad-contract/units/opengrid-label-slot-test'
import { TISSUE_BOX_DEFAULTS } from '../../src/cad-contract/units/opengrid-openconnect-tissue-box'

/**
 * Values that identify the built geometry of one model.
 *
 * `volume` is the solid volume in mm³, `bounds` is
 * `[minX, minY, minZ, maxX, maxY, maxZ]` in mm, and `solids` is the number of
 * solids in the built shape. Together they identify the shape well enough to
 * catch any geometry change without pinning every face.
 */
export type GeometrySignature = {
  volume: number
  bounds: readonly [number, number, number, number, number, number]
  solids: number
}

/**
 * One recorded entry per model: the geometry of the plain build path and of
 * the multipart build path, which the Worker uses for multi-part models.
 */
export type GeometryBaselineEntry = {
  build: GeometrySignature
  buildWithParts: GeometrySignature
}

/** Every model id the geometry baseline covers. */
export const GEOMETRY_BASELINE_MODEL_IDS: readonly ModelId[] = [
  'box',
  'modular-grid-base',
  'hsw-cell',
  'hexagonal-column',
  'game-box',
  'opengrid',
  'opengrid-stackable-box',
  'opengrid-organizer-box',
  'opengrid-stackable-cylinder',
  'opengrid-snap',
  'opengrid-wall-cover',
  'opengrid-snap-remover',
  'opengrid-divider',
  'opengrid-pillar',
  'opengrid-open-shelf',
  'opengrid-openconnect-shelf',
  'opengrid-openconnect-tissue-box',
  'opengrid-openconnect-organizer',
  'opengrid-openconnect-holder',
  'opengrid-label-card',
  'opengrid-label-slot-test',
  'opengrid-label-ledge-test',
]

/** The default parameters every model is generated with. */
export const DEFAULT_MODEL_PARAMETERS: Record<ModelId, ModelParameterValues> = {
  box: { ...PROTOTYPE_CONFIGURATION.defaultDimensions },
  'modular-grid-base': { rows: 1, columns: 1 },
  'hsw-cell': { rows: 1, columns: 1 },
  'hexagonal-column': {
    height: HEXAGONAL_COLUMN_CONFIGURATION.defaultHeight,
    count: HEXAGONAL_COLUMN_CONFIGURATION.defaultCount,
    gap: HEXAGONAL_COLUMN_CONFIGURATION.defaultGap,
    orientation: HEXAGONAL_COLUMN_CONFIGURATION.defaultOrientation,
  },
  'game-box': { ...GAME_BOX_CONFIGURATION.defaultParameters },
  opengrid: { ...OPENGRID_CONFIGURATION.defaultParameters },
  'opengrid-stackable-box': { ...OPENGRID_STACKABLE_BOX_DEFAULT_PARAMETERS },
  'opengrid-organizer-box': { ...OPENGRID_ORGANIZER_BOX_DEFAULT_PARAMETERS },
  'opengrid-stackable-cylinder': {
    ...OPENGRID_STACKABLE_CYLINDER_DEFAULT_PARAMETERS,
  },
  'opengrid-snap': { ...OPENGRID_SNAP_CONFIGURATION.defaultParameters },
  'opengrid-wall-cover': {
    ...OPENGRID_WALL_COVER_CONFIGURATION.defaultParameters,
  },
  'opengrid-snap-remover': {},
  'opengrid-divider': { ...OPENGRID_DIVIDER_CONFIGURATION.defaultParameters },
  'opengrid-pillar': { ...PILLAR_CONFIGURATION.defaultParameters },
  'opengrid-open-shelf': { ...OPENGRID_OPEN_SHELF_DEFAULT_PARAMETERS },
  'opengrid-openconnect-shelf': {
    ...OPENGRID_OPENCONNECT_SHELF_DEFAULT_PARAMETERS,
  },
  'opengrid-openconnect-tissue-box': { ...TISSUE_BOX_DEFAULTS },
  'opengrid-openconnect-organizer': {
    ...OPENGRID_OPENCONNECT_ORGANIZER_DEFAULT_PARAMETERS,
  },
  'opengrid-openconnect-holder': {
    ...OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS,
  },
  'opengrid-label-card': {
    ...OPENGRID_LABEL_CARD_CONFIGURATION.defaultParameters,
  },
  'opengrid-label-slot-test': {
    ...OPENGRID_LABEL_SLOT_TEST_CONFIGURATION.defaultParameters,
  },
  'opengrid-label-ledge-test': {
    ...OPENGRID_LABEL_LEDGE_TEST_CONFIGURATION.defaultParameters,
  },
}

/**
 * The recorded geometry of every model, captured before the registry split.
 * A split that moved code verbatim keeps these values; any change to the
 * generated shape changes them.
 */
export const GEOMETRY_BASELINE: Record<ModelId, GeometryBaselineEntry> = {
  box: {
    build: {
      volume: 24000,
      bounds: [-10, -15, 0, 10, 15, 40],
      solids: 1,
    },
    buildWithParts: {
      volume: 24000,
      bounds: [-10, -15, 0, 10, 15, 40],
      solids: 1,
    },
  },
  'modular-grid-base': {
    build: {
      volume: 479.750301,
      bounds: [-10, -10, 0, 10, 10, 5],
      solids: 1,
    },
    buildWithParts: {
      volume: 479.750301,
      bounds: [-10, -10, 0, 10, 10, 5],
      solids: 1,
    },
  },
  'hsw-cell': {
    build: {
      volume: 897.358215,
      bounds: [-13.625467, -11.8, 0, 13.625467, 11.8, 8],
      solids: 1,
    },
    buildWithParts: {
      volume: 897.358215,
      bounds: [-13.625467, -11.8, 0, 13.625467, 11.8, 8],
      solids: 1,
    },
  },
  'hexagonal-column': {
    build: {
      volume: 123.38641,
      bounds: [-4, -2.35, 0, 4, 2.35, 4.243524],
      solids: 1,
    },
    buildWithParts: {
      volume: 123.38641,
      bounds: [-4, -2.35, 0, 4, 2.35, 4.243524],
      solids: 1,
    },
  },
  'game-box': {
    // Recorded after add-game-box-cover-and-divider-cards on top of the
    // reworked #215: the assembly now also carries the seated cover plate
    // with its raised GAME title (5076 mm3 plate + four glyph solids on
    // top of the 108989.878666 mm3 box+lid of origin/main; the bounds are
    // the origin/main ones because the cover sits inside the front lip).
    build: {
      volume: 114090.238551,
      bounds: [-38.25, -35.45, 0, 38.25, 33.6, 129],
      solids: 7,
    },
    buildWithParts: {
      volume: 114090.238551,
      bounds: [-38.25, -35.45, 0, 38.25, 33.6, 129],
      solids: 7,
    },
  },
  opengrid: {
    build: {
      volume: 2380.807905,
      bounds: [-28, -28, 0, 28, 28, 4],
      solids: 1,
    },
    buildWithParts: {
      volume: 2380.807905,
      bounds: [-28, -28, 0, 28, 28, 4],
      solids: 1,
    },
  },
  'opengrid-stackable-box': {
    build: {
      volume: 19356.957266,
      bounds: [-27.925, -27.925, 0, 27.925, 27.925, 31.45],
      solids: 1,
    },
    buildWithParts: {
      volume: 19356.957266,
      bounds: [-27.925, -27.925, 0, 27.925, 27.925, 31.45],
      solids: 1,
    },
  },
  'opengrid-organizer-box': {
    build: {
      volume: 46187.350225,
      bounds: [-27.925, -27.925, 0, 27.925, 27.925, 23],
      solids: 1,
    },
    buildWithParts: {
      volume: 46187.350225,
      bounds: [-27.925, -27.925, 0, 27.925, 27.925, 23],
      solids: 1,
    },
  },
  'opengrid-stackable-cylinder': {
    build: {
      volume: 9906.309811,
      bounds: [-29.6, -29.6, 0, 29.6, 29.6, 20],
      solids: 1,
    },
    buildWithParts: {
      volume: 9906.309811,
      bounds: [-29.6, -29.6, 0, 29.6, 29.6, 20],
      solids: 1,
    },
  },
  'opengrid-snap': {
    build: {
      volume: 1879.975706,
      bounds: [-12.80002, -12.80002, -0.00002, 12.80002, 12.80002, 3.40002],
      solids: 9,
    },
    buildWithParts: {
      volume: 1879.975706,
      bounds: [-12.80002, -12.80002, -0.00002, 12.80002, 12.80002, 3.40002],
      solids: 9,
    },
  },
  'opengrid-wall-cover': {
    build: {
      volume: 531.749989,
      bounds: [
        -12.800246, -12.800246, -0.000246, 12.800246, 12.800246, 3.400246,
      ],
      solids: 10,
    },
    buildWithParts: {
      volume: 531.749989,
      bounds: [
        -12.800246, -12.800246, -0.000246, 12.800246, 12.800246, 3.400246,
      ],
      solids: 10,
    },
  },
  'opengrid-snap-remover': {
    build: {
      volume: 5296.239689,
      bounds: [
        -17.202743, -20.005516, -5.005506, 21.27657, 20.005516, 5.005506,
      ],
      solids: 1,
    },
    buildWithParts: {
      volume: 5296.239689,
      bounds: [
        -17.202743, -20.005516, -5.005506, 21.27657, 20.005516, 5.005506,
      ],
      solids: 1,
    },
  },
  'opengrid-divider': {
    build: {
      volume: 3667.892396,
      bounds: [
        -39.725011, -2.653148, -3.800011, 39.725011, 2.653148, 20.000011,
      ],
      solids: 1,
    },
    buildWithParts: {
      volume: 3667.892396,
      bounds: [
        -39.725011, -2.653148, -3.800011, 39.725011, 2.653148, 20.000011,
      ],
      solids: 1,
    },
  },
  'opengrid-pillar': {
    build: {
      volume: 85.071271,
      bounds: [-3.321716, -2.45, 0, 3.321716, 2.45, 5.2],
      solids: 1,
    },
    buildWithParts: {
      volume: 85.071271,
      bounds: [-3.321716, -2.45, 0, 3.321716, 2.45, 5.2],
      solids: 1,
    },
  },
  'opengrid-open-shelf': {
    build: {
      volume: 68951.759424,
      bounds: [-55.925, -41.925, -3.8, 55.925, 41.925, 50],
      solids: 1,
    },
    buildWithParts: {
      volume: 68951.759424,
      bounds: [-55.925, -41.925, -3.8, 55.925, 41.925, 50],
      solids: 1,
    },
  },
  'opengrid-openconnect-shelf': {
    build: {
      volume: 26138.8671,
      bounds: [-42, -88.278654, 0, 42, 3.104946, 27.942431],
      solids: 1,
    },
    buildWithParts: {
      volume: 26138.8671,
      bounds: [-42, -88.278654, 0, 42, 3.104946, 27.942431],
      solids: 1,
    },
  },
  'opengrid-openconnect-tissue-box': {
    build: {
      volume: 483144.317167,
      bounds: [-112, -28.792431, 0, 112, 124, 92],
      solids: 1,
    },
    buildWithParts: {
      volume: 483144.317167,
      bounds: [-112, -28.792431, 0, 112, 124, 92],
      solids: 1,
    },
  },
  'opengrid-openconnect-organizer': {
    build: {
      volume: 26216.282122,
      bounds: [-21.5, -43, 0, 21.5, 10.818636, 29.012941],
      solids: 1,
    },
    buildWithParts: {
      volume: 26216.282122,
      bounds: [-21.5, -43, 0, 21.5, 10.818636, 29.012941],
      solids: 1,
    },
  },
  'opengrid-openconnect-holder': {
    build: {
      volume: 12333.327539,
      bounds: [-21.2, -27.4, 0, 21.2, 3.2, 41.2],
      solids: 1,
    },
    buildWithParts: {
      volume: 12333.327539,
      bounds: [-21.2, -27.4, 0, 21.2, 3.2, 41.2],
      solids: 1,
    },
  },
  'opengrid-label-card': {
    build: {
      volume: 295.446321,
      bounds: [-20, -6, 0, 20, 6, 1],
      solids: 2,
    },
    buildWithParts: {
      volume: 295.446321,
      bounds: [-20, -6, 0, 20, 6, 1],
      solids: 2,
    },
  },
  'opengrid-label-slot-test': {
    build: {
      volume: 700.179,
      bounds: [-17.35, -1.8, 0, 17.35, 1, 16.8],
      solids: 1,
    },
    buildWithParts: {
      volume: 700.179,
      bounds: [-17.35, -1.8, 0, 17.35, 1, 16.8],
      solids: 1,
    },
  },
  'opengrid-label-ledge-test': {
    build: {
      volume: 4928.688421,
      bounds: [-17.35, -1, 0, 17.35, 11.272792, 24.2],
      solids: 1,
    },
    buildWithParts: {
      volume: 4928.688421,
      bounds: [-17.35, -1, 0, 17.35, 11.272792, 24.2],
      solids: 1,
    },
  },
}

/** A recorded non-default build: the parameters and the geometry they give. */
export type GeometryBaselineVariant = {
  name: string
  modelId: ModelId
  parameters: ModelParameterValues
  build: GeometrySignature
}

/**
 * Non-default builds worth pinning, such as the worst-case compartment count
 * whose 100 cutters run through 7 boolean batches.
 */
export const GEOMETRY_BASELINE_VARIANTS: readonly GeometryBaselineVariant[] = [
  {
    name: 'opengrid-openconnect-holder 10 x 10 compartments',
    modelId: 'opengrid-openconnect-holder',
    parameters: {
      ...OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS,
      columnCount: 10,
      rowCount: 10,
      compartmentWidth: 10,
      compartmentDepth: 10,
      compartmentHeight: 10,
    },
    build: {
      volume: 49589.441681,
      bounds: [-56.6, -113.2, 0, 56.6, 3.2, 28],
      solids: 1,
    },
  },
  {
    name: 'opengrid-openconnect-holder 3 x 2 front opening at a 20 degree tilt',
    modelId: 'opengrid-openconnect-holder',
    parameters: {
      ...OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS,
      columnCount: 3,
      rowCount: 2,
      compartmentWidth: 20,
      compartmentDepth: 16,
      compartmentHeight: 20,
      tiltAngle: 20,
      frontOpeningEnabled: true,
      frontOpeningWidth: 30,
      frontOpeningBottomMargin: 5,
    },
    build: {
      volume: 20537.032746,
      bounds: [-32.4, -35.6, 0, 32.4, 12.981933, 27.405858],
      solids: 1,
    },
  },
  {
    name: 'opengrid-openconnect-holder 10 x 10 cavity-tapered rectangles',
    modelId: 'opengrid-openconnect-holder',
    parameters: {
      ...OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS,
      columnCount: 10,
      rowCount: 10,
      compartmentWidth: 10,
      compartmentDepth: 10,
      compartmentHeight: 10,
      bottomTaperEnabled: true,
      bottomWidth: 8,
      bottomDepth: 8,
    },
    build: {
      volume: 68256.108348,
      bounds: [-56.6, -113.2, 0, 56.6, 3.2, 28],
      solids: 1,
    },
  },
  {
    name: 'opengrid-openconnect-holder 10 x 10 cavity-tapered circles',
    modelId: 'opengrid-openconnect-holder',
    parameters: {
      ...OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS,
      compartmentShape: 'circle',
      columnCount: 10,
      rowCount: 10,
      compartmentDiameter: 10,
      compartmentHeight: 10,
      bottomTaperEnabled: true,
      bottomDiameter: 8,
    },
    build: {
      volume: 85710.391058,
      bounds: [-56.6, -113.2, 0, 56.6, 3.2, 28],
      solids: 1,
    },
  },
  {
    name: 'opengrid-openconnect-holder 10 x 10 cavity-tapered ellipses',
    modelId: 'opengrid-openconnect-holder',
    parameters: {
      ...OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS,
      compartmentShape: 'ellipse',
      columnCount: 10,
      rowCount: 10,
      compartmentWidth: 12,
      compartmentDepth: 8,
      compartmentHeight: 10,
      bottomTaperEnabled: true,
      bottomWidth: 8,
      bottomDepth: 4,
    },
    build: {
      volume: 98730.350275,
      bounds: [
        -66.600005, -93.200005, -0.000005, 66.600005, 3.200005, 28.000005,
      ],
      solids: 1,
    },
  },
  {
    name: 'opengrid-openconnect-holder 3 x 2 body-tapered front opening at a 20 degree tilt',
    modelId: 'opengrid-openconnect-holder',
    parameters: {
      ...OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS,
      columnCount: 3,
      rowCount: 2,
      compartmentWidth: 20,
      compartmentDepth: 16,
      compartmentHeight: 20,
      tiltAngle: 20,
      frontOpeningEnabled: true,
      frontOpeningWidth: 24,
      frontOpeningBottomMargin: 5,
      bottomTaperEnabled: true,
      bottomTaperMode: 'body',
      bottomWidth: 16,
      bottomDepth: 12,
    },
    build: {
      volume: 25502.129302,
      bounds: [
        -32.414211, -35.614211, -0.101325, 32.414211, 12.981947, 27.405872,
      ],
      solids: 1,
    },
  },
]
