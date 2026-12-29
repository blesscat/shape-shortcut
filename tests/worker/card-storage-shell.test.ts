import { createRequire } from 'node:module'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { beforeAll, describe, expect, it } from 'vitest'
import { measureVolume, type Shape3D } from 'replicad'
import { initialiseCadKernel } from '../../src/cad-kernel/initialise'
import { deleteShape } from '../../src/cad-kernel/lifetime/dispose'
import { countSolids } from '../../src/cad-kernel/shape-query/solids'
import { buildCardBoxBoxFromGeometry } from '../../src/cad-kernel/components/card-storage-shell/box'
import { buildCardBoxLidFromGeometry } from '../../src/cad-kernel/components/card-storage-shell/lid'
import { buildCardBoxDividerFromGeometry } from '../../src/cad-kernel/components/card-storage-shell/divider'
import { gameBoxGeometryOf } from '../../src/cad-kernel/components/game-box/geometry'
import {
  GAME_BOX_CONFIGURATION,
  type GameBoxModuleIndex,
  type GameBoxParameters,
} from '../../src/cad-contract/units'
import {
  CARD_STORAGE_SHELL_GEOMETRY,
  type ShellGeometryEntry,
  type ShellSignature,
} from './card-storage-shell.fixture'

;(globalThis as typeof globalThis & { __dirname?: string }).__dirname = dirname(
  fileURLToPath(import.meta.url),
)
const require = createRequire(import.meta.url)
;(globalThis as typeof globalThis & { require?: typeof require }).require =
  require

/** Volume tolerance, relative to the recorded volume: one part per million. */
const VOLUME_RELATIVE_TOLERANCE = 1e-6
/** Bounds tolerance in millimetres. */
const BOUNDS_ABSOLUTE_TOLERANCE = 1e-4

type ModuleSpec = {
  type: 'cards' | 'dice' | 'miniCard'
  cardDepth?: number
}

/**
 * A game-box design the shell is built for. The shell only reads the card
 * size and the derived storage depth, so the module list is what decides the
 * slot rack the box is cut with.
 */
function parameters(
  modules: readonly ModuleSpec[],
  overrides: Partial<GameBoxParameters> = {},
): GameBoxParameters {
  const values: Record<string, unknown> = {}
  modules.forEach((module, position) => {
    const index = (position + 1) as GameBoxModuleIndex
    values[`module${index}Type`] = module.type
    if (module.cardDepth !== undefined) {
      values[`module${index}CardDepth`] = module.cardDepth
    }
  })
  return {
    ...GAME_BOX_CONFIGURATION.defaultParameters,
    ...values,
    ...overrides,
  } as GameBoxParameters
}

/**
 * The shell cases: the default game-box, the smallest and the largest card
 * size the shell accepts, and a mixed module list with a dice holder and a
 * mini-card adapter.
 */
const CASES: ReadonlyArray<{
  label: keyof typeof CARD_STORAGE_SHELL_GEOMETRY
  parameters: GameBoxParameters
}> = [
  {
    label: 'default',
    parameters: GAME_BOX_CONFIGURATION.defaultParameters,
  },
  {
    label: 'smallest',
    parameters: parameters([{ type: 'cards', cardDepth: 19 }], {
      cardWidth: 40,
      cardHeight: 60,
    }),
  },
  {
    label: 'largest',
    parameters: parameters([{ type: 'cards', cardDepth: 149 }], {
      cardWidth: 100,
      cardHeight: 150,
    }),
  },
  {
    label: 'mixed',
    parameters: parameters(
      [
        { type: 'cards', cardDepth: 30 },
        { type: 'dice' },
        { type: 'miniCard' },
        { type: 'cards', cardDepth: 20 },
      ],
      { cardWidth: 70, cardHeight: 120 },
    ),
  },
]

function signatureOf(shape: Shape3D): ShellSignature {
  const bounds = shape.boundingBox
  try {
    const corners = bounds.bounds as number[][]
    const [minimum, maximum] = corners
    return {
      volume: measureVolume(shape),
      bounds: [
        minimum[0],
        minimum[1],
        minimum[2],
        maximum[0],
        maximum[1],
        maximum[2],
      ],
      solids: countSolids(shape),
    }
  } finally {
    bounds.delete()
  }
}

function expectSameGeometry(
  actual: ShellSignature,
  expected: ShellSignature,
): void {
  const volumeTolerance = Math.max(
    Math.abs(expected.volume) * VOLUME_RELATIVE_TOLERANCE,
    Number.EPSILON,
  )
  expect(Math.abs(actual.volume - expected.volume)).toBeLessThanOrEqual(
    volumeTolerance,
  )
  for (let index = 0; index < expected.bounds.length; index += 1) {
    expect(
      Math.abs(actual.bounds[index] - expected.bounds[index]),
    ).toBeLessThanOrEqual(BOUNDS_ABSOLUTE_TOLERANCE)
  }
  expect(actual.solids).toBe(expected.solids)
}

/**
 * Builds the three shell parts exactly the way `game-box` builds them: the
 * box with the slot rack of the module list, the lid in the assembled frame
 * and the plain divider plate.
 */
function buildShellParts(parameters: GameBoxParameters): {
  box: Shape3D
  lid: Shape3D
  divider: Shape3D
} {
  const geometry = gameBoxGeometryOf(parameters)
  return {
    box: buildCardBoxBoxFromGeometry(geometry.cardBox, geometry.slotCentres),
    lid: buildCardBoxLidFromGeometry(geometry.cardBox),
    divider: buildCardBoxDividerFromGeometry(geometry.cardBox),
  }
}

describe('card-storage shell geometry', () => {
  beforeAll(async () => {
    await initialiseCadKernel(
      require.resolve('replicad-opencascadejs/src/replicad_single.wasm'),
    )
  })

  it.each(CASES)(
    'builds the $label box, lid and divider with the recorded geometry',
    ({ label, parameters: snapshot }) => {
      const expected: ShellGeometryEntry = CARD_STORAGE_SHELL_GEOMETRY[label]
      const parts = buildShellParts(snapshot)
      try {
        expectSameGeometry(signatureOf(parts.box), expected.box)
        expectSameGeometry(signatureOf(parts.lid), expected.lid)
        expectSameGeometry(signatureOf(parts.divider), expected.divider)
      } finally {
        deleteShape(parts.box)
        deleteShape(parts.lid)
        deleteShape(parts.divider)
      }
    },
    120_000,
  )
})
