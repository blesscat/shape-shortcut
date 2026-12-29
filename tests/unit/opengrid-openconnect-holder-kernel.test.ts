import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Shape3D } from 'replicad'
import { OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS } from '../../src/cad-contract/units'
import type { KernelBuildContext } from '../../src/cad-kernel/model'

const mocks = vi.hoisted(() => ({
  buildOpenGridOpenConnectHolder: vi.fn(),
}))

vi.mock(
  '../../src/cad-kernel/components/opengrid-openconnect-holder/builder',
  async (importOriginal) => ({
    ...(await importOriginal<
      typeof import('../../src/cad-kernel/components/opengrid-openconnect-holder/builder')
    >()),
    buildOpenGridOpenConnectHolder: mocks.buildOpenGridOpenConnectHolder,
  }),
)

import {
  buildModelBRep,
  buildModelBRepWithParts,
  getKernelModelDefinition,
} from '../../src/cad-kernel/model'
import { createOpenGridOpenConnectHolderOwnedCompartmentCutters } from '../../src/cad-kernel/components/opengrid-openconnect-holder/builder'

function fakeShape() {
  return { delete: vi.fn() } as unknown as Shape3D
}

function contextWithLockedSlot(getLockedSlot: () => Promise<unknown>) {
  return {
    getOpenGridOpenConnectShelfLockedSlot: getLockedSlot,
    getModularGridBaseTemplate: vi.fn(),
    getHswCellTemplate: vi.fn(),
  } as unknown as KernelBuildContext
}

describe('OpenGrid OpenConnect holder kernel registration', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('dispatches the exact holder snapshot through the shared locked-slot cache seam', async () => {
    const lockedSlot = { model: 'locked-slot' }
    const built = { model: 'opengrid-openconnect-holder' }
    const getLockedSlot = vi.fn(async () => lockedSlot)
    mocks.buildOpenGridOpenConnectHolder.mockImplementation(
      async (_parameters, context) => {
        expect(await context.getLockedSlot()).toBe(lockedSlot)
        return built
      },
    )
    const parameters = {
      ...OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS,
      compartmentShape: 'ellipse' as const,
    }

    await expect(
      buildModelBRep(
        'opengrid-openconnect-holder',
        parameters,
        contextWithLockedSlot(getLockedSlot),
      ),
    ).resolves.toBe(built)
    expect(
      getKernelModelDefinition('opengrid-openconnect-holder'),
    ).toMatchObject({ id: 'opengrid-openconnect-holder' })
    expect(mocks.buildOpenGridOpenConnectHolder).toHaveBeenCalledWith(
      parameters,
      expect.objectContaining({ getLockedSlot }),
    )
    expect(getLockedSlot).toHaveBeenCalledOnce()
  })

  it('rejects a missing locked-slot cache seam before calling the builder', async () => {
    const context = {
      getModularGridBaseTemplate: vi.fn(),
      getHswCellTemplate: vi.fn(),
    } as unknown as KernelBuildContext

    await expect(
      buildModelBRep(
        'opengrid-openconnect-holder',
        { ...OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS },
        context,
      ),
    ).rejects.toThrow(
      'MODEL_ASSET_CONTEXT_MISSING:opengrid-openconnect-holder-locked-slot',
    )
    expect(mocks.buildOpenGridOpenConnectHolder).not.toHaveBeenCalled()
  })

  it('rejects an organizer snapshot with the holder mismatch error', async () => {
    await expect(
      getKernelModelDefinition('opengrid-openconnect-holder')!.build(
        { holeShape: 'circle' } as never,
        contextWithLockedSlot(vi.fn()),
      ),
    ).rejects.toThrow('MODEL_PARAMETERS_MISMATCH:opengrid-openconnect-holder')
    expect(mocks.buildOpenGridOpenConnectHolder).not.toHaveBeenCalled()
  })

  it('has no multipart build, so the with-parts route uses the generic guard', async () => {
    await expect(
      buildModelBRepWithParts(
        'opengrid-openconnect-holder',
        null as never,
        contextWithLockedSlot(vi.fn()),
      ),
    ).rejects.toThrow('MODEL_PARAMETERS_INVALID')
  })
})

describe('OpenGrid OpenConnect holder native ownership', () => {
  it('deletes earlier compartment cutters when a later cutter factory fails', () => {
    const first = fakeShape()
    const factory = vi
      .fn<() => Shape3D>()
      .mockReturnValueOnce(first)
      .mockImplementationOnce(() => {
        throw new Error('CUTTER_FACTORY_FAILED')
      })

    expect(() =>
      createOpenGridOpenConnectHolderOwnedCompartmentCutters(
        OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS,
        [
          [0, 0],
          [1, 1],
        ],
        factory,
      ),
    ).toThrow('CUTTER_FACTORY_FAILED')
    expect(first.delete).toHaveBeenCalledOnce()
  })

  it('returns one owned cutter per compartment centre', () => {
    const cutters = createOpenGridOpenConnectHolderOwnedCompartmentCutters(
      OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS,
      [
        [0, 0],
        [1, 1],
        [2, 2],
      ],
      () => fakeShape(),
    )
    expect(cutters).toHaveLength(3)
  })
})
