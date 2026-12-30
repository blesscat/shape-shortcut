import { expect, test, type Page } from '@playwright/test'
import { COMPONENT_PARAMETER_STORAGE_KEY } from '../../src/features/cad/parameters'
import { skipHeadlessFirefoxWithoutWebGL, waitForCadReady } from './helpers'

const HOLDER_PATH = '/zh-Hant/cad/opengrid-openconnect-holder?system=wall'

async function waitForNewRevision(page: Page, previous: string | null) {
  await expect(page.getByTestId('cad-viewport')).not.toHaveAttribute(
    'data-model-revision',
    previous ?? '',
    { timeout: 90_000 },
  )
  await waitForCadReady(page, 90_000)
}

async function downloadStepName(page: Page) {
  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: '下載 STEP' }).click()
  return (await downloadPromise).suggestedFilename()
}

test('the general holder is Wall-only, after the organizer, and starts from the default snapshot', async ({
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
  const wallCard = page.locator(
    '[data-entry-key="opengrid-openconnect-holder-wall"]',
  )
  await expect(wallCard).toHaveCount(1)
  await expect(
    wallCard.getByRole('link', {
      name: /OpenConnect 通用收納架（General Holder）/,
    }),
  ).toHaveAttribute(
    'href',
    `/zh-Hant/cad/opengrid-openconnect-holder?system=wall`,
  )
  await expect(
    page.locator('[data-entry-key="opengrid-openconnect-holder-desk"]'),
  ).toHaveCount(0)
  const wallEntryKeys = await page
    .locator('[data-entry-key$="-wall"]')
    .evaluateAll((cards) =>
      cards.map((card) => card.getAttribute('data-entry-key')),
    )
  expect(wallEntryKeys.indexOf('opengrid-openconnect-holder-wall')).toBe(
    wallEntryKeys.indexOf('opengrid-openconnect-organizer-wall') + 1,
  )

  await page.goto(HOLDER_PATH)
  await waitForCadReady(page, 90_000)

  await expect(
    page.getByRole('heading', {
      name: '目前編輯：OpenGrid OpenConnect 通用收納架',
    }),
  ).toBeVisible()
  await expect(page.getByTestId('cad-system-context')).toHaveText(
    '目前系統：Wall System',
  )
  await expect(
    page.getByTestId('opengrid-openconnect-holder-help'),
  ).toContainText('母座開口面與牆面平行')

  const counts = page.getByTestId('opengrid-openconnect-holder-counts')
  await expect(counts.getByRole('slider').nth(0)).toHaveValue('1')
  await expect(counts.getByRole('slider').nth(1)).toHaveValue('1')
  await expect(page.getByRole('combobox', { name: '格子形狀' })).toHaveValue(
    'rectangle',
  )
  await expect(page.getByRole('textbox', { name: '格寬（X）' })).toHaveValue(
    '40',
  )
  await expect(page.getByRole('textbox', { name: '格深（Y）' })).toHaveValue(
    '25',
  )
  await expect(page.getByRole('textbox', { name: '格子直徑' })).toHaveCount(0)
  await expect(page.getByRole('textbox', { name: '格子高度' })).toHaveValue(
    '40',
  )
  await expect(page.getByRole('textbox', { name: '壁厚' })).toHaveValue('1.2')
  await expect(page.getByRole('textbox', { name: '底部厚度' })).toHaveValue(
    '1.2',
  )
  await expect(page.getByRole('textbox', { name: '前方圓角半徑' })).toHaveValue(
    '2.5',
  )
  await expect(page.getByRole('radio', { name: '最小' })).toBeChecked()
  const tilt = page.getByRole('slider', { name: /開口前傾角/ })
  await expect(tilt).toHaveValue('0')
  await expect(tilt).toHaveAttribute('step', '1')
  await expect(
    page.getByTestId('opengrid-openconnect-holder-print-orientation'),
  ).toContainText('Z=0')

  const settings = page.getByTestId('openconnect-settings')
  await expect(settings).not.toHaveAttribute('open', '')
  await settings.locator('summary').click()
  await expect(
    page.getByTestId('opengrid-openconnect-holder-interface-summary'),
  ).toContainText('1 欄 × 1 列 OpenConnect 母座')

  await expect(page.getByRole('button', { name: '下載 STEP' })).toBeEnabled()
  await expect(page.getByRole('button', { name: '下載 STL' })).toBeEnabled()
  await expect(page.getByRole('button', { name: /3MF/ })).toHaveCount(0)
  await expect(page.getByTestId('cad-attribution')).toContainText(
    'OpenConnect project',
  )
  expect(await downloadStepName(page)).toBe(
    'opengrid-openconnect-holder-x1-y1-rectangle-w40-d25-h40-b1.2-t1.2-fr2.5-minimum-a0-ohcenter-ovtop.step',
  )
})

test('the shape choice swaps the size fields and renames the export', async ({
  page,
  browserName,
}) => {
  test.setTimeout(240_000)
  skipHeadlessFirefoxWithoutWebGL(browserName)
  await page.goto(HOLDER_PATH)
  await waitForCadReady(page, 90_000)

  const shape = page.getByRole('combobox', { name: '格子形狀' })
  expect(
    await shape
      .locator('option')
      .evaluateAll((options) =>
        options.map((option) => option.getAttribute('value')),
      ),
  ).toEqual(['rectangle', 'circle', 'ellipse'])

  const width = page.getByRole('textbox', { name: '格寬（X）' })
  const depth = page.getByRole('textbox', { name: '格深（Y）' })
  const diameter = page.getByRole('textbox', { name: '格子直徑' })

  let revision = await page
    .getByTestId('cad-viewport')
    .getAttribute('data-model-revision')
  await shape.selectOption('circle')
  await expect(width).toHaveCount(0)
  await expect(depth).toHaveCount(0)
  await expect(diameter).toHaveValue('30')
  await waitForNewRevision(page, revision)
  expect(await downloadStepName(page)).toContain('-circle-d30-h40-')

  revision = await page
    .getByTestId('cad-viewport')
    .getAttribute('data-model-revision')
  await shape.selectOption('ellipse')
  await expect(diameter).toHaveCount(0)
  await expect(width).toHaveValue('40')
  await expect(depth).toHaveValue('25')
  await waitForNewRevision(page, revision)
  expect(await downloadStepName(page)).toContain('-ellipse-w40-d25-h40-')
})

test('the holder edits, persists, resets and exports one committed revision', async ({
  page,
  browserName,
}) => {
  test.setTimeout(240_000)
  skipHeadlessFirefoxWithoutWebGL(browserName)
  await page.goto(HOLDER_PATH)
  await waitForCadReady(page, 90_000)

  const revision = await page
    .getByTestId('cad-viewport')
    .getAttribute('data-model-revision')
  expect(revision).toBeTruthy()

  await page.getByRole('radio', { name: '整格倍數' }).check()
  await page.getByRole('textbox', { name: '底部厚度' }).fill('0')
  await page.getByRole('slider', { name: /開口前傾角/ }).fill('20')
  await waitForNewRevision(page, revision)
  await expect(page.getByRole('button', { name: '下載 STEP' })).toBeEnabled()
  await expect(page.getByRole('button', { name: '下載 STL' })).toBeEnabled()

  const persisted = await page.evaluate((storageKey) => {
    const raw = localStorage.getItem(storageKey)
    return raw ? JSON.parse(raw) : null
  }, COMPONENT_PARAMETER_STORAGE_KEY)
  expect(
    persisted?.values?.wall?.['opengrid-openconnect-holder'],
  ).toMatchObject({
    widthMode: 'tile-multiple',
    bottomThickness: 0,
    tiltAngle: 20,
  })
  expect(
    persisted?.values?.desk?.['opengrid-openconnect-holder'],
  ).toBeUndefined()
  expect(await downloadStepName(page)).toBe(
    'opengrid-openconnect-holder-x1-y1-rectangle-w40-d25-h40-b0-t1.2-fr2.5-tile-multiple-a20-ohcenter-ovtop.step',
  )

  await page.reload()
  await waitForCadReady(page, 90_000)
  await expect(page.getByRole('radio', { name: '整格倍數' })).toBeChecked()
  await expect(page.getByRole('textbox', { name: '底部厚度' })).toHaveValue('0')
  await expect(page.getByRole('slider', { name: /開口前傾角/ })).toHaveValue(
    '20',
  )
  await page.getByRole('button', { name: /復原開口前傾角/ }).click()
  await expect(page.getByRole('slider', { name: /開口前傾角/ })).toHaveValue(
    '0',
  )
  await waitForCadReady(page, 90_000)
})

test('an over-large front radius is reported on the radius field', async ({
  page,
  browserName,
}) => {
  test.setTimeout(180_000)
  skipHeadlessFirefoxWithoutWebGL(browserName)
  await page.goto(HOLDER_PATH)
  await waitForCadReady(page, 90_000)

  const radius = page.getByRole('textbox', { name: '前方圓角半徑' })
  await radius.fill('20')
  await expect(radius).toHaveAttribute('aria-invalid', 'true')
  await expect(
    page.getByRole('alert').filter({ hasText: '前方圓角半徑超出' }),
  ).toBeVisible()
})

test('the front opening toggle shows its controls, generates, persists and names the export', async ({
  page,
  browserName,
}) => {
  test.setTimeout(300_000)
  skipHeadlessFirefoxWithoutWebGL(browserName)
  await page.goto(HOLDER_PATH)
  await waitForCadReady(page, 90_000)

  const toggle = page.getByRole('checkbox', { name: '前方開口' })
  const width = page.getByRole('textbox', { name: '開口寬度' })
  const margin = page.getByRole('textbox', { name: '開口下方保留高度' })
  await expect(toggle).not.toBeChecked()
  await expect(width).toHaveCount(0)
  await expect(margin).toHaveCount(0)

  let revision = await page
    .getByTestId('cad-viewport')
    .getAttribute('data-model-revision')
  await toggle.check()
  await expect(width).toHaveValue('20')
  await expect(margin).toHaveValue('10')
  await waitForNewRevision(page, revision)
  expect(await downloadStepName(page)).toBe(
    'opengrid-openconnect-holder-x1-y1-rectangle-w40-d25-h40-b1.2-t1.2-fr2.5-minimum-a0-ohcenter-ovtop-fow20-fob10.step',
  )

  // 42.4 mm body with a 2.5 mm front radius accepts at most 37.3 mm.
  await width.fill('38')
  await expect(width).toHaveAttribute('aria-invalid', 'true')
  await expect(
    page.getByRole('alert').filter({ hasText: '前方開口太寬' }),
  ).toBeVisible()

  revision = await page
    .getByTestId('cad-viewport')
    .getAttribute('data-model-revision')
  await width.fill('24')
  await expect(width).not.toHaveAttribute('aria-invalid', 'true')
  await waitForNewRevision(page, revision)
  expect(await downloadStepName(page)).toContain('-ovtop-fow24-fob10.step')

  const persisted = await page.evaluate((storageKey) => {
    const raw = localStorage.getItem(storageKey)
    return raw ? JSON.parse(raw) : null
  }, COMPONENT_PARAMETER_STORAGE_KEY)
  expect(
    persisted?.values?.wall?.['opengrid-openconnect-holder'],
  ).toMatchObject({
    frontOpeningEnabled: true,
    frontOpeningWidth: 24,
    frontOpeningBottomMargin: 10,
  })

  await page.reload()
  await waitForCadReady(page, 90_000)
  await expect(toggle).toBeChecked()
  await expect(width).toHaveValue('24')

  revision = await page
    .getByTestId('cad-viewport')
    .getAttribute('data-model-revision')
  await toggle.uncheck()
  await expect(width).toHaveCount(0)
  await expect(margin).toHaveCount(0)
  await waitForNewRevision(page, revision)
  expect(await downloadStepName(page)).toBe(
    'opengrid-openconnect-holder-x1-y1-rectangle-w40-d25-h40-b1.2-t1.2-fr2.5-minimum-a0-ohcenter-ovtop.step',
  )
})

test('the bottom taper toggle seeds its sizes, switches mode, persists and names the export', async ({
  page,
  browserName,
}) => {
  test.setTimeout(300_000)
  skipHeadlessFirefoxWithoutWebGL(browserName)
  await page.goto(HOLDER_PATH)
  await waitForCadReady(page, 90_000)

  const toggle = page.getByRole('checkbox', { name: '底部收窄' })
  const bottomWidth = page.getByRole('textbox', { name: '底部寬度（X）' })
  const bottomDepth = page.getByRole('textbox', { name: '底部深度（Y）' })
  const cavityMode = page.getByRole('radio', { name: '只收窄格子' })
  const bodyMode = page.getByRole('radio', { name: '格子與外殼一起收窄' })
  await expect(toggle).not.toBeChecked()
  await expect(bottomWidth).toHaveCount(0)
  await expect(bodyMode).toHaveCount(0)

  // Turning the taper on seeds the bottom with 80 % of the 50 x 30 top.
  await page.getByRole('textbox', { name: '格寬（X）' }).fill('50')
  await page.getByRole('textbox', { name: '格深（Y）' }).fill('30')
  let revision = await page
    .getByTestId('cad-viewport')
    .getAttribute('data-model-revision')
  await toggle.check()
  await expect(bottomWidth).toHaveValue('40')
  await expect(bottomDepth).toHaveValue('24')
  await expect(cavityMode).toBeChecked()
  await waitForNewRevision(page, revision)
  expect(await downloadStepName(page)).toContain(
    '-ovtop-taper-cavity-w40-d24.step',
  )

  await bottomWidth.fill('51')
  await expect(bottomWidth).toHaveAttribute('aria-invalid', 'true')
  await expect(
    page.getByRole('alert').filter({ hasText: '底部尺寸不能大於' }),
  ).toBeVisible()

  revision = await page
    .getByTestId('cad-viewport')
    .getAttribute('data-model-revision')
  await bottomWidth.fill('44')
  await expect(bottomWidth).not.toHaveAttribute('aria-invalid', 'true')
  await waitForNewRevision(page, revision)
  expect(await downloadStepName(page)).toContain(
    '-ovtop-taper-cavity-w44-d24.step',
  )

  revision = await page
    .getByTestId('cad-viewport')
    .getAttribute('data-model-revision')
  await bodyMode.check()
  await waitForNewRevision(page, revision)
  expect(await downloadStepName(page)).toContain(
    '-ovtop-taper-body-w44-d24.step',
  )

  const persisted = await page.evaluate((storageKey) => {
    const raw = localStorage.getItem(storageKey)
    return raw ? JSON.parse(raw) : null
  }, COMPONENT_PARAMETER_STORAGE_KEY)
  expect(
    persisted?.values?.wall?.['opengrid-openconnect-holder'],
  ).toMatchObject({
    bottomTaperEnabled: true,
    bottomTaperMode: 'body',
    bottomWidth: 44,
    bottomDepth: 24,
  })

  await page.reload()
  await waitForCadReady(page, 90_000)
  await expect(toggle).toBeChecked()
  await expect(bodyMode).toBeChecked()
  await expect(bottomWidth).toHaveValue('44')

  revision = await page
    .getByTestId('cad-viewport')
    .getAttribute('data-model-revision')
  await toggle.uncheck()
  await expect(bottomWidth).toHaveCount(0)
  await expect(bodyMode).toHaveCount(0)
  await waitForNewRevision(page, revision)
  expect(await downloadStepName(page)).toMatch(/-ovtop\.step$/)
})
