import { beforeEach, describe, expect, it, vi } from 'vitest'
import type {
  WorkerCommand,
  WorkerEvent,
} from '../../src/cad-contract/messages'
import { OPENGRID_OPENCONNECT_TILT_BIN_DEFAULT_PARAMETERS } from '../../src/cad-contract/units'

const mocks = vi.hoisted(() => ({
  buildModelBRep: vi.fn(),
  buildModelBRepWithParts: vi.fn(),
  meshBRep: vi.fn(),
  serializeMesh: vi.fn(),
  assertOpenGridOpenConnectTiltBinShapeQuality: vi.fn(),
}))

vi.mock('../../src/cad-kernel/model', () => ({
  buildModelBRep: mocks.buildModelBRep,
  buildModelBRepWithParts: mocks.buildModelBRepWithParts,
}))
vi.mock('../../src/cad-kernel/mesh', () => ({
  meshBRep: mocks.meshBRep,
  serializeMesh: mocks.serializeMesh,
}))
vi.mock(
  '../../src/cad-kernel/components/opengrid-openconnect-tilt-bin/quality',
  () => ({
    assertOpenGridOpenConnectTiltBinShapeQuality:
      mocks.assertOpenGridOpenConnectTiltBinShapeQuality,
  }),
)

import {
  cadErrorCodeFor,
  cadErrorStageFor,
} from '../../src/workers/error-mapping'
import {
  generateCadCandidate,
  type CadWorkerGenerationContext,
} from '../../src/workers/cad-worker-generation'

const parameters = {
  ...OPENGRID_OPENCONNECT_TILT_BIN_DEFAULT_PARAMETERS,
  part: 'housing' as const,
}

const command: Extract<WorkerCommand, { kind: 'model.generate' }> = {
  version: 2,
  kind: 'model.generate',
  requestId: 'tilt-bin-request',
  operationId: 'tilt-bin-operation',
  generation: 1,
  modelId: 'opengrid-openconnect-tilt-bin',
  parameters,
  previewConfig: { tolerance: 0.01, angularTolerance: 0.1 },
}

const mesh = {
  positions: new Float32Array([0, 0, 0]),
  normals: new Float32Array([0, 0, 1]),
  indices: new Uint32Array([0, 0, 0]),
  bounds: { min: [0, 0, 0], max: [1, 1, 1] },
  triangleCount: 1,
}

function contextWith(lockedSlot: unknown): {
  context: CadWorkerGenerationContext
} {
  const events: WorkerEvent[] = []
  const context = {
    epoch: 'epoch-tilt-bin',
    assets: {
      getOpenGridOpenConnectShelfLockedSlot: vi.fn(async () => lockedSlot),
    },
    buildOptions: {},
    emit: (event: WorkerEvent) => events.push(event),
    emitProgress: vi.fn(),
    isGenerationCurrent: vi.fn(() => true),
    registerCandidate: vi.fn(() => vi.fn()),
    supersede: vi.fn(),
  } as unknown as CadWorkerGenerationContext
  return { context }
}

describe('OpenGrid OpenConnect tilt bin Worker quality gate', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    mocks.meshBRep.mockReturnValue(mesh)
    mocks.serializeMesh.mockReturnValue({
      positions: new ArrayBuffer(4),
      normals: new ArrayBuffer(4),
      indices: new ArrayBuffer(4),
      bounds: mesh.bounds,
      triangleCount: mesh.triangleCount,
    })
  })

  it('runs the gate with the shared locked slot before registration', async () => {
    const shape = { delete: vi.fn() }
    const lockedSlot = { delete: vi.fn() }
    mocks.buildModelBRep.mockResolvedValue(shape)
    mocks.assertOpenGridOpenConnectTiltBinShapeQuality.mockResolvedValue(
      undefined,
    )
    const { context } = contextWith(lockedSlot)

    await generateCadCandidate(command, context)

    expect(
      mocks.assertOpenGridOpenConnectTiltBinShapeQuality,
    ).toHaveBeenCalledWith(
      shape,
      parameters,
      mesh,
      lockedSlot,
      expect.objectContaining({
        isGenerationCurrent: expect.any(Function),
        yieldToEventLoop: expect.any(Function),
      }),
    )
    expect(context.registerCandidate).toHaveBeenCalledWith(
      expect.objectContaining({
        modelId: 'opengrid-openconnect-tilt-bin',
        parameters,
        shape,
      }),
    )
  })

  it('fails the generation with a diagnosable quality error and registers nothing', async () => {
    const message = 'OPENGRID_OPENCONNECT_TILT_BIN_QUALITY_FAILED:overhang'
    const shape = { delete: vi.fn() }
    mocks.buildModelBRep.mockResolvedValue(shape)
    mocks.assertOpenGridOpenConnectTiltBinShapeQuality.mockRejectedValue(
      new Error(message),
    )
    const { context } = contextWith({ delete: vi.fn() })

    await expect(generateCadCandidate(command, context)).rejects.toThrow(
      message,
    )

    expect(shape.delete).toHaveBeenCalledOnce()
    expect(context.registerCandidate).not.toHaveBeenCalled()
    expect(cadErrorCodeFor(message, 'model.generate')).toBe(
      'OPENGRID_QUALITY_INVALID',
    )
    expect(cadErrorStageFor('model.generate', message)).toBe('meshing')
  })
})
