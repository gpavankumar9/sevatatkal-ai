import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test('home and form library are accessible', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle('SevaTatkal AI | Scan. Speak. Prepare.')
  await expect(page.getByRole('banner').getByRole('link', { name: 'SevaTatkal AI' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Simplifying paperwork. Empowering every citizen.' })).toBeVisible()
  await expect(page.getByText('Social Good · Scan. Speak. Prepare.')).toBeVisible()
  await expect(page.getByText(/Try the Telangana Income Certificate demo in English or Telugu/)).toBeVisible()
  await page.getByRole('link', { name: 'Find an application' }).first().click()
  await expect(page.getByRole('heading', { name: 'Find an application' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Telangana Income Certificate' })).toBeVisible()
  const accessibility = await new AxeBuilder({ page }).analyze()
  expect(accessibility.violations).toEqual([])
})

test('responsive public layout has no horizontal overflow', async ({ page }) => {
  for (const width of [360, 390, 768, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)
    expect(overflow, `horizontal overflow at ${width}px`).toBe(false)
  }
})

test('sample experience is navigable', async ({ page }) => {
  await page.goto('/apply/demo')
  await page.getByRole('button', { name: 'Type answers' }).click()
  await expect(page.locator('#conversation-title')).toHaveText('Fictional application')
  await expect(page.locator('.conversation-heading')).toContainText('Document output language: English')
  await page.getByLabel('Your answer').fill('Margaret Wilson')
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByLabel('Your answer').fill('1992-02-14')
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('group', { name: 'Your answer' }).getByRole('radio', { name: 'Woman' }).check()
  await page.getByRole('button', { name: 'Continue' }).click()
  for (const value of ['17', 'Demo District', '000000', 'Boston']) {
    await page.getByLabel('Your answer').fill(value)
    await page.getByRole('button', { name: 'Continue' }).click()
  }
  await page.getByLabel('Your answer').fill('0')
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByRole('heading', { name: 'Review your answers' })).toBeVisible()
  await expect(page.getByLabel('Full name')).toHaveValue('Margaret Wilson')
  await expect(page.getByLabel('City or town')).toHaveValue('Boston')
  await expect(page.getByRole('button', { name: 'Confirm answer' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Next question' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Confirm fictional sample' }).click()
  await expect(page.getByRole('heading', { name: 'Sample reviewed' })).toBeVisible()
  await expect(page.getByText('This confirmation is not a legal signature or government submission.')).toBeVisible()
})

test('capture desktop and mobile product screenshots', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/')
  await page.screenshot({ path: testInfo.outputPath('sevatatkal-desktop.png'), fullPage: true })
  await page.goto('/apply/demo')
  await page.getByRole('button', { name: 'Scan or upload a sample document' }).click()
  await expect(page.getByRole('heading', { name: 'Scan or upload a sample document' })).toBeVisible()
  await page.getByRole('button', { name: 'Use this sample', exact: true }).click()
  await page.getByRole('button', { name: 'Extract and review fields' }).click()
  await expect(page.getByRole('heading', { name: 'Review extracted information' })).toBeVisible({ timeout: 240_000 })
  await page.screenshot({ path: testInfo.outputPath('sevatatkal-document-integration-desktop.png'), fullPage: true })

  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto('/forms')
  await page.screenshot({ path: testInfo.outputPath('sevatatkal-mobile.png'), fullPage: true })
  await page.goto('/apply/demo')
  await page.getByRole('button', { name: 'Scan or upload a sample document' }).click()
  await page.getByRole('button', { name: 'Use this sample', exact: true }).click()
  await expect(page.getByRole('img', { name: 'Selected fictional document image preview' })).toBeVisible({ timeout: 30_000 })
  const documentOverflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)
  expect(documentOverflow).toBe(false)
  await page.screenshot({ path: testInfo.outputPath('sevatatkal-document-integration-mobile.png'), fullPage: true })
})
