import { makeCompound, type Shape3D } from 'replicad'
import {
  openGridOpenConnectTiltBinLayoutFor,
  openGridOpenConnectTiltBinPoseFor,
  validateOpenGridOpenConnectTiltBinParameters,
  type OpenGridOpenConnectTiltBinBinPose,
  type OpenGridOpenConnectTiltBinParameters,
} from '../../../cad-contract/units'
import {
  openConnectWallBodyAsSingleSolid,
  openConnectWallBodyAssertGenerationCurrent,
  openConnectWallBodyYieldAtSafeBoundary,
} from '../shared/openconnect-wall-body'
import { deleteShape } from '../../lifetime/dispose'
import {
  buildTiltBinInstalledBackplate,
  orientTiltBinBackplateForPrint,
} from './backplate'
import { buildTiltBin, placeTiltBinInstalled } from './bin'
import type { TiltBinBuildContext } from './context'
import {
  buildTiltBinInstalledHousing,
  orientTiltBinHousingForPrint,
} from './housing'

export type { TiltBinBuildContext } from './context'

const NOT_SINGLE_SOLID =
  'OPENGRID_OPENCONNECT_TILT_BIN_QUALITY_FAILED:single-solid'

function reportStep(
  context: TiltBinBuildContext,
  completed: number,
  total: number,
): void {
  context.reportProgress?.({
    stage: 'building',
    completed,
    total,
    unit: 'steps',
  })
}

function validated(
  parameters: OpenGridOpenConnectTiltBinParameters,
): OpenGridOpenConnectTiltBinParameters {
  const validation = validateOpenGridOpenConnectTiltBinParameters(parameters)
  if (!validation.valid) {
    throw new Error('MODEL_PARAMETERS_MISMATCH:opengrid-openconnect-tilt-bin')
  }
  return validation.value
}

function asSingleSolid(shape: Shape3D): Shape3D {
  try {
    return openConnectWallBodyAsSingleSolid(shape, NOT_SINGLE_SOLID)
  } finally {
    deleteShape(shape)
  }
}

/** The three parts in the installed frame, the bin in the given pose. */
export async function buildOpenGridOpenConnectTiltBinInstalledParts(
  parameters: OpenGridOpenConnectTiltBinParameters,
  context: TiltBinBuildContext = {},
  pose: OpenGridOpenConnectTiltBinBinPose = openGridOpenConnectTiltBinPoseFor(
    parameters,
  ),
): Promise<{ backplate: Shape3D; housing: Shape3D; bin: Shape3D }> {
  const normalized = validated(parameters)
  const layout = openGridOpenConnectTiltBinLayoutFor(normalized)
  const built: Shape3D[] = []
  try {
    built.push(
      asSingleSolid(
        await buildTiltBinInstalledBackplate(normalized, layout, context),
      ),
    )
    reportStep(context, 1, 3)
    await openConnectWallBodyYieldAtSafeBoundary(context)
    built.push(
      asSingleSolid(
        await buildTiltBinInstalledHousing(normalized, layout, context),
      ),
    )
    reportStep(context, 2, 3)
    await openConnectWallBodyYieldAtSafeBoundary(context)
    built.push(
      placeTiltBinInstalled(
        asSingleSolid(buildTiltBin(layout, context.booleanOperations)),
        layout,
        pose,
      ),
    )
    reportStep(context, 3, 3)
    openConnectWallBodyAssertGenerationCurrent(context)
    const [backplate, housing, bin] = built as [Shape3D, Shape3D, Shape3D]
    return { backplate, housing, bin }
  } catch (error) {
    built.forEach(deleteShape)
    throw error
  }
}

/**
 * Builds the selected part. `assembly` is a compound of the three solids in
 * the installed frame for `assemblyPose` (no boolean between parts); every
 * single part is one solid in its print orientation with minimum Z = 0.
 */
export async function buildOpenGridOpenConnectTiltBin(
  parameters: OpenGridOpenConnectTiltBinParameters,
  context: TiltBinBuildContext = {},
): Promise<Shape3D> {
  const normalized = validated(parameters)
  const layout = openGridOpenConnectTiltBinLayoutFor(normalized)
  openConnectWallBodyAssertGenerationCurrent(context)
  switch (normalized.part) {
    case 'assembly': {
      const parts = await buildOpenGridOpenConnectTiltBinInstalledParts(
        normalized,
        context,
      )
      const solids = [parts.backplate, parts.housing, parts.bin]
      try {
        return makeCompound(solids).asShape3D()
      } finally {
        solids.forEach(deleteShape)
      }
    }
    case 'backplate': {
      const installed = asSingleSolid(
        await buildTiltBinInstalledBackplate(normalized, layout, context),
      )
      return orientTiltBinBackplateForPrint(installed, layout)
    }
    case 'housing': {
      const installed = asSingleSolid(
        await buildTiltBinInstalledHousing(normalized, layout, context),
      )
      return orientTiltBinHousingForPrint(installed, layout)
    }
    case 'bin':
      return asSingleSolid(buildTiltBin(layout, context.booleanOperations))
  }
}
