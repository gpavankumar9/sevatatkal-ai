import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test('home and form library are accessible', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle('SevaTatkal AI | Scan. Speak. Apply.')
  await expect(page.getByRole('banner').getByRole('link', { name: 'SevaTatkal AI' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Simplifying paperwork. Empowering every citizen.' })).toBeVisible()
  await expect(page.getByText('Social Good · Scan. Speak. Apply.')).toBeVisible()
  await expect(page.getByText(/QR scanning and OCR-based document intelligence are roadmap items, not current features/)).toBeVisible()
  await page.getByRole('link', { name: 'Find a form' }).first().click()
  await expect(page.getByRole('heading', { name: 'Find an application' })).toBeVisible()
  await expect(page.getByText('Telangana Income Certificate')).toBeVisible()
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
  await expect(page.locator('#conversation-title')).toHaveText('Fictional application')
  await expect(page.locator('.conversation-heading')).toContainText('Document output language: English')
  await page.getByLabel('Your answer').fill('Margaret Wilson')
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByRole('heading', { name: 'Where do you live? A city or town is enough.' })).toBeVisible()
  await page.getByLabel('Your answer').fill('Boston')
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByLabel('Your answer').fill('65')
  await page.getByRole('button', { name: 'Continue' }).click()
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

test('capture desktop and mobile product screenshots', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/')
  await page.screenshot({ path: 'public/screenshots/sevatatkal-desktop.png', fullPage: true })
  await page.goto('/apply/demo')
  await page.screenshot({ path: 'public/screenshots/sevatatkal-conversation-desktop.png', fullPage: true })

  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto('/forms')
  await page.screenshot({ path: 'public/screenshots/sevatatkal-mobile.png', fullPage: true })
  await page.goto('/apply/demo')
  await page.screenshot({ path: 'public/screenshots/sevatatkal-conversation-mobile.png', fullPage: true })
})
