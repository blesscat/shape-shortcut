/**
 * The `opengrid-openconnect-holder` model definition owned by this component.
 *
 * The shared registry in `src/cad-kernel/model/index.ts` collects this module
 * automatically, so adding or changing this component never requires editing
 * that shared file. The holder has no multipart (three-colour) build path:
 * its catalog definition reports no 3MF filename.
 */

import type { Shape3D } from 'replicad'
import {
  isOpenGridOpenConnectHolderParameters,
  type ModelParameterValues,
} from '../../../cad-contract/units'
import { buildOpenGridOpenConnectHolder } from './builder'
import type {
  ComponentModelDefinition,
  KernelBuildContext,
} from '../../model/types'

async function buildOpenGridOpenConnectHolderModel(
  parameters: ModelParameterValues,
  context: KernelBuildContext,
): Promise<Shape3D> {
  if (!isOpenGridOpenConnectHolderParameters(parameters)) {
    throw new Error('MODEL_PARAMETERS_MISMATCH:opengrid-openconnect-holder')
  }
  if (!context.getOpenGridOpenConnectShelfLockedSlot) {
    throw new Error(
      'MODEL_ASSET_CONTEXT_MISSING:opengrid-openconnect-holder-locked-slot',
    )
  }
  return buildOpenGridOpenConnectHolder(parameters, {
    getLockedSlot: context.getOpenGridOpenConnectShelfLockedSlot,
    isGenerationCurrent: context.isGenerationCurrent,
    yieldToEventLoop: context.yieldToEventLoop,
    reportProgress: context.reportProgress,
    booleanOperations: context.booleanOperations,
  })
}

export const definition: ComponentModelDefinition = {
  id: 'opengrid-openconnect-holder',
  build: buildOpenGridOpenConnectHolderModel,
}
