import { expect, test, type Page } from '@playwright/test'
import {
  OPENGRID_OPENCONNECT_TILT_BIN_DEFAULT_PARAMETERS,
  openGridOpenConnectTiltBinFileName,
  openGridOpenConnectTiltBinStlFileName,
  type OpenGridOpenConnectTiltBinParameters,
} from '../../src/cad-contract/units'
import { COMPONENT_PARAMETER_STORAGE_KEY } from '../../src/features/cad/parameters'
import { skipHeadlessFirefoxWithoutWebGL } from './helpers'

const MODEL_ID = 'opengrid-openconnect-tilt-bin'
const CAD_PATH = `/zh-Hant/cad/${MODEL_ID}?system=wall`

function tiltBin(
  overrides: Partial<OpenGridOpenConnectTiltBinParameters> = {},
): OpenGridOpenConnectTiltBinParameters {
  return { ...OPENGRID_OPENCONNECT_TILT_BIN_DEFAULT_PARAMETERS, ...overrides }
}

async function openTiltBin(page: Page): Promise<void> {
  await page.goto(CAD_PATH)
  await expect(page.getByTestId('cad-viewport')).toHaveAttribute(
    'data-model-revision',
    /.+/,
    { timeout: 120_000 },
  )
}

/** Waits until an edit has committed a new model revision. */
async function expectNewRevision(page: Page, previous: string | null) {
  const viewport = page.getByTestId('cad-viewport')
  await expect(viewport).not.toHaveAttribute(
    'data-model-revision',
    previous ?? '',
    { timeout: 120_000 },
  )
  await expect(viewport).toHaveAttribute('data-model-revision', /.+/, {
    timeout: 120_000,
  })
  return viewport.getAttribute('data-model-revision')
}

/** The tilt bin values persisted in the Wall scope, or null before any. */
async function storedWallValues(page: Page) {
  const stored = await page.evaluate(
    (storageKey) => localStorage.getItem(storageKey),
    COMPONENT_PARAMETER_STORAGE_KEY,
  )
  if (!stored) return null
  return JSON.parse(stored)?.values?.wall?.[MODEL_ID] ?? null
}

async function currentRevision(page: Page) {
  return page.getByTestId('cad-viewport').getAttribute('data-model-revision')
}

test('the tilt bin is a Wall-only component with its own panel and attribution', async ({
  page,
  browserName,
}) => {
  test.setTimeout(180_000)
  skipHeadlessFirefoxWithoutWebGL(browserName)

  await page.goto('/zh-Hant/models')
  await page
    .getByRole('group', { name: '選擇系統' })
    .getByRole('button', { name: 'Wall', exact: true })
    .click()
  const wallCard = page.locator(`[data-entry-key="${MODEL_ID}-wall"]`)
  await expect(wallCard).toHaveCount(1)
  await expect(
    wallCard.getByRole('link', {
      name: '調整模型 OpenConnect 傾斜抽屜盒（Tilt Bin）',
    }),
  ).toHaveAttribute('href', CAD_PATH)
  await expect(page.locator(`[data-entry-key="${MODEL_ID}-desk"]`)).toHaveCount(
    0,
  )

  await openTiltBin(page)
  await expect(
    page.getByRole('heading', {
      name: '目前編輯：OpenGrid OpenConnect 傾斜抽屜盒',
    }),
  ).toBeVisible()
  await expect(page.getByTestId('cad-system-context')).toHaveText(
    '目前系統：Wall System',
  )
  await expect(page.getByTestId('tilt-bin-help')).toContainText('鳩尾滑軌')
  await expect(page.getByTestId('tilt-bin-first-print')).toContainText(
    '請先印一個測試件',
  )
  await expect(page.getByTestId('cad-attribution')).toContainText(
    'OpenConnect project',
  )
  for (const [testId, value] of [
    ['tilt-bin-part', 'assembly'],
    ['tilt-bin-assemblyPose', 'closed'],
    ['tilt-bin-topSurface', 'opengrid-lite'],
    ['tilt-bin-openConnectDirection', 'down'],
  ] as const) {
    await expect(page.getByTestId(testId)).toHaveValue(value)
  }
})

test('the assembly previews every pose and blocks every download', async ({
  page,
  browserName,
}) => {
  test.setTimeout(240_000)
  skipHeadlessFirefoxWithoutWebGL(browserName)
  await openTiltBin(page)

  await expect(page.getByTestId('cad-download-hint')).toHaveText(
    '請選擇背板、外殼或盒子以下載',
  )
  await expect(page.getByRole('button', { name: '下載 STEP' })).toBeDisabled()
  await expect(page.getByRole('button', { name: '下載 STL' })).toBeDisabled()
  await expect(page.getByRole('button', { name: '下載 3MF' })).toHaveCount(0)

  const pose = page.getByTestId('tilt-bin-assemblyPose')
  await expect(pose).toBeEnabled()
  let revision = await currentRevision(page)
  for (const value of ['slid', 'tilted', 'closed'] as const) {
    await pose.selectOption(value)
    await expect(pose).toHaveValue(value)
    revision = await expectNewRevision(page, revision)
    await expect(page.getByRole('button', { name: '下載 STEP' })).toBeDisabled()
  }
})

test('each single part downloads STEP and STL under its own name', async ({
  page,
  browserName,
}) => {
  test.setTimeout(420_000)
  skipHeadlessFirefoxWithoutWebGL(browserName)
  await openTiltBin(page)

  const pose = page.getByTestId('tilt-bin-assemblyPose')
  for (const part of ['backplate', 'housing', 'bin'] as const) {
    await page.getByTestId('tilt-bin-part').selectOption(part)
    await expect(page.getByTestId('cad-download-hint')).toBeHidden()
    await expect(pose).toBeDisabled()
    await expect(page.getByText('姿態只影響組合預覽。')).toBeVisible()
    const step = page.getByRole('button', { name: '下載 STEP' })
    await expect(step).toBeEnabled({ timeout: 180_000 })
    await expect(page.getByRole('button', { name: '下載 STL' })).toBeEnabled()
    await expect(page.getByRole('button', { name: '下載 3MF' })).toHaveCount(0)

    const stepDownload = page.waitForEvent('download')
    await step.click()
    expect((await stepDownload).suggestedFilename()).toBe(
      openGridOpenConnectTiltBinFileName(tiltBin({ part })),
    )
    const stlDownload = page.waitForEvent('download')
    await page.getByRole('button', { name: '下載 STL' }).click()
    expect((await stlDownload).suggestedFilename()).toBe(
      openGridOpenConnectTiltBinStlFileName(tiltBin({ part })),
    )
  }
})

test('every lock direction and top surface rebuilds, and the backplate name follows the direction', async ({
  page,
  browserName,
}) => {
  test.setTimeout(420_000)
  skipHeadlessFirefoxWithoutWebGL(browserName)
  await openTiltBin(page)

  const direction = page.getByTestId('tilt-bin-openConnectDirection')
  const arrow = page.getByTestId('tilt-bin-direction-preview')
  const rotations = new Set<string | null>()
  let revision = await currentRevision(page)
  for (const value of ['left', 'up', 'right', 'down'] as const) {
    await direction.selectOption(value)
    revision = await expectNewRevision(page, revision)
    rotations.add(await arrow.getAttribute('data-rotation'))
  }
  expect(rotations.size).toBe(4)

  const topSurface = page.getByTestId('tilt-bin-topSurface')
  await expect(page.getByTestId('tilt-bin-lite-top')).toBeVisible()
  await topSurface.selectOption('flat')
  revision = await expectNewRevision(page, revision)
  await expect(page.getByTestId('tilt-bin-lite-top')).toHaveCount(0)
  await topSurface.selectOption('opengrid-lite')
  revision = await expectNewRevision(page, revision)
  await expect(page.getByTestId('tilt-bin-lite-top')).toBeVisible()

  await page.getByTestId('tilt-bin-part').selectOption('backplate')
  await direction.selectOption('left')
  const step = page.getByRole('button', { name: '下載 STEP' })
  await expect(step).toBeEnabled({ timeout: 180_000 })
  const download = page.waitForEvent('download')
  await step.click()
  expect((await download).suggestedFilename()).toBe(
    openGridOpenConnectTiltBinFileName(
      tiltBin({ part: 'backplate', openConnectDirection: 'left' }),
    ),
  )
})

test('the keep-out readout follows the depth and the values persist per Wall scope', async ({
  page,
  browserName,
}) => {
  test.setTimeout(240_000)
  skipHeadlessFirefoxWithoutWebGL(browserName)
  await openTiltBin(page)

  const keepOut = page.getByTestId('tilt-bin-keep-out-value')
  await expect(keepOut).toHaveText(
    '向外殼下方落下 25.5 mm，向外殼前方伸出 59.5 mm',
  )
  const depth = page.getByRole('textbox', { name: /盒子深度/ })
  await depth.fill('100')
  await expect(keepOut).toHaveText(
    '向外殼下方落下 51.2 mm，向外殼前方伸出 90.1 mm',
  )
  await page.getByTestId('tilt-bin-topSurface').selectOption('flat')
  await depth.fill('60')
  await expect(keepOut).toContainText('向外殼前方伸出 60.5 mm')

  await depth.fill('62')
  await expect(page.getByTestId('tilt-bin-keep-out')).not.toContainText(
    '向外殼下方落下',
  )
  await depth.fill('80')
  await expect(keepOut).toBeVisible()

  await expect
    .poll(() => storedWallValues(page))
    .toMatchObject({ depth: 80, topSurface: 'flat' })

  await page.reload()
  await expect(page.getByRole('textbox', { name: /盒子深度/ })).toHaveValue(
    '80',
  )
  await expect(page.getByTestId('tilt-bin-topSurface')).toHaveValue('flat')
})

for (const locale of [
  { code: 'en', title: 'Tilt Bin: printing and installing' },
  { code: 'zh-Hant', title: '傾斜抽屜盒：列印與安裝' },
] as const) {
  test(`${locale.code} docs explain printing, keep-out and the first print`, async ({
    page,
  }) => {
    await page.goto(`/${locale.code}/docs/`)
    const wall = page.getByTestId('docs-wall-system')
    await expect(
      wall.locator(`a[href="/${locale.code}/cad/${MODEL_ID}?system=wall"]`),
    ).toHaveCount(1)

    const guide = wall.getByTestId('docs-tilt-bin-guide')
    await expect(
      guide.getByRole('heading', { name: locale.title, exact: true }),
    ).toBeVisible()
    await expect(
      guide.getByTestId('docs-tilt-bin-orientation').locator('li'),
    ).toHaveCount(6)
    const rows = guide.getByTestId('docs-tilt-bin-keep-out').locator('tbody tr')
    await expect(rows).toHaveCount(4)
    await expect(rows.nth(1)).toContainText('25.5')
    await expect(rows.nth(1)).toContainText('60.5')
    await expect(rows.nth(1)).toContainText('59.5')
    await expect(
      guide.getByTestId('docs-tilt-bin-checklist').locator('li'),
    ).toHaveCount(6)
    await expect(guide).toContainText('18 mm')
  })
}
