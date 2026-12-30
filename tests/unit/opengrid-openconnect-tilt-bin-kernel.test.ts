import { beforeEach, describe, expect, it, vi } from 'vitest'
import { OPENGRID_OPENCONNECT_TILT_BIN_DEFAULT_PARAMETERS } from '../../src/cad-contract/units'
import type { KernelBuildContext } from '../../src/cad-kernel/model'

const mocks = vi.hoisted(() => ({
  buildOpenGridOpenConnectTiltBin: vi.fn(),
}))

vi.mock(
  '../../src/cad-kernel/components/opengrid-openconnect-tilt-bin/builder',
  () => ({
    buildOpenGridOpenConnectTiltBin: mocks.buildOpenGridOpenConnectTiltBin,
  }),
)

import {
  buildModelBRep,
  getKernelModelDefinition,
} from '../../src/cad-kernel/model'

const definitionModules = import.meta.glob<{ definition: { id: string } }>(
  '../../src/cad-kernel/components/*/definition.ts',
  { eager: true },
)

describe('OpenGrid OpenConnect tilt bin kernel registration', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('registers the model ID from a component directory of the same name', () => {
    const owners = Object.entries(definitionModules)
      .filter(
        ([, module]) =>
          module.definition.id === 'opengrid-openconnect-tilt-bin',
      )
      .map(([path]) => path)

    expect(owners).toEqual([
      '../../src/cad-kernel/components/opengrid-openconnect-tilt-bin/definition.ts',
    ])
    expect(
      getKernelModelDefinition('opengrid-openconnect-tilt-bin'),
    ).toMatchObject({ id: 'opengrid-openconnect-tilt-bin' })
  })

  it('dispatches the model through the locked-slot cache seam', async () => {
    const lockedSlot = { model: 'locked-slot' }
    const built = { model: 'opengrid-openconnect-tilt-bin' }
    const getLockedSlot = vi.fn(async () => lockedSlot)
    mocks.buildOpenGridOpenConnectTiltBin.mockImplementation(
      async (_parameters, context) => {
        expect(await context.getLockedSlot()).toBe(lockedSlot)
        return built
      },
    )
    const context = {
      getOpenGridOpenConnectShelfLockedSlot: getLockedSlot,
    } as unknown as KernelBuildContext

    await expect(
      buildModelBRep(
        'opengrid-openconnect-tilt-bin',
        { ...OPENGRID_OPENCONNECT_TILT_BIN_DEFAULT_PARAMETERS },
        context,
      ),
    ).resolves.toBe(built)
    expect(mocks.buildOpenGridOpenConnectTiltBin).toHaveBeenCalledWith(
      OPENGRID_OPENCONNECT_TILT_BIN_DEFAULT_PARAMETERS,
      expect.objectContaining({ getLockedSlot }),
    )
    expect(getLockedSlot).toHaveBeenCalledOnce()
  })

  it('rejects a missing locked-slot cache seam before calling the builder', async () => {
    await expect(
      buildModelBRep(
        'opengrid-openconnect-tilt-bin',
        { ...OPENGRID_OPENCONNECT_TILT_BIN_DEFAULT_PARAMETERS },
        {} as KernelBuildContext,
      ),
    ).rejects.toThrow(
      'MODEL_ASSET_CONTEXT_MISSING:opengrid-openconnect-tilt-bin-locked-slot',
    )
    expect(mocks.buildOpenGridOpenConnectTiltBin).not.toHaveBeenCalled()
  })
})
