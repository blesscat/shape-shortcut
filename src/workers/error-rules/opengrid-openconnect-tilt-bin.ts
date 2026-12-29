/**
 * Error rules owned by the `opengrid-openconnect-tilt-bin` component.
 *
 * The `order` key is the position of the rule in the first-match order that
 * `src/workers/error-mapping.ts` applies. It is unique within its list (the
 * code rules or the stage rules) across every rule module, so a new rule can
 * be inserted between two existing ones without renumbering them.
 */
import type {
  CadErrorCodeRule,
  CadErrorStageRule,
} from '../error-mapping-rules'

export const codeRules: readonly CadErrorCodeRule[] = [
  {
    order: 809,
    pattern: 'MODEL_PARAMETERS_MISMATCH:opengrid-openconnect-tilt-bin',
    code: 'INVALID_INPUT',
  },
  {
    order: 2606,
    pattern: 'OPENGRID_OPENCONNECT_TILT_BIN_QUALITY_FAILED',
    code: 'OPENGRID_QUALITY_INVALID',
  },
]

export const stageRules: readonly CadErrorStageRule[] = [
  {
    order: 1605,
    pattern: 'OPENGRID_OPENCONNECT_TILT_BIN_QUALITY_FAILED',
    stage: 'meshing',
  },
]
