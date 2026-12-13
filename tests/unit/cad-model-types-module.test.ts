import { describe, expect, it } from 'vitest'

/**
 * `src/cad-kernel/model/types.ts` is excluded from the shared CAD paths in
 * `scripts/affected-tests.mjs`, so a change to it selects the related tests
 * instead of the full CAD group. That exclusion is only sound while the
 * module holds no runtime code: a module that exports a runtime value can
 * change a generated model.
 *
 * The check is on the module's runtime export surface, not on its source
 * text: a runtime declaration shows up as an exported value, and a type-only
 * module exports none.
 */
describe('the shared CAD model type module', () => {
  it('exports no runtime value', async () => {
    const module = await import('../../src/cad-kernel/model/types.ts')

    expect(Object.keys(module)).toEqual([])
  })
})
