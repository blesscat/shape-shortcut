import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { beforeAll, describe, expect, it } from 'vitest'
import { setOC, type Shape3D } from 'replicad'
import {
  OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS,
  type OpenGridOpenConnectHolderParameters,
} from '../../src/cad-contract/units'
import { buildOpenGridOpenConnectHolder } from '../../src/cad-kernel/components/opengrid-openconnect-holder/builder'
import { inspectOpenGridOpenConnectHolderShapeQuality } from '../../src/cad-kernel/components/opengrid-openconnect-holder/quality'
import {
  importOpenGridOpenConnectShelfLockedSlot,
  openGridOpenConnectShelfLockedSlotAssetUrl,
} from '../../src/cad-kernel/components/opengrid-openconnect-shelf/slot'
import { meshBRep } from '../../src/cad-kernel/mesh'

// This file owns its WASM instance: the heap only grows, so a shared
// instance that other tests have already grown would hide a gate leak.
;(globalThis as typeof globalThis & { __dirname?: string }).__dirname = dirname(
  fileURLToPath(import.meta.url),
)
const require = createRequire(import.meta.url)
;(globalThis as typeof globalThis & { require?: typeof require }).require =
  require
const initialiseOpenCascade = require('replicad-opencascadejs')
  .default as (options: {
  locateFile: () => string
}) => Promise<{ HEAPU8: Uint8Array }>
const WASM_PATH =
  require.resolve('replicad-opencascadejs/src/replicad_single.wasm')

let openCascade: { HEAPU8: Uint8Array }
let lockedSlot: Shape3D

beforeAll(async () => {
  openCascade = await initialiseOpenCascade({ locateFile: () => WASM_PATH })
  setOC(openCascade as unknown as Parameters<typeof setOC>[0])
  lockedSlot = await importOpenGridOpenConnectShelfLockedSlot(
    new Blob([
      readFileSync(fileURLToPath(openGridOpenConnectShelfLockedSlotAssetUrl)),
    ]),
  )
})

function heapBytes(): number {
  return openCascade.HEAPU8.length
}

describe('OpenGrid OpenConnect holder quality gate memory', () => {
  it(
    'runs repeatedly on an ellipse layout without growing the WASM heap',
    { timeout: 120_000 },
    async () => {
      const parameters: OpenGridOpenConnectHolderParameters = {
        ...OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS,
        compartmentShape: 'ellipse',
        compartmentWidth: 12,
        compartmentDepth: 8,
        compartmentHeight: 10,
        columnCount: 6,
        rowCount: 6,
      }
      const shape = await buildOpenGridOpenConnectHolder(parameters, {
        getLockedSlot: async () => lockedSlot,
      })
      try {
        const mesh = meshBRep(shape, {
          tolerance: 0.01,
          angularTolerance: 0.1,
        })
        const heapAfterMesh = heapBytes()

        for (let run = 0; run < 2; run += 1) {
          const quality = await inspectOpenGridOpenConnectHolderShapeQuality(
            shape,
            parameters,
            mesh,
            lockedSlot,
          )
          expect(quality.failures).toEqual([])
        }

        // The worker meshes, then gates, in one long-lived instance whose
        // heap never shrinks: the gate must reuse memory it frees rather than
        // leave boolean state for the garbage collector.
        expect(heapBytes()).toBeLessThanOrEqual(heapAfterMesh)
      } finally {
        shape.delete()
      }
    },
  )
})
