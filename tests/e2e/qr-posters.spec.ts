import { createRequire } from 'node:module'
import { readFile } from 'node:fs/promises'
import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const require = createRequire(import.meta.url)
const jsQrBundle = require.resolve('jsqr')

interface DecoderWindow extends Window {
  jsQR?: (data: Uint8ClampedArray, width: number, height: number) => { data: string } | null
}

test('direct QR entry links apply only supported language preferences', async ({ page }, testInfo) => {
  const entries = [
    { language: 'en-US', path: '/start/demo?lang=en-US', title: 'Fictional SevaTatkal AI demo', action: 'Continue to document, voice or text options' },
    { language: 'te-IN', path: '/start/demo?lang=te-IN', title: 'కల్పిత SevaTatkal AI నమూనా', action: 'పత్రం, వాయిస్ లేదా టెక్స్ట్ ఎంపికలకు కొనసాగండి' },
    { language: 'hi-IN', path: '/start/demo?lang=hi-IN', title: 'काल्पनिक SevaTatkal AI डेमो', action: 'दस्तावेज़, आवाज़ या टेक्स्ट विकल्पों पर जाएँ' },
  ]
  for (const entry of entries) {
    await page.goto(entry.path)
    await expect(page.locator('html')).toHaveAttribute('lang', entry.language)
    await expect(page.getByRole('heading', { name: entry.title })).toBeVisible()
    await expect(page.getByRole('link', { name: entry.action })).toBeVisible()
    await page.getByRole('link', { name: entry.action }).click()
    await expect(page.locator('html')).toHaveAttribute('lang', entry.language)
    await expect(page.getByRole('heading', { name: /Choose how to begin|ఎలా ప్రారంభించాలో ఎంచుకోండి|शुरू करने का तरीका चुनें/ })).toBeVisible()
  }
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/start/demo?lang=en-US')
  await page.screenshot({ path: testInfo.outputPath('sevatatkal-qr-entry-desktop.png'), fullPage: true })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/start/demo?lang=te-IN')
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false)
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await page.screenshot({ path: testInfo.outputPath('sevatatkal-qr-entry-mobile.png'), fullPage: true })
})

test('invalid service, language and redirect parameters never open external destinations', async ({ page }) => {
  await page.goto('/')
  const appOrigin = new URL(page.url()).origin
  const outsideOrigins: string[] = []
  page.on('request', (request) => {
    if (new URL(request.url()).origin !== appOrigin) outsideOrigins.push(new URL(request.url()).origin)
  })
  await page.goto('/start/not-a-service?redirect=https%3A%2F%2Fexample.org')
  await expect(page.getByText(/service ID is not in the service registry/i)).toBeVisible()
  expect(new URL(page.url()).pathname).toBe('/start/not-a-service')

  await page.goto('/start/demo?lang=fr-FR')
  await expect(page.getByText(/language is not supported for the selected service/i)).toBeVisible()

  await page.goto('/start/demo?redirect=https%3A%2F%2Fexample.org')
  await expect(page.getByText(/link contains unsupported parameters/i)).toBeVisible()
  await expect(page.locator('a[href^="https://example.org"]')).toHaveCount(0)

  await page.goto('/start/in-telangana-income-certificate?lang=te-IN')
  await expect(page.getByText('ఈ సేవ సమాచారం కోసం మాత్రమే. ఈ నమూనాలో మార్గదర్శక దరఖాస్తు తయారీ అందుబాటులో లేదు.')).toBeVisible()
  await expect(page.getByRole('link', { name: 'సేవ సమాచారాన్ని చూడండి' })).toHaveAttribute('href', '/forms/in-telangana-income-certificate')
  await expect(page.getByRole('link', { name: 'పత్రం, వాయిస్ లేదా టెక్స్ట్ ఎంపికలకు కొనసాగండి' })).toHaveCount(0)
  expect(outsideOrigins).toEqual([])
})

test('poster generates a decodable QR, copies and downloads it, and prints only the poster', async ({ page, context }, testInfo) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.setViewportSize({ width: 1280, height: 1100 })
  await page.goto('/service-posters')
  await expect(page.getByRole('heading', { name: 'Create a service poster' })).toBeVisible()
  const services = page.locator('.poster-controls select').first()
  await expect(services).toHaveValue('telangana-income-certificate-demo')
  await expect(services.locator('option:enabled')).toHaveCount(1)
  await expect(services.locator('option:disabled')).toHaveCount(2)
  await expect(services.locator('option').filter({ hasText: 'Telangana' })).toHaveCount(1)
  const qrImage = page.locator('.poster-qr-frame img')
  await expect(qrImage).toBeVisible()
  // Module scaling can round a requested 512px QR down by one pixel.
  await qrImage.evaluate((img: HTMLImageElement) => img.decode())
  const size = await qrImage.evaluate((img: HTMLImageElement) => img.naturalWidth)
  expect([511, 512]).toContain(size)
  await expect(qrImage).toHaveJSProperty('naturalHeight', size)
  const destination = await page.locator('.poster-destination a').textContent()
  expect(destination).toBe(new URL('/telangana-income-certificate-demo?lang=en-US', page.url()).toString())
  await expect(page.getByText(/points to localhost and will not work from another device/i)).toBeVisible()

  await page.addScriptTag({ path: jsQrBundle })
  const decoded = await page.evaluate(async () => {
    const image = document.querySelector('.poster-qr-frame img')
    if (!(image instanceof HTMLImageElement)) throw new Error('QR preview image is missing.')
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = image.naturalWidth
    canvas.height = image.naturalHeight
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Canvas decoding is unavailable.')
    context.drawImage(image, 0, 0)
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height)
    const decode = (window as DecoderWindow).jsQR
    if (!decode) throw new Error('The QR decoder did not load.')
    return decode(pixels.data, canvas.width, canvas.height)?.data ?? null
  })
  expect(decoded).toBe(destination)

  await page.getByRole('button', { name: 'Copy destination URL' }).click()
  await expect(page.getByRole('status')).toContainText('Destination URL copied')
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(destination)

  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Download PNG' }).click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toBe('sevatatkal-telangana-income-certificate-demo-en-US.png')
  const downloadPath = await download.path()
  if (!downloadPath) throw new Error('The downloaded QR PNG has no local path.')
  const imageBytes = await readFile(downloadPath)
  expect([...imageBytes.subarray(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10])

  await page.screenshot({ path: testInfo.outputPath('sevatatkal-service-poster-desktop.png'), fullPage: true })
  await page.emulateMedia({ media: 'print' })
  const printState = await page.evaluate(() => ({
    posterVisibility: getComputedStyle(document.querySelector('.poster-sheet')!).visibility,
    headerVisibility: getComputedStyle(document.querySelector('.app-header')!).visibility,
    posterWidth: getComputedStyle(document.querySelector('.poster-sheet')!).width,
  }))
  expect(printState.posterVisibility).toBe('visible')
  expect(printState.headerVisibility).toBe('hidden')
  expect(Number.parseFloat(printState.posterWidth)).toBeGreaterThan(790)
  expect(Number.parseFloat(printState.posterWidth)).toBeLessThan(800)
  await page.screenshot({ path: testInfo.outputPath('sevatatkal-service-poster-print.png'), fullPage: true })

  await page.emulateMedia({ media: 'screen' })
  await page.setViewportSize({ width: 390, height: 900 })
  const mobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)
  expect(mobileOverflow).toBe(false)
  const accessibility = await new AxeBuilder({ page }).analyze()
  expect(accessibility.violations).toEqual([])
  await page.screenshot({ path: testInfo.outputPath('sevatatkal-service-poster-mobile.png'), fullPage: true })
})

test('Telangana Income Certificate poster targets the public fictional preview in the selected language', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1000 })
  await page.goto('/service-posters')
  await page.locator('.poster-controls select').nth(0).selectOption('telangana-income-certificate-demo')
  await page.locator('.poster-controls select').nth(1).selectOption('te-IN')

  const destination = await page.locator('.poster-destination a').textContent()
  expect(destination).toBe(new URL('/telangana-income-certificate-demo?lang=te-IN', page.url()).toString())
  await expect(page.getByText('కల్పిత పత్ర స్కాన్ లేదా వాయిస్ సంభాషణను ఎంచుకోండి; స్కానింగ్ ఐచ్ఛికం.')).toBeVisible()

  await page.goto(destination!)
  await expect(page.locator('html')).toHaveAttribute('lang', 'te-IN')
  await expect(page.getByRole('heading', { name: 'తెలంగాణ ఆదాయ ధ్రువపత్రం' })).toBeVisible()
  await expect(page.getByText('ఇది ప్రభుత్వ సేవ కాదు; ఏదీ సమర్పించలేరు.')).toBeVisible()
  await expect(page.locator('input[type="file"]')).toHaveCount(0)
})
