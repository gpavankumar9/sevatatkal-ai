import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test('homepage application entry reaches the published Telangana workflow', async ({ page }) => {
  await page.goto('/')
  await page.locator('.hero-actions').getByRole('link', { name: 'Start an application' }).click()
  const cards = page.locator('.form-card')
  await expect(cards.getByText('Available to try')).toHaveCount(1)
  await expect(cards.getByText('Coming soon')).toHaveCount(2)
  await cards.filter({ hasText: 'Telangana Income Certificate' }).getByRole('link').click()
  await expect(page.getByRole('heading', { name: 'Telangana Income Certificate' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Start Telangana demo' })).toBeVisible()
  await page.getByRole('link', { name: 'Start Telangana demo' }).click()
  await expect(page).toHaveURL(/\/telangana-income-certificate-demo$/)
  await expect(page.getByRole('button', { name: 'Continue to demonstration' })).toBeVisible()
  await expect(page.getByRole('checkbox')).toBeVisible()
})

test('application QR entry and informational links work in Telugu on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.getByLabel('Interface language').selectOption('te-IN')
  await page.locator('.hero-actions').getByRole('link', { name: 'దరఖాస్తు ప్రారంభించండి' }).click()
  await page.locator('.form-card').filter({ hasText: 'తెలంగాణ ఆదాయ ధ్రువపత్రం' }).getByRole('link').click()
  await page.getByRole('link', { name: 'దరఖాస్తు క్యూఆర్ కోడ్ చూడండి' }).click()
  await expect(page.getByRole('heading', { name: 'దరఖాస్తు క్యూఆర్ కోడ్‌లు' })).toBeVisible()
  await expect(page.locator('.poster-destination a')).toHaveAttribute('href', /lang=te-IN$/)
  await page.getByRole('link', { name: 'తెలంగాణ డెమో ప్రారంభించండి' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'te-IN')
  await expect(page.getByRole('heading', { name: 'తెలంగాణ ఆదాయ ధ్రువపత్రం' })).toBeVisible()
  await page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('link', { name: 'ఎలా పనిచేస్తుంది' }).click()
  await expect(page.locator('#how-heading')).toBeInViewport()
  await expect(page.locator('#how-it-works .steps article')).toHaveCount(3)
  await page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('link', { name: 'సహాయం' }).click()
  await page.getByText('మైక్ పనిచేయకపోతే?', { exact: true }).click()
  await expect(page.getByText(/ఆకుపచ్చ గుర్తు కనిపించాక/)).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false)
})

test('help explains limits and recovery; pending services stay closed', async ({ page }) => {
  await page.goto('/help')
  await page.getByText('Why is the microphone not working?', { exact: true }).click()
  await expect(page.getByText(/Stop any screen recorder/)).toBeVisible()
  await page.getByText('How do I download the draft?', { exact: true }).click()
  await expect(page.getByText(/do not submit a demonstration draft/)).toBeVisible()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await page.getByRole('link', { name: 'Try a multilingual demo' }).click()
  await expect(page.getByRole('heading', { name: 'Choose how to begin' })).toBeVisible()
  await page.goto('/forms/in-bihar-pension')
  await expect(page.getByRole('button', { name: 'Coming soon' })).toBeDisabled()
  await page.goto('/forms/us-massachusetts-snap')
  await expect(page.getByRole('button', { name: 'Coming soon' })).toBeDisabled()
})

test('all public navigation destinations are localized in English, Telugu, and Hindi', async ({ page }) => {
  const languages = [
    {
      value: 'en-US',
      home: 'Simplifying paperwork. Empowering every citizen.',
      library: 'Find an application',
      qr: 'Application QR Codes',
      howLink: 'How it works',
      howHeading: 'Scan. Speak. Review. Download.',
      help: 'Help',
    },
    {
      value: 'te-IN',
      home: 'పత్రాల పని సులభం.',
      library: 'దరఖాస్తును కనుగొనండి',
      qr: 'దరఖాస్తు క్యూఆర్ కోడ్‌లు',
      howLink: 'ఎలా పనిచేస్తుంది',
      howHeading: 'స్కాన్ చేయండి. మాట్లాడండి. పరిశీలించండి. డౌన్‌లోడ్ చేయండి.',
      help: 'సహాయం',
    },
    {
      value: 'hi-IN',
      home: 'कागज़ी काम आसान हुआ।',
      library: 'आवेदन खोजें',
      qr: 'आवेदन के QR कोड',
      howLink: 'यह कैसे काम करता है',
      howHeading: 'स्कैन करें। बोलें। जाँचें। डाउनलोड करें।',
      help: 'मदद',
    },
  ] as const

  for (const language of languages) {
    await page.goto('/')
    await page.getByLabel('Interface language').selectOption(language.value)
    await expect(page.locator('html')).toHaveAttribute('lang', language.value)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(language.home)

    const navigation = page.getByRole('navigation', { name: 'Primary navigation' })
    await navigation.getByRole('link', { name: language.library }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(language.library)
    await navigation.getByRole('link', { name: language.qr }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(language.qr)
    await navigation.getByRole('link', { name: language.howLink }).click()
    await expect(page.locator('#how-heading')).toHaveText(language.howHeading)
    await navigation.getByRole('link', { name: language.help }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(language.help)
  }
})
