import type { OpenGridBuildContext } from '../opengrid/builder'
import type { OpenConnectWallBodyBuildContext } from '../shared/openconnect-wall-body'

export type TiltBinBuildContext = OpenConnectWallBodyBuildContext &
  Omit<OpenGridBuildContext, 'reportProgress'> & {
    reportProgress?: (progress: {
      stage: 'building'
      completed?: number
      total?: number
      unit?: 'steps'
    }) => void
  }
