import { afterEach, describe, expect, it, vi } from 'vitest'

import type { MeshSnapshot } from '../../src/cad-contract/messages'
import type { WorkerEvent } from '../../src/cad-contract/messages'
import type { ModelBounds } from '../../src/cad-contract/units'

const harness = vi.hoisted(() => ({
  sentCommands: [] as unknown[],
  handler: null as ((event: WorkerEvent) => void) | null,
}))

vi.mock('../../src/features/cad/worker-client', () => {
  let operationCounter = 0
  return {
    CadWorkerClient: class {
      onEvent(handler: (event: WorkerEvent) => void) {
        harness.handler = handler
        return () => {}
      }
      onError() {
        return () => {}
      }
      send(command: unknown) {
        harness.sentCommands.push(command)
      }
      terminate() {}
    },
    newOperationId: (prefix: string) => `${prefix}-${(operationCounter += 1)}`,
  }
})

import {
  OPENGRID_OPENCONNECT_TILT_BIN_DEFAULT_PARAMETERS,
  openGridOpenConnectTiltBinStlFileName,
  type OpenGridOpenConnectTiltBinParameters,
} from '../../src/cad-contract/units'
import { createPlaygroundStore } from '../../src/features/cad/playground/store'
import { SCENE_FILE_SCHEMA_VERSION } from '../../src/cad-contract/scene'

let meshCounter = 0

function meshSnapshot(): MeshSnapshot {
  meshCounter += 1
  const bounds: ModelBounds = { min: [0, 0, 0], max: [20, 20, 20] }
  return {
    positions: new ArrayBuffer(0),
    normals: new ArrayBuffer(0),
    indices: new ArrayBuffer(0),
    bounds,
    triangleCount: meshCounter,
  } as unknown as MeshSnapshot
}

function deliverInstanceReady(
  modelId: string,
  parameters: Record<string, unknown>,
): MeshSnapshot {
  const mesh = meshSnapshot()
  harness.handler?.({
    kind: 'scene.instance.ready',
    operationId: 'unused',
    modelId,
    parameters,
    mesh,
    bounds: mesh.bounds,
  } as unknown as WorkerEvent)
  return mesh
}

function deliverEngineReady() {
  harness.handler?.({
    kind: 'engine.ready',
    operationId: 'unused',
    engine: { name: 'replicad', wasm: true },
  } as unknown as WorkerEvent)
}

const MODEL_ID = 'opengrid-openconnect-tilt-bin'

function tiltBin(
  overrides: Partial<OpenGridOpenConnectTiltBinParameters> = {},
) {
  return { ...OPENGRID_OPENCONNECT_TILT_BIN_DEFAULT_PARAMETERS, ...overrides }
}

function wallInstance(
  parameters: OpenGridOpenConnectTiltBinParameters,
  cellX: number,
  cellY: number,
) {
  const placement = { cellX, cellY, rotation: 0, supportedBy: null }
  return {
    modelId: MODEL_ID,
    parameters,
    placement,
    wallPlacement: placement,
  }
}

function sceneFile(instances: ReturnType<typeof wallInstance>[]) {
  return JSON.stringify({
    schemaVersion: SCENE_FILE_SCHEMA_VERSION,
    kind: 'shape-shortcut/scene',
    instances,
  })
}

describe('playground store with a tilt bin', () => {
  let store: ReturnType<typeof createPlaygroundStore> | null = null

  afterEach(() => {
    store?.dispose()
    store = null
    vi.unstubAllGlobals()
    vi.useRealTimers()
    harness.sentCommands.length = 0
    harness.handler = null
  })

  function wallStore() {
    vi.stubGlobal('window', { location: { origin: 'http://test.local' } })
    const next = createPlaygroundStore()
    store = next
    deliverEngineReady()
    next.setViewMode('wall')
    return next
  }

  function exportCommands() {
    return harness.sentCommands.filter((command) =>
      String((command as { kind?: string }).kind).includes('export'),
    )
  }

  it('keeps an imported assembly from exporting and exports a single part', async () => {
    vi.useFakeTimers()
    const next = wallStore()
    const assembly = tiltBin({ part: 'assembly' })
    const backplate = tiltBin({ part: 'backplate' })
    expect(
      next.importScene(
        sceneFile([
          wallInstance(assembly, 0, 0),
          wallInstance(backplate, 4, 0),
        ]),
      ),
    ).toBe(true)
    deliverInstanceReady(MODEL_ID, assembly)
    deliverInstanceReady(MODEL_ID, backplate)
    await vi.runOnlyPendingTimersAsync()
    const [first, second] = next.getSnapshot().instances
    expect(first?.meshState).toBe('ready')
    expect(second?.meshState).toBe('ready')

    for (const format of ['step', 'stl'] as const) {
      expect(next.exportInstance(first!.id, format)).toBe(false)
    }
    await vi.runOnlyPendingTimersAsync()
    expect(exportCommands()).toEqual([])
    expect(next.getSnapshot().instances[0]?.exportWorking).toBe(false)

    expect(next.exportInstance(second!.id, 'stl')).toBe(true)
    await vi.runOnlyPendingTimersAsync()
    const partStem = openGridOpenConnectTiltBinStlFileName(backplate).replace(
      /\.stl$/,
      '',
    )
    expect(exportCommands()).toEqual([
      expect.objectContaining({
        kind: 'scene.instance.export.stl',
        instanceId: second!.id,
        parameters: backplate,
        file: expect.objectContaining({
          name: expect.stringMatching(new RegExp(`^${partStem}-.+\\.stl$`)),
        }),
      }),
    ])
  })

  it.each(['closed', 'tilted'] as const)(
    'packs %s assemblies on adjacent cells without claiming an extra cell',
    (assemblyPose) => {
      const next = wallStore()
      const parameters = tiltBin({ assemblyPose, cols: 3, rows: 2 })
      expect(
        next.importScene(
          sceneFile([
            wallInstance(parameters, 0, 0),
            wallInstance(parameters, 8, 0),
          ]),
        ),
      ).toBe(true)
      const second = next.getSnapshot().instances[1]!.id
      const overlapsAt = (cellX: number, cellY: number) => {
        expect(next.setPlacement(second, cellX, cellY, 0)).toEqual({ ok: true })
        return next.getSnapshot().overlappingInstanceIds.length > 0
      }
      // Each unit claims exactly its cols × rows cells: the neighbours
      // touching its edges are free, one cell closer overlaps.
      expect(overlapsAt(parameters.cols, 0)).toBe(false)
      expect(overlapsAt(0, parameters.rows)).toBe(false)
      expect(overlapsAt(parameters.cols - 1, 0)).toBe(true)
      expect(overlapsAt(0, parameters.rows - 1)).toBe(true)
    },
  )
})
