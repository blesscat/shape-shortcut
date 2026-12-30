import { describe, expect, it } from 'vitest'
import {
  OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION,
  OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS,
} from '../../src/cad-contract/units'
import {
  cadPathForModel,
  getModelDefinition,
  groupModelDefinitions,
  modelIdForCadPath,
  opengridOpenConnectHolderDefinition,
} from '../../src/features/cad/model-catalog'
import { systemContextForModel } from '../../src/features/cad/system-entry-context'
import { getOpenGridAttribution } from '../../src/features/cad/attribution/opengrid'
import { translate } from '../../src/i18n'

function wallIds() {
  return (
    groupModelDefinitions()
      .find((group) => group.key === 'opengrid')
      ?.subgroups?.find(({ key }) => key === 'wall')
      ?.definitions.map(({ id }) => id) ?? []
  )
}

describe('OpenGrid OpenConnect holder catalog identity', () => {
  it('uses one matching identity for its module, model, build and route', () => {
    const definition = getModelDefinition('opengrid-openconnect-holder')

    expect(definition).toBe(opengridOpenConnectHolderDefinition)
    expect(definition).toMatchObject({
      id: 'opengrid-openconnect-holder',
      buildKey: 'opengrid-openconnect-holder',
      family: 'opengrid',
      partCategory: 'container',
      supportedSystemContexts: ['wall'],
      defaultParameters: OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS,
      previewImage: {
        src: '/model-previews/opengrid-openconnect-holder-wall.webp',
        darkSrc: '/model-previews/opengrid-openconnect-holder-wall-dark.webp',
      },
    })
    expect(cadPathForModel('opengrid-openconnect-holder', 'wall')).toBe(
      '/cad/opengrid-openconnect-holder?system=wall',
    )
    expect(modelIdForCadPath('/cad/opengrid-openconnect-holder/')).toBe(
      'opengrid-openconnect-holder',
    )
  })

  it('offers STEP and STL but no 3MF export', () => {
    expect(
      getModelDefinition('opengrid-openconnect-holder')?.threeMfFileName?.(
        OPENGRID_OPENCONNECT_HOLDER_DEFAULT_PARAMETERS,
      ),
    ).toBeNull()
  })

  it('publishes the holder numeric controls with their contract ranges', () => {
    const definition = getModelDefinition('opengrid-openconnect-holder')!
    const field = (key: string) =>
      definition.parameterSchema.find((entry) => entry.key === key)

    expect(definition.parameterSchema.map(({ key }) => key)).toEqual([
      'columnCount',
      'rowCount',
      'compartmentWidth',
      'compartmentDepth',
      'compartmentDiameter',
      'compartmentHeight',
      'wallThickness',
      'bottomThickness',
      'frontCornerRadius',
      'tiltAngle',
      'frontOpeningWidth',
      'frontOpeningBottomMargin',
      'bottomWidth',
      'bottomDepth',
      'bottomDiameter',
    ])
    const configuration = OPENGRID_OPENCONNECT_HOLDER_CONFIGURATION
    expect(field('columnCount')).toMatchObject({
      min: configuration.minCount,
      max: configuration.maxCount,
      // Counts are whole numbers.
      step: 1,
    })
    expect(field('bottomThickness')).toMatchObject({
      min: configuration.minBottomThickness,
      unit: 'mm',
    })
    expect(field('wallThickness')).toMatchObject({
      min: configuration.minWallThickness,
    })
    expect(field('frontOpeningWidth')).toMatchObject({
      unit: 'mm',
      min: configuration.minFrontOpeningWidth,
      max: configuration.maxFrontOpeningWidth,
    })
    expect(field('frontOpeningBottomMargin')).toMatchObject({
      unit: 'mm',
      min: configuration.minFrontOpeningBottomMargin,
      max: configuration.maxFrontOpeningBottomMargin,
    })
    for (const key of ['bottomWidth', 'bottomDepth', 'bottomDiameter']) {
      expect(field(key)).toMatchObject({
        unit: 'mm',
        min: configuration.minBottomExtent,
        max: configuration.maxBottomExtent,
      })
    }
    expect(field('tiltAngle')).toMatchObject({
      unit: 'degree',
      min: configuration.minTiltAngle,
      max: configuration.maxTiltAngle,
      step: configuration.tiltAngleStep,
    })
  })

  it('appears once in Wall, after the organizer, and never in Desk', () => {
    const ids = wallIds()
    const deskIds =
      groupModelDefinitions()
        .find((group) => group.key === 'opengrid')
        ?.subgroups?.find(({ key }) => key === 'desk')
        ?.definitions.map(({ id }) => id) ?? []

    expect(
      ids.filter((id) => id === 'opengrid-openconnect-holder'),
    ).toHaveLength(1)
    expect(ids.indexOf('opengrid-openconnect-holder')).toBe(
      ids.indexOf('opengrid-openconnect-organizer') + 1,
    )
    expect(deskIds).not.toContain('opengrid-openconnect-holder')
    expect(systemContextForModel('opengrid-openconnect-holder', 'desk')).toBe(
      undefined,
    )
    expect(systemContextForModel('opengrid-openconnect-holder', 'wall')).toBe(
      'wall',
    )
  })

  it('names the holder in both locales without claiming support-free printing', () => {
    const definition = getModelDefinition('opengrid-openconnect-holder')!
    expect(translate('en', definition.displayName)).toBe(
      'OpenGrid OpenConnect General Holder',
    )
    for (const locale of ['zh-Hant', 'en'] as const) {
      expect(translate(locale, definition.displayName)).toMatch(/^OpenGrid /)
      for (const key of [
        definition.selectionDescription,
        definition.previewImage!.alt,
        'panel.openConnectHolder.printOrientation',
        'panel.openConnectHolder.widthMode.tileMultipleDescription',
      ] as const) {
        expect(translate(locale, key)).not.toContain('⟦')
      }
    }
    expect(
      translate('en', 'panel.openConnectHolder.printOrientation'),
    ).not.toMatch(/support[- ]free|no supports/i)
  })

  it('credits OpenGrid and the OpenConnect interface for the holder', () => {
    expect(getOpenGridAttribution('opengrid-openconnect-holder')).toMatchObject(
      { modificationKey: 'cad.attribution.openConnectHolder.modified' },
    )
  })
})
