import type { ComponentThreeMfMeta } from '../../cad-contract/three-mf'

/** The shape every per-component 3MF metadata module exports. */
export type ComponentThreeMfMetaModule = {
  threeMfMeta: ComponentThreeMfMeta
}

/** The metadata fields every component metadata module has to provide. */
const REQUIRED_TEXT_FIELDS = [
  'modelSettingsName',
  'platerName',
  'baseMaterialName',
  'baseMaterialColor',
  'accentMaterialName',
  'accentMaterialColor',
  'accentPartName',
] as const

function assertTextField(path: string, field: string, value: unknown): void {
  if (typeof value !== 'string' || value.length === 0) {
    throw new Error(`THREE_MF_META_FIELD_INVALID:${path}:${field}`)
  }
}

/**
 * Collects the per-component 3MF metadata modules into one metadata list.
 *
 * The modules are supplied by the caller so the collection can be exercised
 * with a synthetic module map. A malformed module or a duplicated model id
 * fails loudly instead of being silently ignored.
 */
export function collectComponentThreeMfMetas(
  modules: Readonly<Record<string, ComponentThreeMfMetaModule>>,
): ComponentThreeMfMeta[] {
  const metas: ComponentThreeMfMeta[] = []
  const seenModelIds = new Set<string>()

  for (const [path, module] of Object.entries(modules)) {
    const meta = module?.threeMfMeta
    if (!meta || typeof meta !== 'object') {
      throw new Error(`THREE_MF_META_MODULE_INVALID:${path}`)
    }
    if (typeof meta.modelId !== 'string' || meta.modelId.length === 0) {
      throw new Error(`THREE_MF_META_MODEL_ID_INVALID:${path}`)
    }
    for (const field of REQUIRED_TEXT_FIELDS) {
      assertTextField(path, field, meta[field])
    }
    if (meta.sourceFileName !== undefined) {
      assertTextField(path, 'sourceFileName', meta.sourceFileName)
    }
    if (seenModelIds.has(meta.modelId)) {
      throw new Error(`THREE_MF_META_MODEL_ID_DUPLICATED:${meta.modelId}`)
    }
    seenModelIds.add(meta.modelId)
    metas.push(meta)
  }

  return metas
}
