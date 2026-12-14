/**
 * Recorded geometry of the shared card-storage shell.
 *
 * The shell is the card box body, the sliding lid and the divider plate that
 * `game-box` builds on. The values below are the geometry `game-box` built
 * before the shell moved out of the retired `card-box` component, recorded
 * from the game-box code path: the shell parts of a game-box design, built
 * by `game-box` itself with the divider slot centres of its own slot rack.
 * The shell test rebuilds the same parts and compares them against these
 * numbers, so a change of the shell geometry cannot pass unnoticed.
 *
 * Every case is a game-box design, so every case carries the game-box rack.
 * The `default` case is the default `game-box`: the shell box, lid and
 * divider at the game-box's default parameters (70 × 120 mm cards in the
 * 63 mm cavity the default module list derives).
 *
 * The `default` case is not the whole game box. Its box and lid together
 * are the 108989.878666 mm³ shell aggregate the game-box spec documents on
 * `origin/main`. The full game-box assembly, cover included, is the separate
 * and unchanged `cad-geometry-baseline` entry (114090.238551 mm³, 7 solids);
 * this fixture neither duplicates nor replaces it.
 *
 * `volume` is the solid volume in mm³, `bounds` is
 * `[minX, minY, minZ, maxX, maxY, maxZ]` in mm, and `solids` is the number of
 * solids in the built shape.
 */
export type ShellSignature = {
  volume: number
  bounds: readonly [number, number, number, number, number, number]
  solids: number
}

/** The three shell parts one recorded case covers. */
export type ShellGeometryEntry = {
  box: ShellSignature
  lid: ShellSignature
  divider: ShellSignature
}

/** The recorded shell geometry of every case, keyed by its case label. */
export const CARD_STORAGE_SHELL_GEOMETRY: Record<string, ShellGeometryEntry> = {
  default: {
    box: {
      volume: 94600.2354,
      bounds: [-38.25, -35.45, 0, 38.25, 33.6, 127.4],
      solids: 1,
    },
    lid: {
      volume: 14389.6433,
      bounds: [-38.25, -35.45, 112.2, 38.25, 33.55, 129],
      solids: 1,
    },
    divider: {
      volume: 7347.8975,
      bounds: [-35.425, 0, 0, 35.425, 125, 0.85],
      solids: 1,
    },
  },
  smallest: {
    box: {
      volume: 22568.0425,
      bounds: [-23.25, -14.45, 0, 23.25, 12.6, 67.4],
      solids: 1,
    },
    lid: {
      volume: 4509.1255,
      bounds: [-23.25, -14.45, 52.2, 23.25, 12.55, 69],
      solids: 1,
    },
    divider: {
      volume: 2204.5475,
      bounds: [-20.425, 0, 0, 20.425, 65, 0.85],
      solids: 1,
    },
  },
  largest: {
    box: {
      volume: 231186.8663,
      bounds: [-53.25, -78.95, 0, 53.25, 77.1, 157.4],
      solids: 1,
    },
    lid: {
      volume: 39558.4352,
      bounds: [-53.25, -78.95, 142.2, 53.25, 77.05, 159],
      solids: 1,
    },
    divider: {
      volume: 12979.5725,
      bounds: [-50.425, 0, 0, 50.425, 155, 0.85],
      solids: 1,
    },
  },
  mixed: {
    box: {
      volume: 114245.9345,
      bounds: [-38.25, -47.45, 0, 38.25, 45.6, 127.4],
      solids: 1,
    },
    lid: {
      volume: 18828.1895,
      bounds: [-38.25, -47.45, 112.2, 38.25, 45.55, 129],
      solids: 1,
    },
    divider: {
      volume: 7347.8975,
      bounds: [-35.425, 0, 0, 35.425, 125, 0.85],
      solids: 1,
    },
  },
}
