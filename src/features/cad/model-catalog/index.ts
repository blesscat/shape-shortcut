import { tissueBoxDefinition as rawTissueBoxDefinition } from './components/opengrid-openconnect-tissue-box'
import { opengridLabelSlotTestDefinition as rawOpengridLabelSlotTestDefinition } from './components/opengrid-label-slot-test'
import { opengridLabelLedgeTestDefinition as rawOpengridLabelLedgeTestDefinition } from './components/opengrid-label-ledge-test'
import type { ModelId } from '../../../cad-contract/units'
import {
  systemContextQuery,
  systemContextLabelKey,
  type OpenGridSystemContext,
} from '../system-entry-context'
import { boxDefinition as rawBoxDefinition } from './components/box'
import { gameBoxDefinition as rawGameBoxDefinition } from './components/game-box'
import { hexagonalColumnDefinition as rawHexagonalColumnDefinition } from './components/hexagonal-column'
import { hswCellDefinition as rawHswCellDefinition } from './components/hsw-cell'
import { modularGridBaseDefinition as rawModularGridBaseDefinition } from './components/modular-grid-base'
import { opengridDefinition as rawOpengridDefinition } from './components/opengrid'
import { opengridDividerDefinition as rawOpengridDividerDefinition } from './components/opengrid-divider'
import { opengridOrganizerBoxDefinition as rawOpengridOrganizerBoxDefinition } from './components/opengrid-organizer-box'
import { opengridStackableBoxDefinition as rawOpengridStackableBoxDefinition } from './components/opengrid-stackable-box'
import { opengridStackableCylinderDefinition as rawOpengridStackableCylinderDefinition } from './components/opengrid-stackable-cylinder'
import { opengridSnapDefinition as rawOpengridSnapDefinition } from './components/opengrid-snap'
import { opengridWallCoverDefinition as rawOpengridWallCoverDefinition } from './components/opengrid-wall-cover'
import { openGridSnapRemoverDefinition as rawOpenGridSnapRemoverDefinition } from './components/opengrid-snap-remover'
import { opengridPillarDefinition as rawOpengridPillarDefinition } from './components/opengrid-pillar'
import { opengridOpenShelfDefinition as rawOpengridOpenShelfDefinition } from './components/opengrid-open-shelf'
import { opengridOpenConnectShelfDefinition as rawOpengridOpenConnectShelfDefinition } from './components/opengrid-openconnect-shelf'
import { opengridOpenConnectOrganizerDefinition as rawOpengridOpenConnectOrganizerDefinition } from './components/opengrid-openconnect-organizer'
import { opengridOpenConnectTiltBinDefinition as rawOpengridOpenConnectTiltBinDefinition } from './components/opengrid-openconnect-tilt-bin'
import { opengridLabelCardDefinition as rawOpengridLabelCardDefinition } from './components/opengrid-label-card'
import type {
  ModelDefinition,
  ModelFamily,
  ModelFamilyGroup,
  ModelFamilyMetadata,
  ModelPreviewImage,
  ModelSelectionSubgroup,
  PartCategory,
} from './types'

export { displayParameterLabel } from './labels'
export { unitLabelFor } from './labels'
export {
  exportFormatsLineKeyFor,
  STL_UNSUPPORTED_MODEL_IDS,
  threeMfAvailabilityFor,
  type ThreeMfAvailability,
} from './export-formats'
export {
  parameterPresentationFor,
  parameterStaticSummaryKeysFor,
} from './presentation'
export type {
  ModelDefinition,
  ModelFamily,
  ModelFamilyGroup,
  ModelFamilyMetadata,
  ModelParameterPresentation,
  ModelPreset,
  ModelPreviewImage,
  ModelSelectionSubgroup,
  PartCategory,
  ParameterField,
  FixedStepDownload,
} from './types'
export type { OpenGridSystemContext } from '../system-entry-context'

/**
 * Catalog definitions exposed with the derived dark preview asset so every
 * consumer shares one object identity per model (raw component definitions
 * stay preview-agnostic and name only the light asset).
 */
export const boxDefinition: ModelDefinition<ModelPreviewImage> =
  withDerivedDarkPreview(rawBoxDefinition)
export const gameBoxDefinition: ModelDefinition<ModelPreviewImage> =
  withDerivedDarkPreview(rawGameBoxDefinition)
export const hexagonalColumnDefinition: ModelDefinition<ModelPreviewImage> =
  withDerivedDarkPreview(rawHexagonalColumnDefinition)
export const hswCellDefinition: ModelDefinition<ModelPreviewImage> =
  withDerivedDarkPreview(rawHswCellDefinition)
export const modularGridBaseDefinition: ModelDefinition<ModelPreviewImage> =
  withDerivedDarkPreview(rawModularGridBaseDefinition)
export const opengridDefinition: ModelDefinition<ModelPreviewImage> =
  withDerivedDarkPreview(rawOpengridDefinition)
export const opengridDividerDefinition: ModelDefinition<ModelPreviewImage> =
  withDerivedDarkPreview(rawOpengridDividerDefinition)
export const opengridOrganizerBoxDefinition: ModelDefinition<ModelPreviewImage> =
  withDerivedDarkPreview(rawOpengridOrganizerBoxDefinition)
export const opengridStackableBoxDefinition: ModelDefinition<ModelPreviewImage> =
  withDerivedDarkPreview(rawOpengridStackableBoxDefinition)
export const opengridStackableCylinderDefinition: ModelDefinition<ModelPreviewImage> =
  withDerivedDarkPreview(rawOpengridStackableCylinderDefinition)
export const opengridSnapDefinition: ModelDefinition<ModelPreviewImage> =
  withDerivedDarkPreview(rawOpengridSnapDefinition)
export const opengridWallCoverDefinition: ModelDefinition<ModelPreviewImage> =
  withDerivedDarkPreview(rawOpengridWallCoverDefinition)
export const openGridSnapRemoverDefinition: ModelDefinition<ModelPreviewImage> =
  withDerivedDarkPreview(rawOpenGridSnapRemoverDefinition)
export const opengridPillarDefinition: ModelDefinition<ModelPreviewImage> =
  withDerivedDarkPreview(rawOpengridPillarDefinition)
export const opengridOpenShelfDefinition: ModelDefinition<ModelPreviewImage> =
  withDerivedDarkPreview(rawOpengridOpenShelfDefinition)
export const opengridOpenConnectShelfDefinition: ModelDefinition<ModelPreviewImage> =
  withDerivedDarkPreview(rawOpengridOpenConnectShelfDefinition)
export const tissueBoxDefinition = withDerivedDarkPreview(
  rawTissueBoxDefinition,
)

export const opengridOpenConnectOrganizerDefinition: ModelDefinition<ModelPreviewImage> =
  withDerivedDarkPreview(rawOpengridOpenConnectOrganizerDefinition)
export const opengridOpenConnectTiltBinDefinition: ModelDefinition<ModelPreviewImage> =
  withDerivedDarkPreview(rawOpengridOpenConnectTiltBinDefinition)
export const opengridLabelCardDefinition: ModelDefinition<ModelPreviewImage> =
  withDerivedDarkPreview(rawOpengridLabelCardDefinition)

export const opengridLabelSlotTestDefinition: ModelDefinition<ModelPreviewImage> =
  withDerivedDarkPreview(rawOpengridLabelSlotTestDefinition)

export const opengridLabelLedgeTestDefinition: ModelDefinition<ModelPreviewImage> =
  withDerivedDarkPreview(rawOpengridLabelLedgeTestDefinition)

/** Dark variant asset name derived from the light asset name: x.webp → x-dark.webp */
export function darkPreviewSrcFor(src: string): string {
  return src.replace(/\.webp$/, '-dark.webp')
}

function withDerivedDarkPreview(
  definition: ModelDefinition,
): ModelDefinition<ModelPreviewImage> {
  const preview = definition.previewImage
  if (!preview) {
    return { ...definition, previewImage: undefined }
  }
  return {
    ...definition,
    previewImage: {
      ...preview,
      darkSrc: darkPreviewSrcFor(preview.src),
    },
  }
}

/**
 * Registration order is the presentation order: within each system subgroup,
 * 基礎（Board, Snap）→ 容器 → 工具／配件／測試件. partitionByPartZone relies
 * on this relative order inside each zone.
 */
export const modelDefinitions: ReadonlyArray<
  ModelDefinition<ModelPreviewImage>
> = [
  boxDefinition,
  modularGridBaseDefinition,
  hswCellDefinition,
  hexagonalColumnDefinition,
  opengridDefinition,
  opengridSnapDefinition,
  opengridStackableBoxDefinition,
  opengridStackableCylinderDefinition,
  opengridOrganizerBoxDefinition,
  opengridOpenShelfDefinition,
  opengridOpenConnectShelfDefinition,
  opengridOpenConnectOrganizerDefinition,
  opengridOpenConnectTiltBinDefinition,
  tissueBoxDefinition,
  openGridSnapRemoverDefinition,
  opengridPillarDefinition,
  opengridDividerDefinition,
  opengridWallCoverDefinition,
  opengridLabelCardDefinition,
  opengridLabelSlotTestDefinition,
  opengridLabelLedgeTestDefinition,
  gameBoxDefinition,
]

export const modelFamilyOrder: ReadonlyArray<ModelFamily> = [
  'opengrid',
  'other',
]

export const modelFamilyMetadata: Readonly<
  Record<ModelFamily, ModelFamilyMetadata>
> = {
  opengrid: {
    key: 'opengrid',
    label: 'models.family.opengrid',
    description: 'models.family.opengridDescription',
  },
  other: {
    key: 'other',
    label: 'models.family.other',
    description: 'models.family.otherDescription',
  },
}

function contextPreviewFor(
  definition: ModelDefinition<ModelPreviewImage>,
  context: OpenGridSystemContext,
) {
  if (!definition.previewImage) return undefined
  const src = `/model-previews/${definition.id}-${context}.webp`
  return {
    ...definition.previewImage,
    src,
    darkSrc: darkPreviewSrcFor(src),
    alt: definition.previewImage.alt,
  }
}

export function contextPreviewImageFor(
  definition: ModelDefinition<ModelPreviewImage>,
  context: OpenGridSystemContext,
): ModelPreviewImage | undefined {
  return contextPreviewFor(definition, context)
}

function entryForContext(
  definition: ModelDefinition<ModelPreviewImage>,
  context: OpenGridSystemContext,
): ModelDefinition<ModelPreviewImage> {
  return {
    ...definition,
    systemContext: context,
    previewImage: contextPreviewFor(definition, context),
  }
}

function openGridSubgroups(
  definitions: ReadonlyArray<ModelDefinition<ModelPreviewImage>>,
): ReadonlyArray<ModelSelectionSubgroup> {
  const openGridDefinitions = definitions.filter(
    (definition) => definition.family === 'opengrid',
  )
  const supportsContext = (
    definition: ModelDefinition<ModelPreviewImage>,
    context: OpenGridSystemContext,
  ): boolean => {
    return definition.supportedSystemContexts?.includes(context) ?? false
  }
  const desk = openGridDefinitions
    .filter((definition) => supportsContext(definition, 'desk'))
    .map((definition) => entryForContext(definition, 'desk'))
  const wall = openGridDefinitions
    .filter((definition) => supportsContext(definition, 'wall'))
    .map((definition) => entryForContext(definition, 'wall'))
  return [
    {
      key: 'desk',
      label: 'models.context.desk',
      definitions: desk,
    },
    {
      key: 'wall',
      label: 'models.context.wall',
      definitions: wall,
    },
  ]
}

/**
 * Ratified chooser zones: 基礎 pinned first, 容器 as the main grid, and the
 * rest（工具 → 配件 → 測試件）collapsed together. Unclassified definitions
 * keep their catalog order at the tail so a missing partCategory stays visible
 * instead of silently disappearing from the chooser.
 */
const partZoneRank: Record<PartCategory, number> = {
  base: 0,
  container: 1,
  tool: 2,
  accessory: 3,
  test: 4,
}

export type PartZoneBuckets = {
  base: ReadonlyArray<ModelDefinition<ModelPreviewImage>>
  containers: ReadonlyArray<ModelDefinition<ModelPreviewImage>>
  tools: ReadonlyArray<ModelDefinition<ModelPreviewImage>>
}

export function partitionByPartZone(
  definitions: ReadonlyArray<ModelDefinition<ModelPreviewImage>>,
): PartZoneBuckets {
  const base: ModelDefinition<ModelPreviewImage>[] = []
  const containers: ModelDefinition<ModelPreviewImage>[] = []
  const tools: ModelDefinition<ModelPreviewImage>[] = []
  for (const definition of definitions) {
    if (definition.partCategory === 'base') base.push(definition)
    else if (definition.partCategory === 'container') {
      containers.push(definition)
    } else {
      tools.push(definition)
    }
  }
  // Unclassified definitions share a finite sentinel rank; Infinity would
  // make two unclassified entries compare as NaN (Infinity - Infinity) and
  // rely on V8 treating NaN as 0 to preserve order.
  const unclassifiedRank = Number.MAX_SAFE_INTEGER
  const rankFor = (definition: ModelDefinition<ModelPreviewImage>) =>
    definition.partCategory
      ? partZoneRank[definition.partCategory]
      : unclassifiedRank
  tools.sort((a, b) => rankFor(a) - rankFor(b))
  return { base, containers, tools }
}

export function groupModelDefinitions(
  definitions: ReadonlyArray<
    ModelDefinition<ModelPreviewImage>
  > = modelDefinitions,
): ReadonlyArray<ModelFamilyGroup> {
  return modelFamilyOrder.map((family) => {
    if (family === 'opengrid') {
      const subgroups = openGridSubgroups(definitions)
      return {
        ...modelFamilyMetadata[family],
        definitions: subgroups.flatMap((subgroup) => subgroup.definitions),
        subgroups,
      }
    }
    return {
      ...modelFamilyMetadata[family],
      definitions: definitions.filter(
        (definition) =>
          definition.family === family && !definition.chooserHidden,
      ),
    }
  })
}

export function modelSelectionLabelFor(
  definition: ModelDefinition<ModelPreviewImage>,
): string {
  return definition.selectionLabel ?? definition.displayName
}

export function getModelDefinition(
  modelId: ModelId,
): ModelDefinition<ModelPreviewImage> | undefined {
  return modelDefinitions.find((definition) => definition.id === modelId)
}

export function cadPathForModel(
  modelId: ModelId,
  systemContext?: OpenGridSystemContext,
): string {
  const definition = getModelDefinition(modelId)
  if (!definition) throw new Error(`UNKNOWN_MODEL_ID:${modelId}`)
  return `/cad/${definition.id}${systemContextQuery(systemContext)}`
}

export function modelIdForCadPath(pathname: string): ModelId | undefined {
  const normalizedPath = pathname.replace(/\/+$/, '')
  const prefix = '/cad/'
  if (!normalizedPath.startsWith(prefix)) return undefined

  const slug = normalizedPath.slice(prefix.length)
  if (!slug || slug.includes('/')) return undefined

  return modelDefinitions.find((definition) => definition.id === slug)?.id
}
