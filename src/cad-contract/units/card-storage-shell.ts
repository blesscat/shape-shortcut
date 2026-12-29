/**
 * Contract of the shared card-storage shell.
 *
 * The shell is the card box body, the sliding lid and the divider plate that
 * the `game-box` component builds on. Its constants and parameter semantics
 * were moved here from the retired `card-box` component verbatim, so every
 * value in this file is unchanged; only the card-box product surface (the
 * model id, the parameter validator, the export file names and the part
 * catalogue) was left behind.
 *
 * The `cardBox*` names are kept on purpose: the rename to `cardStorageShell*`
 * is a separate change that must not touch the geometry.
 */

export type CardBoxPart = 'assembly' | 'box' | 'lid' | 'divider' | 'cover'

export type CardBoxTabPosition = 'left' | 'center' | 'right'

export type CardBoxStyle = 'raised' | 'flat'

/**
 * The card-shaped parameter view the shell builders read. A component that
 * builds on the shell computes its own parameter set and hands the card
 * shape over as this view, so the builders never depend on a component
 * snapshot.
 */
export type CardBoxParameters = {
  part: CardBoxPart
  cardWidth: number
  cardHeight: number
  storageDepth: number
  dividerTabPosition: CardBoxTabPosition
  dividerText: string
  dividerStyle: CardBoxStyle
  coverTitle: string
  coverTitleTextHeight: number
  coverSubtitle: string
  coverSubtitleTextHeight: number
  coverSvgWidth: number
  coverVerticalPosition: number
  coverStyle: CardBoxStyle
  usesCoverSvg: boolean
  coverSvgFingerprint: string
}

/**
 * Fixed constants of the original FreeCAD design. They are deliberately not
 * exposed as parameters: `t` is the wall/shell thickness, `c` the sliding
 * clearance between the box rails and the lid grooves. Users enter the card
 * size; the interior width adds the 0.5 mm sheet-size allowance internally.
 */
export const CARD_BOX_CONFIGURATION = {
  wallThickness: 3,
  clearance: 0.2,
  interiorWidthAllowance: 0.5,
  floorThickness: 2,
  coverPlateThickness: 0.6,
  /** Sliding-lid roof thickness (z 127.2..129 at defaults). */
  lidRoofThickness: 1.8,
  accentDepth: 0.4,
  dividerPlateThickness: 0.85,
  dividerSlotWidth: 1,
  dividerSlotPitch: 3,
  dividerSlotDepth: 0.25,
  /** Tab width where the drafted flank meets the body top line. */
  dividerTabBaseWidth: 30.5,
  dividerTabHeight: 5,
  /** Flank lean from vertical; the tab narrows toward its top. */
  dividerTabDraftDegrees: 20,
  dividerFlankFilletRadius: 3,
  dividerCornerFilletRadius: 2.5,
  /** Text bbox distance from the plate edge it starts at (left/right tab). */
  dividerTextEdgeInset: 2.25,
  /** Text bbox top sits this far below the tab top. */
  dividerTextTopInset: 0.8,
  /** Minimum gap between the text and the flank at the tab top. */
  dividerTextFlankMargin: 1,
  dividerTextHeight: 5,
  dividerTextMaxLength: 20,
  coverTextMaxLength: 30,
  coverTitleTextHeight: { min: 4, max: 20, default: 6, step: 0.5 },
  coverSubtitleTextHeight: { min: 3, max: 12, default: 5, step: 0.5 },
  coverSvgWidth: { min: 10, max: 58, default: 40, step: 1 },
  coverVerticalPosition: { min: 0, max: 100, default: 30 },
  coverSafeAreaMargin: 2,
  hiddenLipWidth: 5,
  hiddenBottomHeight: 5,
  /** Cover top hidden behind the thinned lid flange: the flange notch top,
   * H−3 above the floor top (the cover reaches H). */
  hiddenTopHeight: 5,
  defaults: {
    cardWidth: 70,
    cardHeight: 120,
    storageDepth: 72,
  },
  ranges: {
    cardWidth: { min: 40, max: 100 },
    cardHeight: { min: 60, max: 150 },
    storageDepth: { min: 20, max: 150 },
  },
  defaultTabPosition: 'left' as CardBoxTabPosition,
  defaultStyle: 'raised' as CardBoxStyle,
  defaultCoverTitle: 'CARDS',
  defaultParameters: {
    part: 'assembly',
    cardWidth: 70,
    cardHeight: 120,
    storageDepth: 72,
    dividerTabPosition: 'left',
    dividerText: '',
    dividerStyle: 'raised',
    coverTitle: 'CARDS',
    coverTitleTextHeight: 6,
    coverSubtitle: '',
    coverSubtitleTextHeight: 5,
    coverSvgWidth: 40,
    coverVerticalPosition: 30,
    coverStyle: 'raised',
    usesCoverSvg: false,
    coverSvgFingerprint: '',
  } as CardBoxParameters,
} as const

/** Interior width: the card width plus the fixed 0.5 mm sheet allowance. */
export function cardBoxInteriorWidth(cardWidth: number): number {
  return cardWidth + CARD_BOX_CONFIGURATION.interiorWidthAllowance
}

/**
 * Divider plate width: it spans the interior plus both side-wall slot depths,
 * less the slot-to-plate thickness difference, so it enters both slots.
 */
export function cardBoxDividerWidth(cardWidth: number): number {
  return (
    cardBoxInteriorWidth(cardWidth) +
    2 * CARD_BOX_CONFIGURATION.dividerSlotDepth -
    (CARD_BOX_CONFIGURATION.dividerSlotWidth -
      CARD_BOX_CONFIGURATION.dividerPlateThickness)
  )
}

/** Tab center X on a divider plate centered on the origin. */
export function cardBoxDividerTabCenterX(
  position: CardBoxTabPosition,
  plateWidth: number,
): number {
  const offset = plateWidth / 2 - CARD_BOX_CONFIGURATION.dividerTabBaseWidth / 2
  if (position === 'left') return -offset
  if (position === 'right') return offset
  return 0
}

/** Outer width of the box body: interior width plus two wall thicknesses. */
export function cardBoxOuterWidth(cardWidth: number): number {
  return (
    cardBoxInteriorWidth(cardWidth) + 2 * CARD_BOX_CONFIGURATION.wallThickness
  )
}

/** Outer depth of the box body: D + 2t minus the front channel allowance. */
export function cardBoxOuterDepth(storageDepth: number): number {
  return storageDepth + 2 * CARD_BOX_CONFIGURATION.wallThickness - 1.8
}

/**
 * Cleaned user-SVG outline data for the cover. Coordinates are SVG user
 * units (viewBox applied, transforms resolved, Y still pointing down);
 * the kernel scales them to `coverSvgWidth` and flips Y when extruding.
 */
export type CardBoxSvgPoint = readonly [number, number]

export type CardBoxSvgOutlineGroup = {
  outer: readonly CardBoxSvgPoint[]
  holes: readonly (readonly CardBoxSvgPoint[])[]
}

export type CardBoxSvgOutlineData = {
  fingerprint: string
  width: number
  height: number
  groups: readonly CardBoxSvgOutlineGroup[]
}

/**
 * Stable 8-character token for filename disambiguation (FNV-1a, hex).
 * Empty/blank art yields the literal `blank` so names stay readable.
 */
export function cardBoxToken(value: string): string {
  const normalized = value.normalize('NFC')
  if (normalized.trim() === '') return 'blank'
  let hash = 0x811c9dc5
  for (let index = 0; index < normalized.length; index += 1) {
    hash ^= normalized.charCodeAt(index)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return hash.toString(16).padStart(8, '0')
}
