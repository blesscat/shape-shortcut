import { tiltBinPreview } from '../../progressive-preview/tilt-bin'
import type {
  ModelBounds,
  ModelParameterValues,
} from '../../../../cad-contract/units'
import {
  boundsForOpenGridOpenConnectTiltBin,
  isOpenGridOpenConnectTiltBinParameters,
  openGridOpenConnectTiltBinFileName,
  openGridOpenConnectTiltBinInstalledBoundsFor,
  openGridOpenConnectTiltBinPrintToInstalledFor,
  openGridOpenConnectTiltBinSlotOriginsFor,
  openGridOpenConnectTiltBinStlFileName,
  OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION,
  OPENGRID_OPENCONNECT_TILT_BIN_DEFAULT_PARAMETERS,
  validateOpenGridOpenConnectTiltBinParameters,
  type OpenGridOpenConnectTiltBinParameters,
} from '../../../../cad-contract/units'
import type { ModelDefinition, ParameterField } from '../types'

const configuration = OPENGRID_OPENCONNECT_TILT_BIN_CONFIGURATION

/**
 * The tilt bin's footprint edges lie exactly on wall cell edges. The
 * installed-to-ready rotation carries about 1e-14 mm of floating-point noise
 * into the ready bounds, and an edge pushed past a cell edge by that noise
 * would claim a whole extra cell. Insetting the footprint axes (X across, Z
 * up) by 1e-9 mm keeps the occupied range on the closed W × H cells; the wall
 * normal (Y), which sets the flush mount, is left exact.
 */
const CELL_EDGE_GUARD = 1e-9

/** The assembly is a preview only; each single part downloads. */
function exportBlockedHintKeyFor(
  parameters: OpenGridOpenConnectTiltBinParameters,
): string | null {
  if (parameters.part !== 'assembly') return null
  return 'panel.tiltBin.pickPartToDownload'
}

function cellEdgeGuardedBounds(bounds: ModelBounds): ModelBounds {
  return {
    min: [
      bounds.min[0] + CELL_EDGE_GUARD,
      bounds.min[1],
      bounds.min[2] + CELL_EDGE_GUARD,
    ],
    max: [
      bounds.max[0] - CELL_EDGE_GUARD,
      bounds.max[1],
      bounds.max[2] - CELL_EDGE_GUARD,
    ],
  }
}

/**
 * The numeric fields. `part`, `assemblyPose`, `topSurface` and
 * `openConnectDirection` are choices the panel renders itself.
 */
const OPENGRID_OPENCONNECT_TILT_BIN_PARAMETER_SCHEMA: ReadonlyArray<ParameterField> =
  [
    {
      key: 'cols',
      label: 'parameter.tiltBinCols',
      axis: 'X',
      unit: 'grid',
      control: 'range',
      defaultValue: configuration.cols.default,
      min: configuration.cols.min,
      max: configuration.cols.max,
      step: 1,
    },
    {
      key: 'rows',
      label: 'parameter.tiltBinRows',
      axis: 'Z',
      unit: 'grid',
      control: 'range',
      defaultValue: configuration.rows.default,
      min: configuration.rows.min,
      max: configuration.rows.max,
      step: 1,
    },
    {
      key: 'depth',
      label: 'parameter.tiltBinDepth',
      axis: 'Y',
      unit: 'mm',
      control: 'range-text',
      defaultValue: configuration.depth.default,
      min: configuration.depth.min,
      max: configuration.depth.max,
      step: configuration.depth.step,
      sliderMin: configuration.depth.min,
      sliderMax: configuration.depth.max,
    },
    {
      key: 'wallThickness',
      label: 'parameter.tiltBinWallThickness',
      axis: 'X/Z',
      unit: 'mm',
      labelFormat: 'label',
      control: 'range-text',
      defaultValue: configuration.wallThickness.default,
      min: configuration.wallThickness.min,
      max: configuration.wallThickness.max,
      step: configuration.wallThickness.step,
      sliderMin: configuration.wallThickness.min,
      sliderMax: configuration.wallThickness.max,
    },
    {
      key: 'clearance',
      label: 'parameter.tiltBinClearance',
      axis: 'X/Y/Z',
      unit: 'mm',
      labelFormat: 'label',
      control: 'range-text',
      defaultValue: configuration.clearance.default,
      min: configuration.clearance.min,
      max: configuration.clearance.max,
      step: configuration.clearance.step,
      sliderMin: configuration.clearance.min,
      sliderMax: configuration.clearance.max,
    },
    {
      key: 'tiltAngle',
      label: 'parameter.tiltBinTiltAngle',
      axis: 'Y/Z',
      unit: 'degree',
      labelFormat: 'label',
      control: 'range',
      defaultValue: configuration.tiltAngle.default,
      min: configuration.tiltAngle.min,
      max: configuration.tiltAngle.max,
      step: configuration.tiltAngle.step,
    },
  ]

function validateDefinitionParameters(value: unknown) {
  const validation = validateOpenGridOpenConnectTiltBinParameters(value)
  if (!validation.valid) return validation
  return {
    valid: true as const,
    value: {
      modelId: 'opengrid-openconnect-tilt-bin' as const,
      parameters: validation.value,
    },
  }
}

function requireParameters(
  parameters: ModelParameterValues,
): OpenGridOpenConnectTiltBinParameters {
  if (!isOpenGridOpenConnectTiltBinParameters(parameters)) {
    throw new Error('MODEL_PARAMETERS_MISMATCH:opengrid-openconnect-tilt-bin')
  }
  return parameters
}

export const opengridOpenConnectTiltBinDefinition: ModelDefinition = {
  id: 'opengrid-openconnect-tilt-bin',
  buildKey: 'opengrid-openconnect-tilt-bin',
  family: 'opengrid',
  partCategory: 'container',
  supportedSystemContexts: ['wall'],
  displayName: 'models.model.opengrid-openconnect-tilt-bin.name',
  selectionLabel: 'models.model.opengrid-openconnect-tilt-bin.selection',
  selectionDescription:
    'models.model.opengrid-openconnect-tilt-bin.description',
  parameterSchema: OPENGRID_OPENCONNECT_TILT_BIN_PARAMETER_SCHEMA,
  defaultParameters: { ...OPENGRID_OPENCONNECT_TILT_BIN_DEFAULT_PARAMETERS },
  simplifiedPreview: (parameters) =>
    tiltBinPreview(requireParameters(parameters)),
  previewMetadata: { centeredOnXY: false, baseAtZ: 0 },
  previewImage: {
    src: '/model-previews/opengrid-openconnect-tilt-bin-wall.webp',
    alt: 'models.model.opengrid-openconnect-tilt-bin.alt',
    width: 640,
    height: 400,
  },
  validateParameters: validateDefinitionParameters,
  wallDisplay: {
    printToInstalledRotXDegrees: (parameters) =>
      openGridOpenConnectTiltBinPrintToInstalledFor(
        requireParameters(parameters),
      ).rotXDegrees,
    printToInstalledRotNormalDegrees: (parameters) =>
      openGridOpenConnectTiltBinPrintToInstalledFor(
        requireParameters(parameters),
      ).rotNormalDegrees,
    printToInstalledTranslationFor: (parameters) =>
      openGridOpenConnectTiltBinPrintToInstalledFor(
        requireParameters(parameters),
      ).translation,
    installedBoundsFor: (parameters) =>
      cellEdgeGuardedBounds(
        openGridOpenConnectTiltBinInstalledBoundsFor(
          requireParameters(parameters),
        ),
      ),
    wallReadyRotation: { axis: [0, 1, -1], degrees: 180 },
    // The assembly and the backplate register their slots with wall cells;
    // the housing and the bin anchor on their own bounds.
    installedSocketOriginsFor: (parameters) => {
      const tiltBin = requireParameters(parameters)
      const hasSlots =
        tiltBin.part === 'assembly' || tiltBin.part === 'backplate'
      return hasSlots ? openGridOpenConnectTiltBinSlotOriginsFor(tiltBin) : []
    },
  },
  boundsForParameters: (parameters) =>
    boundsForOpenGridOpenConnectTiltBin(requireParameters(parameters)),
  exportFileName: (parameters) =>
    openGridOpenConnectTiltBinFileName(requireParameters(parameters)),
  stlFileName: (parameters) =>
    openGridOpenConnectTiltBinStlFileName(requireParameters(parameters)),
  threeMfFileName: () => null,
  exportBlockedHintKey: (parameters) =>
    exportBlockedHintKeyFor(requireParameters(parameters)),
}
