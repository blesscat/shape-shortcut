import { connectHolderPreview } from '../../progressive-preview/shelves'
import type { ModelParameterValues } from '../../../../cad-contract/units'
import {
  boundsForOpenGridOpenConnectHolder,
  installedBoundsForOpenGridOpenConnectHolder,
  isOpenGridOpenConnectHolderParameters,
  openGridOpenConnectHolderFileName,
  openGridOpenConnectHolderLayoutFor,
  openGridOpenConnectHolderSlotOriginsFor,
  openGridOpenConnectHolderStlFileName,
  OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION,
  OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS,
  validateOpenGridOpenConnectHolderParameters,
} from '../../../../cad-contract/units'
import type { ModelDefinition, ParameterField } from '../types'

const configuration = OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION
const defaults = OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS

function countField(key: 'columnCount' | 'rowCount', axis: 'X' | 'Y') {
  return {
    key,
    label: 'parameter.holderCompartmentCount',
    axis,
    unit: 'count',
    control: 'range',
    defaultValue: defaults[key],
    min: configuration.minCount,
    max: configuration.maxCount,
    step: 1,
  } as const satisfies ParameterField
}

function extentField(
  key: 'compartmentWidth' | 'compartmentDepth' | 'compartmentDiameter',
  label: string,
  axis: string,
) {
  return {
    key,
    label,
    axis,
    unit: 'mm',
    control: 'range-text',
    defaultValue: defaults[key],
    min: configuration.minCompartmentExtent,
    max: configuration.maxCompartmentExtent,
    step: 0.5,
    sliderMin: configuration.minCompartmentExtent,
    sliderMax: 150,
  } as const satisfies ParameterField
}

function bottomExtentField(
  key: 'bottomWidth' | 'bottomDepth' | 'bottomDiameter',
  label: string,
  axis: string,
) {
  return {
    key,
    label,
    axis,
    unit: 'mm',
    control: 'range-text',
    defaultValue: defaults[key],
    min: configuration.minBottomExtent,
    max: configuration.maxBottomExtent,
    step: 0.5,
    sliderMin: configuration.minBottomExtent,
    sliderMax: 150,
  } as const satisfies ParameterField
}

const OPENGRID_OPENCONNECT_HOLDER_PARAMETER_SCHEMA: ReadonlyArray<ParameterField> =
  [
    countField('columnCount', 'X'),
    countField('rowCount', 'Y'),
    extentField('compartmentWidth', 'parameter.holderCompartmentWidth', 'X'),
    extentField('compartmentDepth', 'parameter.holderCompartmentDepth', 'Y'),
    extentField(
      'compartmentDiameter',
      'parameter.holderCompartmentDiameter',
      'D',
    ),
    {
      key: 'compartmentHeight',
      label: 'parameter.holderCompartmentHeight',
      axis: 'Z',
      unit: 'mm',
      control: 'range-text',
      defaultValue: defaults.compartmentHeight,
      min: configuration.minCompartmentHeight,
      max: configuration.maxCompartmentHeight,
      step: 0.5,
      sliderMin: configuration.minCompartmentHeight,
      sliderMax: 200,
    },
    {
      key: 'wallThickness',
      label: 'parameter.holderWallThickness',
      axis: 'X/Y',
      unit: 'mm',
      control: 'range-text',
      defaultValue: defaults.wallThickness,
      min: configuration.minWallThickness,
      max: configuration.maxWallThickness,
      step: 0.1,
      sliderMin: configuration.minWallThickness,
      sliderMax: 10,
    },
    {
      key: 'bottomThickness',
      label: 'parameter.holderBottomThickness',
      axis: 'Z',
      unit: 'mm',
      control: 'range-text',
      defaultValue: defaults.bottomThickness,
      min: configuration.minBottomThickness,
      max: configuration.maxBottomThickness,
      step: 0.1,
      sliderMin: configuration.minBottomThickness,
      sliderMax: 10,
    },
    {
      key: 'frontCornerRadius',
      label: 'parameter.holderFrontCornerRadius',
      axis: 'X/Y',
      unit: 'mm',
      control: 'range-text',
      defaultValue: defaults.frontCornerRadius,
      min: configuration.minFrontCornerRadius,
      max: configuration.maxFrontCornerRadius,
      step: 0.1,
      sliderMin: configuration.minFrontCornerRadius,
      sliderMax: configuration.maxFrontCornerRadius,
    },
    {
      key: 'tiltAngle',
      label: 'parameter.holderForwardTilt',
      axis: 'Y/Z',
      unit: 'degree',
      control: 'range',
      defaultValue: defaults.tiltAngle,
      min: configuration.minTiltAngle,
      max: configuration.maxTiltAngle,
      step: configuration.tiltAngleStep,
    },
    {
      key: 'frontOpeningWidth',
      label: 'parameter.holderFrontOpeningWidth',
      axis: 'X',
      unit: 'mm',
      control: 'range-text',
      defaultValue: defaults.frontOpeningWidth,
      min: configuration.minFrontOpeningWidth,
      max: configuration.maxFrontOpeningWidth,
      step: 0.5,
      sliderMin: configuration.minFrontOpeningWidth,
      sliderMax: 150,
    },
    {
      key: 'frontOpeningBottomMargin',
      label: 'parameter.holderFrontOpeningBottomMargin',
      axis: 'Z',
      unit: 'mm',
      control: 'range-text',
      defaultValue: defaults.frontOpeningBottomMargin,
      min: configuration.minFrontOpeningBottomMargin,
      max: configuration.maxFrontOpeningBottomMargin,
      step: 0.5,
      sliderMin: configuration.minFrontOpeningBottomMargin,
      sliderMax: 100,
    },
    bottomExtentField('bottomWidth', 'parameter.holderBottomWidth', 'X'),
    bottomExtentField('bottomDepth', 'parameter.holderBottomDepth', 'Y'),
    bottomExtentField('bottomDiameter', 'parameter.holderBottomDiameter', 'D'),
  ]

function validateDefinitionParameters(value: unknown) {
  const validation = validateOpenGridOpenConnectHolderParameters(value)
  if (!validation.valid) return validation
  return {
    valid: true as const,
    value: {
      modelId: 'opengrid-openconnect-holder' as const,
      parameters: validation.value,
    },
  }
}

function requireParameters(parameters: ModelParameterValues) {
  if (!isOpenGridOpenConnectHolderParameters(parameters)) {
    throw new Error('MODEL_PARAMETERS_MISMATCH:opengrid-openconnect-holder')
  }
  return parameters
}

export const opengridOpenConnectHolderDefinition: ModelDefinition = {
  id: 'opengrid-openconnect-holder',
  buildKey: 'opengrid-openconnect-holder',
  family: 'opengrid',
  partCategory: 'container',
  supportedSystemContexts: ['wall'],
  displayName: 'models.model.opengrid-openconnect-holder.name',
  selectionLabel: 'models.model.opengrid-openconnect-holder.selection',
  selectionDescription: 'models.model.opengrid-openconnect-holder.description',
  parameterSchema: OPENGRID_OPENCONNECT_HOLDER_PARAMETER_SCHEMA,
  defaultParameters: { ...defaults },
  simplifiedPreview: (parameters) =>
    connectHolderPreview(requireParameters(parameters)),
  previewMetadata: { centeredOnXY: false, baseAtZ: 0 },
  previewImage: {
    src: '/model-previews/opengrid-openconnect-holder-wall.webp',
    alt: 'models.model.opengrid-openconnect-holder.alt',
    width: 640,
    height: 400,
  },
  validateParameters: validateDefinitionParameters,
  wallDisplay: {
    // The shared wall-body pipeline applies RotX(+tilt) then lifts the body
    // by installedBodyPivotZ; the print orientation undoes both.
    printToInstalledRotXDegrees: (parameters) =>
      requireParameters(parameters).tiltAngle,
    printToInstalledTranslationFor: (parameters) => {
      const layout = openGridOpenConnectHolderLayoutFor(
        requireParameters(parameters),
      )
      return [0, 0, layout.installedBodyPivotZ]
    },
    installedBoundsFor: (parameters) =>
      installedBoundsForOpenGridOpenConnectHolder(
        requireParameters(parameters),
      ),
    wallReadyRotation: { axis: [0, 1, -1], degrees: 180 },
    installedSocketOriginsFor: (parameters) =>
      openGridOpenConnectHolderSlotOriginsFor(requireParameters(parameters)),
  },
  boundsForParameters: (parameters) =>
    boundsForOpenGridOpenConnectHolder(requireParameters(parameters)),
  exportFileName: (parameters) =>
    openGridOpenConnectHolderFileName(requireParameters(parameters)),
  stlFileName: (parameters) =>
    openGridOpenConnectHolderStlFileName(requireParameters(parameters)),
  threeMfFileName: () => null,
}
