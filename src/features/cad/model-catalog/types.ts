import type { PreviewDescription } from '../progressive-preview/description'
import type {
  ModelBounds,
  ModelId,
  ModelParameterKey,
  ModelParameterValues,
  ModelValidation,
} from '../../../cad-contract/units'
import type { OpenGridSystemContext } from '../system-entry-context'

export type ModelFamily = 'opengrid' | 'other'

/**
 * Ratified part taxonomy for chooser-visible models: 基礎（base）pinned first,
 * 容器（container）as the main zone, then 配件（accessory）／工具（tool）／
 * 測試件（test）grouped in the collapsed tools section. Chooser-hidden legacy
 * models may omit it.
 */
export type PartCategory = 'base' | 'container' | 'accessory' | 'tool' | 'test'

export type ModelFamilyMetadata = {
  key: ModelFamily
  /** Stable translation key; never render this value directly. */
  label: string
  /** Stable translation key; never render this value directly. */
  description: string
}

export type ModelFamilyGroup = ModelFamilyMetadata & {
  definitions: ReadonlyArray<ModelDefinition<ModelPreviewImage>>
  subgroups?: ReadonlyArray<ModelSelectionSubgroup>
}

export type ModelSelectionSubgroup = {
  key: OpenGridSystemContext
  label: string
  definitions: ReadonlyArray<ModelDefinition<ModelPreviewImage>>
}

export type ParameterField = {
  key: ModelParameterKey
  /** Stable translation key; never render this value directly. */
  label: string
  axis: string
  unit: 'mm' | 'degree' | 'grid' | 'count' | 'dice'
  labelFormat?: 'axis' | 'label-axis' | 'label'
  control: 'text' | 'range' | 'range-text'
  defaultValue: number
  min: number
  max: number
  step: number
  sliderMin?: number
  sliderMax?: number
  sliderDirection?: 'ltr' | 'rtl'
}

export type ModelPreviewImage = {
  src: string
  /** Dark-appearance variant of the preview, selected via prefers-color-scheme. */
  darkSrc: string
  /** Stable translation key; never render this value directly. */
  alt: string
  width: number
  height: number
}

/**
 * Preview metadata as authored per component definition; the dark variant
 * asset is derived centrally from `src`, so authors never repeat it.
 */
export type ModelPreviewImageSpec = Omit<ModelPreviewImage, 'darkSrc'>

export type ModelParameterPresentation =
  | {
      kind: 'adjustable'
      /** Stable translation key for custom or conditional setting categories. */
      summaryKey?: string
      /** Stable translation key for the custom setting ranges and constraints. */
      detailsKey?: string
    }
  | {
      kind: 'fixed'
    }

export type FixedStepDownload = {
  url: string
  fileName: string
}

/**
 * A named parameter preset authored on a component definition. `overrides`
 * carries only the fields that differ from the definition's
 * `defaultParameters`; the merged result must pass the component's
 * `validateParameters` before it may be applied.
 */
export type ModelPreset = {
  id: string
  /** Stable translation key; never render this value directly. */
  labelKey: string
  overrides: Partial<ModelParameterValues>
}

/** Axis-angle rotation in the authored coordinate frame. */
export type WallDisplayRotation = {
  axis: readonly [number, number, number]
  degrees: number
}

/**
 * Presentation-level plan that mounts a component authored in the flat print
 * frame onto the playground wall board in its installed orientation: the
 * OpenConnect interface face against the board, the body protruding toward
 * +Y, storage openings facing up. It MUST NOT change generated geometry or
 * exports, which stay in the print frame.
 */
export type WallDisplayPlan = {
  /** Print-frame to installed-frame rotation about +X, in degrees. */
  printToInstalledRotXDegrees: (parameters: ModelParameterValues) => number
  /**
   * Rotation about the installed wall normal (+Y), in degrees, applied after
   * the rotation about +X, for a piece printed a quarter-turn away from its
   * installed attitude. Defaults to no rotation.
   */
  printToInstalledRotNormalDegrees?: (
    parameters: ModelParameterValues,
  ) => number
  /**
   * Installed-frame translation applied after the print-to-installed
   * rotations, for pieces whose installed frame is shifted relative to the
   * print origin. Defaults to no translation.
   */
  printToInstalledTranslationFor?: (
    parameters: ModelParameterValues,
  ) => readonly [number, number, number]
  /** Component bounds in the installed frame (wall face, protrusion, up). */
  installedBoundsFor: (parameters: ModelParameterValues) => ModelBounds
  /** Constant installed-frame to wall-ready-frame rotation. */
  wallReadyRotation: WallDisplayRotation
  /**
   * OpenConnect socket cell centers in the installed frame. When declared,
   * wall placements anchor on the socket grid so every socket registers
   * with a wall board cell; the body may overhang the socket span.
   */
  installedSocketOriginsFor?: (
    parameters: ModelParameterValues,
  ) => readonly (readonly [number, number, number])[]
}

export type ModelDefinition<
  PreviewImage extends ModelPreviewImageSpec = ModelPreviewImageSpec,
> = {
  id: ModelId
  buildKey: ModelId
  family: ModelFamily
  /** Ratified part category driving the chooser's 基礎/容器/工具 zones. */
  partCategory?: PartCategory
  /** Excludes a registered model from the chooser; it stays routable at `/cad/<id>`. */
  chooserHidden?: boolean
  /** Stable translation key; never render this value directly. */
  displayName: string
  selectionLabel?: string
  /** Stable translation key; never render this value directly. */
  selectionDescription: string
  parameterSchema: ReadonlyArray<ParameterField>
  parameterPresentation?: ModelParameterPresentation
  defaultParameters: ModelParameterValues
  /** Named parameter presets shown as apply buttons; optional. */
  presets?: ReadonlyArray<ModelPreset>
  /**
   * Where a preset's overrides are merged onto. `defaults` merges onto the
   * definition's `defaultParameters`, so applying a preset resets every
   * other parameter. `current` merges onto the parameters the user has now,
   * so a preset only changes the fields it overrides. Defaults to `defaults`.
   */
  presetBase?: 'defaults' | 'current'
  /** Required for every model. Receives validated parameters; synchronous and CAD-free. */
  simplifiedPreview: (parameters: ModelParameterValues) => PreviewDescription
  previewMetadata: { centeredOnXY: boolean; baseAtZ: number }
  previewImage?: PreviewImage
  validateParameters: (parameters: unknown) => ModelValidation
  boundsForParameters: (parameters: ModelParameterValues) => ModelBounds
  exportFileName: (parameters: ModelParameterValues) => string
  stlFileName: (parameters: ModelParameterValues) => string
  threeMfFileName?: (parameters: ModelParameterValues) => string | null
  /**
   * Stable translation key; a non-null key disables all downloads for the
   * current parameters and the key is rendered as the download hint (used
   * by the card-storage shell's assembly, which is preview-only).
   */
  exportBlockedHintKey?: (parameters: ModelParameterValues) => string | null
  fixedStepDownload?: (
    parameters: ModelParameterValues,
  ) => FixedStepDownload | null
  supportedSystemContexts?: ReadonlyArray<OpenGridSystemContext>
  systemContext?: OpenGridSystemContext
  wallDisplay?: WallDisplayPlan
}
