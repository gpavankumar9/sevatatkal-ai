import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const fixtures = [
  { index: 0, name: 'English fictional sample', title: 'Meera Example', completion: 'Text recognition complete.' },
  { index: 1, name: 'Telugu fictional sample', title: 'Meera Example', completion: 'Text recognition complete.' },
  { index: 2, name: 'Hindi fictional sample', title: 'Meera Example', completion: 'Text recognition complete.' },
] as const

async function chooseValue(page: import('@playwright/test').Page, field: string, value: string): Promise<boolean> {
  const group = page.getByRole('group', { name: field, exact: true })
  const inputs = group.locator(`input[aria-label^="${field} Edit reviewed value"]`)
  for (const input of await inputs.all()) {
    if (await input.inputValue() !== value) continue
    const candidate = input.locator('xpath=../..')
    const radio = candidate.getByRole('radio', { name: 'Use this document value' })
    if (await radio.count()) await radio.check()
    return true
  }
  return false
}

for (const fixture of fixtures) {
  test(`real OCR review feeds the session for the ${fixture.name}`, async ({ page }) => {
    test.setTimeout(240_000)
    const applicantRequests: string[] = []
    page.on('request', (request) => {
      const body = request.postData() ?? ''
      if (request.method() !== 'GET' || /Meera Example|Demo District|14\/02\/1992/u.test(body)) {
        applicantRequests.push(`${request.method()} ${request.url()}`)
      }
    })

    await page.goto('/apply/demo')
    await page.getByRole('button', { name: 'Scan or upload a sample document' }).click()
    await page.getByRole('button', { name: 'Load fictional sample' }).nth(fixture.index).click()
    await expect(page.getByRole('img', { name: 'Selected fictional document image preview' })).toBeVisible({ timeout: 30_000 })
    await page.getByRole('button', { name: 'Extract and review fields' }).click()
    await expect(page.getByRole('heading', { name: 'Review extracted information' })).toBeVisible({ timeout: 240_000 })
    await expect(page.locator('.public-document-status').getByRole('status')).toContainText(fixture.completion)
    await expect(page.getByText('OCR models have not been loaded.')).toHaveCount(0)
    await expect(page.getByText('No recognition has been run.')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Continue without document' })).toHaveCount(1)

    expect(await chooseValue(page, 'Full name', fixture.title)).toBe(true)
    expect(await chooseValue(page, 'District', 'Demo District')).toBe(true)
    await expect(page.getByText('Selected', { exact: true }).locator('..')).toContainText('6')
    const accessibility = await new AxeBuilder({ page }).analyze()
    expect(accessibility.violations).toEqual([])
    await page.getByRole('button', { name: 'Accept reviewed information and continue' }).click()
    await expect(page.getByRole('heading', { name: 'Where do you live? A city or town is enough.' })).toBeVisible()
    await expect(page.locator('.conversation-progress')).toContainText('6 / 8')
    expect(applicantRequests).toEqual([])

    for (const value of ['Sample Town', '0']) {
      await page.getByLabel('Your answer').fill(value)
      await page.getByRole('button', { name: 'Continue' }).click()
    }
    await expect(page.getByRole('heading', { name: 'Review your answers' })).toBeVisible()
    await expect(page.getByLabel('Full name')).toHaveValue(fixture.title)
    await expect(page.getByLabel('Date of birth')).toHaveValue('1992-02-14')
    await expect(page.locator('#review-age')).toHaveAttribute('readonly')
    await expect(page.getByLabel('Gender')).toHaveValue('Woman')
    await expect(page.getByLabel('House number')).toHaveValue('17')
    await expect(page.getByLabel('District')).toHaveValue('Demo District')
    await expect(page.getByLabel('PIN code')).toHaveValue('000000')
    await page.getByRole('button', { name: 'Confirm fictional sample' }).click()
    await expect(page.getByRole('heading', { name: 'Sample reviewed' })).toBeVisible()
    await expect(page.getByText('Questions avoided')).toBeVisible()
    await expect(page.getByText('Questions avoided').locator('..')).toContainText('6')
    await expect(page.getByText('Document values accepted').locator('..')).toContainText('6')
  })
}

test('cancelling OCR and immediately retrying does not use a stale result', async ({ page }) => {
  test.setTimeout(240_000)
  await page.goto('/apply/demo')
  await page.getByRole('button', { name: 'Scan or upload a sample document' }).click()
  await page.getByRole('button', { name: 'Load fictional sample' }).first().click()
  await page.getByRole('button', { name: 'Extract and review fields' }).click()
  await expect(page.getByRole('button', { name: 'Cancel extraction' })).toBeEnabled()
  await page.getByRole('button', { name: 'Cancel extraction' }).click()
  await expect(page.getByRole('status')).toContainText('Extraction was cancelled')
  await page.getByRole('button', { name: 'Retry extraction' }).click()
  await expect(page.getByRole('heading', { name: 'Review extracted information' })).toBeVisible({ timeout: 240_000 })
  await expect(page.getByRole('heading', { name: 'Where do you live? A city or town is enough.' })).toHaveCount(0)
})

test('cancelling OCR before selecting another document invalidates the previous run', async ({ page }) => {
  test.setTimeout(240_000)
  await page.goto('/apply/demo')
  await page.getByRole('button', { name: 'Scan or upload a sample document' }).click()
  await page.getByRole('button', { name: 'Load fictional sample' }).first().click()
  await page.getByRole('button', { name: 'Extract and review fields' }).click()
  await expect(page.getByRole('button', { name: 'Cancel extraction' })).toBeEnabled()
  await page.getByRole('button', { name: 'Cancel extraction' }).click()
  await expect(page.getByRole('status')).toContainText('Extraction was cancelled')
  await page.getByRole('button', { name: 'Load fictional sample' }).nth(1).click()
  await expect(page.getByRole('img', { name: 'Selected fictional document image preview' })).toBeVisible()
  await page.getByRole('button', { name: 'Extract and review fields' }).click()
  await expect(page.getByRole('heading', { name: 'Review extracted information' })).toBeVisible({ timeout: 240_000 })
  await expect(page.locator('input[aria-label^="Full name Edit reviewed value"]').first())
    .toHaveAttribute('aria-label', /document-2/u)
})

test('reset during OCR clears the document flow and session draft', async ({ page }) => {
  await page.goto('/apply/demo')
  await page.getByRole('button', { name: 'Scan or upload a sample document' }).click()
  await page.getByRole('button', { name: 'Load fictional sample' }).first().click()
  await page.getByRole('button', { name: 'Extract and review fields' }).click()
  await expect(page.getByRole('button', { name: 'Cancel extraction' })).toBeEnabled()
  await page.getByRole('button', { name: 'Reset sample' }).click()
  await expect(page.getByRole('heading', { name: 'Choose how to begin' })).toBeVisible()
  await expect(page.getByRole('img', { name: 'Selected fictional document image preview' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Type answers' }).click()
  await expect(page.getByLabel('Your answer')).toHaveValue('')
  await expect(page.getByText('Meera Example')).toHaveCount(0)
})

test('public upload rejects unsupported files and accepts a generated fictional image', async ({ page }) => {
  await page.goto('/dev/document-intelligence')
  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download PNG/JPEG' }).first().click()
  const imagePath = await (await downloadPromise).path()
  if (!imagePath) throw new Error('The fictional image download did not produce a local file.')
  const image = await readFile(imagePath)

  await page.goto('/apply/demo')
  await page.getByRole('button', { name: 'Scan or upload a sample document' }).click()
  const upload = page.locator('input[type="file"]').nth(1)
  await upload.setInputFiles({
    name: 'unsupported.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.7 fictional test file'),
  })
  await expect(page.getByRole('status')).toContainText('Choose a JPEG or PNG image.')
  await expect(page.getByRole('img', { name: 'Selected fictional document image preview' })).toHaveCount(0)

  await upload.setInputFiles({
    name: 'fictional-english-card.png',
    mimeType: 'image/png',
    buffer: image,
  })
  await expect(page.getByRole('img', { name: 'Selected fictional document image preview' })).toBeVisible()
  await page.getByRole('button', { name: 'Extract and review fields' }).click()
  await expect(page.getByRole('heading', { name: 'Review extracted information' })).toBeVisible({ timeout: 240_000 })
  await expect(page.getByLabel(/Full name Edit reviewed value/)).toHaveValue('Meera Example')
})
