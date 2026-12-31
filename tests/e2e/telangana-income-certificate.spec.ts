import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { PDFDocument } from 'pdf-lib'

const sourcePdf = join(process.cwd(), 'local-forms', 'IncomeGeneralApplicationForm.pdf')
const jsQrBundle = createRequire(import.meta.url).resolve('jsqr')

type MockSpeechWindow = Window & {
  __incomeDemoSpeech: {
    recognitionStarts: number
    emit: (transcript: string, alternatives?: string[]) => void
    silence?: (kind: 'no-speech' | 'end') => void
  }
}

async function mockSource(page: Page, mode: 'ok' | 'unavailable' | 'wrong' = 'ok'): Promise<void> {
  await page.route('https://ccla.telangana.gov.in/pdf/downloadForms/**', async (route) => {
    if (mode === 'unavailable') await route.abort()
    else await route.fulfill({ path: mode === 'wrong' ? join(process.cwd(), 'tests', 'fixtures', 'synthetic-application.pdf') : sourcePdf, headers: { 'access-control-allow-origin': '*', 'content-type': 'application/pdf' } })
  })
}

async function enterDemo(page: Page, language: 'en-US' | 'te-IN' = 'en-US', mode: 'ok' | 'unavailable' | 'wrong' = 'ok'): Promise<void> {
  await mockSource(page, mode)
  await page.goto('/dev/telangana-income-certificate-demo')
  await expect(page.getByRole('heading', { name: 'Telangana Income Certificate' })).toBeVisible()
  await page.getByRole('radio', { name: /Telangana Income Certificate/ }).check()
  await page.getByLabel('Conversation language').selectOption(language)
  await expect(page.locator('input[type="file"]')).toHaveCount(0)
  await page.getByRole('checkbox', { name: language === 'en-US' ? /I will use fictional values only/ : /కల్పిత విలువలనే ఉపయోగిస్తాను/ }).check()
  await page.getByRole('button', { name: language === 'en-US' ? 'Continue to demonstration' : 'నమూనాకు కొనసాగండి' }).click()
}

async function enterPublicDemo(page: Page, language: 'en-US' | 'te-IN' = 'en-US', mode: 'ok' | 'unavailable' | 'wrong' = 'ok'): Promise<void> {
  await mockSource(page, mode)
  const telugu = language === 'te-IN'
  await page.goto('/service-posters')
  await page.locator('.poster-controls select').nth(0).selectOption('telangana-income-certificate-demo')
  await page.locator('.poster-controls select').nth(1).selectOption(language)
  const destination = page.locator('.poster-destination a')
  await expect(destination).toHaveAttribute('href', new RegExp(`/telangana-income-certificate-demo\\?lang=${language}$`))
  const expectedDestination = await destination.getAttribute('href')
  await page.addScriptTag({ path: jsQrBundle })
  const scannedDestination = await page.locator('.poster-qr-frame img').evaluate(async (element) => {
    if (!(element instanceof HTMLImageElement)) throw new Error('QR image is missing.')
    await element.decode()
    const canvas = document.createElement('canvas')
    canvas.width = element.naturalWidth
    canvas.height = element.naturalHeight
    const context = canvas.getContext('2d')
    if (!context) throw new Error('QR canvas is unavailable.')
    context.drawImage(element, 0, 0)
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height)
    const decoder = (window as Window & { jsQR?: (data: Uint8ClampedArray, width: number, height: number) => { data: string } | null }).jsQR
    if (!decoder) throw new Error('QR decoder is unavailable.')
    return decoder(pixels.data, canvas.width, canvas.height)?.data
  })
  expect(scannedDestination).toBe(expectedDestination)
  if (!scannedDestination) throw new Error('The poster QR could not be decoded.')
  await page.goto(scannedDestination)
  await expect(page.getByRole('heading', { name: telugu ? 'తెలంగాణ ఆదాయ ధ్రువపత్రం' : 'Telangana Income Certificate' })).toBeVisible()
  await page.getByLabel(telugu ? 'సంభాషణ భాష' : 'Conversation language').selectOption(language)
  await expect(page.locator('input[type="file"]')).toHaveCount(0)
  await page.getByRole('checkbox', { name: telugu ? /కల్పిత విలువలనే ఉపయోగిస్తాను/ : /I will use fictional values only/ }).check()
  await page.getByRole('button', { name: telugu ? 'నమూనాకు కొనసాగండి' : 'Continue to demonstration' }).click()
}

function answerForPrompt(prompt: string, scenario: 'all-positive' | 'zero' = 'all-positive'): string | null {
  if (prompt === "what is the parent's name?") return "Fictional declaring parent"
  if (prompt === "what is the name of the person the certificate is for?") return "Fictional beneficiary"
  if (prompt === "what is your gender?") return "Woman"
  if (prompt === "what is the date of birth?") return "14-02-1992"
  if (prompt === "what is the parent's locality or nearby landmark?") return "Fictional locality"
  if (prompt === "which district does the parent live in?") return "Fictional district"
  if (prompt === "what is the pin code?") return "123456"
  if (prompt === "which mandal does the parent live in?") return "Fictional mandal"
  if (prompt === "which ward or village does the parent live in?") return "Fictional village"
  if (prompt === "what is the house number?") return "12-3"
  if (prompt === "what is the ration card number?") return "TEST-000"
  if (prompt === "is the ration card pink or white?") return "Pink"
  if (prompt === "why do you need this certificate?") return "Fictional evaluation"
  if (prompt === "is there income from land or buildings?") return scenario === 'all-positive' ? 'yes' : 'no'
  if (prompt === "what is the annual income from land or buildings?") return "20000"
  if (prompt === "is there business income?") return scenario === 'all-positive' ? 'yes' : 'no'
  if (prompt === "what kind of business?") return "Fictional grocery shop"
  if (prompt === "what is the annual business income?") return "15000"
  if (prompt === "do the spouses receive salary income?") return scenario === 'all-positive' ? 'yes' : 'no'
  if (prompt === "what is the combined annual salary income of both spouses?") return "30000"
  if (prompt === "is there income from daily-wage work?") return scenario === 'all-positive' ? 'yes' : 'no'
  if (prompt === "what daily-wage work is done?") return "Fictional farm work"
  if (prompt === "what is the annual income from daily-wage work?") return "15000"
  if (prompt === "is there any other income?") return scenario === 'all-positive' ? 'yes' : 'no'
  if (prompt === "what is the annual income from other sources?") return "5000"
  if (prompt === "what is the source of this other income?") return "Fictional tailoring"
  return null
}

function teluguAnswerForPrompt(prompt: string, scenario: 'all-positive' | 'zero' = 'all-positive'): string | null {
  if (prompt === "తండ్రి లేదా తల్లి పేరు ఏమిటి?") return "Fictional declaring parent"
  if (prompt === "ఈ ధ్రువపత్రం అవసరమైన వ్యక్తి పేరు ఏమిటి?") return "Fictional beneficiary"
  if (prompt === "మీ లింగం ఏమిటి?") return "మహిళ"
  if (prompt === "పుట్టిన తేదీ ఏమిటి?") return "ఆగస్టు ఐదు పంతొమ్మిది వందల తొంభై"
  if (prompt === "తండ్రి లేదా తల్లి నివసించే ప్రాంతం లేదా దగ్గరలోని గుర్తింపు స్థలం ఏమిటి?") return "Fictional locality"
  if (prompt === "తండ్రి లేదా తల్లి ఏ జిల్లాలో నివసిస్తున్నారు?") return "Fictional district"
  if (prompt === "పిన్ కోడ్ ఏమిటి?") return "500058"
  if (prompt === "తండ్రి లేదా తల్లి ఏ మండలంలో నివసిస్తున్నారు?") return "Fictional mandal"
  if (prompt === "తండ్రి లేదా తల్లి నివసించే వార్డు లేదా గ్రామం ఏది?") return "Fictional village"
  if (prompt === "ఇంటి నంబర్ ఏమిటి?") return "12-3"
  if (prompt === "రేషన్ కార్డు నంబర్ ఏమిటి?") return "TEST-000"
  if (prompt === "రేషన్ కార్డు గులాబీనా లేదా తెలుపా?") return "గులాబీ"
  if (prompt === "ఈ ధ్రువపత్రం ఎందుకు కావాలి?") return "Fictional evaluation"
  if (prompt === "భూమి లేదా భవనాల ద్వారా ఆదాయం ఉందా?") return scenario === 'all-positive' ? 'అవును' : 'కాదు'
  if (prompt === "భూమి లేదా భవనాల నుండి సంవత్సరానికి ఎంత ఆదాయం వస్తుంది?") return "20000"
  if (prompt === "వ్యాపారం ద్వారా ఆదాయం ఉందా?") return scenario === 'all-positive' ? 'అవును' : 'కాదు'
  if (prompt === "ఏ వ్యాపారం చేస్తున్నారు?") return "Fictional grocery shop"
  if (prompt === "వ్యాపారం ద్వారా సంవత్సరానికి ఎంత ఆదాయం వస్తుంది?") return "15000"
  if (prompt === "భార్యాభర్తల్లో ఎవరికైనా జీతం వస్తుందా?") return scenario === 'all-positive' ? 'అవును' : 'కాదు'
  if (prompt === "భార్యాభర్తల ఇద్దరి జీతం కలిపి సంవత్సరానికి ఎంత?") return "30000"
  if (prompt === "రోజు కూలి పని ద్వారా ఆదాయం ఉందా?") return scenario === 'all-positive' ? 'అవును' : 'కాదు'
  if (prompt === "ఏ రోజు కూలి పని చేస్తున్నారు?") return "Fictional farm work"
  if (prompt === "రోజు కూలి పని ద్వారా సంవత్సరానికి ఎంత ఆదాయం వస్తుంది?") return "15000"
  if (prompt === "ఇంకేదైనా ఆదాయం ఉందా?") return scenario === 'all-positive' ? 'అవును' : 'కాదు'
  if (prompt === "ఇతర మార్గాల ద్వారా సంవత్సరానికి ఎంత ఆదాయం వస్తుంది?") return "5000"
  if (prompt === "ఈ ఇతర ఆదాయానికి మూలం ఏమిటి?") return "Fictional tailoring"
  return null
}

async function answerCurrentTextQuestion(page: Page, scenario: 'all-positive' | 'zero' = 'all-positive'): Promise<string> {
  const question = page.locator('.current-question h2')
  const prompt = (await question.innerText()).toLowerCase()
  const answer = answerForPrompt(prompt, scenario)
  if (answer === null) throw new Error(`Missing fictional answer for question: ${prompt}`)
  const choices = page.getByRole('group', { name: 'Your answer', exact: true })
  if (await choices.count()) await choices.getByRole('radio', { name: new RegExp(`^${answer}$`, 'i') }).check()
  else await page.getByLabel('Your answer').fill(answer)
  await page.getByRole('button', { name: 'Continue' }).click()
  return prompt
}

async function completeTextQuestions(page: Page, scenario: 'all-positive' | 'zero' = 'all-positive'): Promise<void> {
  for (let count = 0; count < 40; count++) {
    if (!await page.locator('.current-question h2').count()) break
    await answerCurrentTextQuestion(page, scenario)
  }
  await expect(page.getByRole('heading', { name: 'Review your answers' })).toBeVisible()
}

async function downloadAnswerCopy(page: Page, telugu: boolean) {
  await page.getByRole('button', { name: telugu ? 'సమీక్షించిన కల్పిత సమాధానాలను నిర్ధారించండి' : 'Confirm reviewed fictional answers' }).click()
  const output = page.locator('.income-demo-output')
  await expect(output.getByRole('checkbox')).toHaveCount(0)
  await output.getByRole('button', { name: telugu ? 'PDF సృష్టించండి' : 'Generate PDF' }).click()
  await expect(output.locator(':scope > p[role=status]')).toContainText(telugu ? 'సమాధానాల కాపీ' : 'printable copy', { timeout: 30000 })
  await expect(output.locator('input[type=file]')).toBeHidden()
  const pending = page.waitForEvent('download')
  await output.getByRole('link', { name: telugu ? 'PDF డౌన్‌లోడ్ చేయండి' : 'Download PDF' }).click()
  const download = await pending
  expect(download.suggestedFilename()).toContain('Answer-Copy-DEMONSTRATION-DRAFT-NOT-FOR-SUBMISSION')
  const pdf = await PDFDocument.load(await (await import('node:fs/promises')).readFile((await download.path())!))
  expect(pdf.getPageCount()).toBeGreaterThan(0)
  for (const sheet of pdf.getPages()) expect(sheet.node.Resources()?.has((await import('pdf-lib')).PDFName.of('XObject'))).toBe(true)
}

async function confirmAndDownload(page: Page, language: 'en-US' | 'te-IN' = 'en-US'): Promise<string[]> {
  const telugu = language === 'te-IN'
  await page.getByRole('button', { name: telugu ? 'సమీక్షించిన కల్పిత సమాధానాలను నిర్ధారించండి' : 'Confirm reviewed fictional answers' }).click()
  const output = page.getByRole('region', { name: telugu ? 'మీ ఆదాయ ధ్రువపత్రం నమూనా' : 'Your income certificate draft' })
  await expect(output).toBeVisible()
  await expect(page.locator('.session-metrics')).toHaveCount(0)
  await expect(page.getByLabel(telugu ? 'అసలు తెలంగాణ PDF‌ను ఎంచుకోండి' : 'Select the original Telangana PDF')).toHaveCount(0)
  await expect(output).toContainText(telugu ? 'రేషన్ కార్డు రకం' : 'Ration card type')
  await expect(output).toContainText(telugu ? 'ఇతర ఆదాయ వనరు వివరాలు' : 'Other income source description')
  await expect(output.getByRole('checkbox')).toHaveCount(0)
  await output.getByRole('button', { name: telugu ? 'PDF సృష్టించండి' : 'Generate PDF' }).click()
  const sourceInput = page.getByLabel(telugu ? 'అసలు తెలంగాణ PDF‌ను ఎంచుకోండి' : 'Select the original Telangana PDF')
  await expect.poll(async () => await sourceInput.count() || await output.getByRole('link', { name: telugu ? 'PDF డౌన్‌లోడ్ చేయండి' : 'Download PDF' }).count(), { timeout: 30_000 }).toBeGreaterThan(0)
  if (await sourceInput.count()) {
    await output.locator('details').filter({ has: sourceInput }).locator('summary').click()
    await sourceInput.setInputFiles(join(process.cwd(), 'tests', 'fixtures', 'synthetic-application.pdf'))
    await expect(output).toContainText(telugu ? 'ఎంచుకున్న PDF ఆశించిన అసలు ఫారమ్ కాదు' : 'The selected PDF is not the expected original form.')
    await expect(output.getByRole('link', { name: telugu ? 'PDF డౌన్‌లోడ్ చేయండి' : 'Download PDF' })).toBeVisible()
    await sourceInput.setInputFiles(sourcePdf)
    await expect(output).toContainText(telugu ? 'అసలు మూలాన్ని ఈ బ్రౌజర్‌లో ధృవీకరించాం' : 'Original source verified in this browser.')
    await output.getByRole('button', { name: telugu ? 'PDF సృష్టించండి' : 'Generate PDF' }).click()
  }
  await expect(output.getByText(telugu ? /వాటర్‌మార్క్ నమూనా PDF సిద్ధంగా ఉంది/ : /Watermarked demonstration PDF is ready/)).toBeVisible({ timeout: 30_000 })
  await expect(output.getByRole('link', { name: telugu ? 'PDF డౌన్‌లోడ్ చేయండి' : 'Download PDF' })).toBeVisible()
  const downloadPromise = page.waitForEvent('download')
  await output.getByRole('link', { name: telugu ? 'PDF డౌన్‌లోడ్ చేయండి' : 'Download PDF' }).click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toContain('DEMONSTRATION-DRAFT-NOT-FOR-SUBMISSION')
  const stream = await download.createReadStream()
  if (!stream) throw new Error('The watermarked PDF download did not produce a readable file.')
  const chunks: Buffer[] = []
  for await (const chunk of stream) chunks.push(Buffer.from(chunk))
  const pdf = await PDFDocument.load(Buffer.concat(chunks))
  expect(pdf.getPageCount()).toBe(1)
  expect(pdf.getForm().getFields()).toHaveLength(0)
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const parsed = await getDocument({ data: new Uint8Array(Buffer.concat(chunks)), useSystemFonts: true }).promise
  const items = (await (await parsed.getPage(1)).getTextContent()).items
    .filter((item) => 'str' in item)
    .map((item) => 'str' in item ? item.str : '')
  expect(items).toContain('DEMONSTRATION DRAFT — NOT FOR SUBMISSION')
  expect(items).not.toContain('01')
  return items
}

test('OCR-assisted journey associates a ration card sample with the declaring parent and generates the clean original PDF', async ({ page }) => {
  test.setTimeout(300_000)
  test.skip(!existsSync(sourcePdf), 'The verified local Telangana source PDF is not included in CI.')
  await page.setViewportSize({ width: 390, height: 844 })
  await enterPublicDemo(page)
  await page.getByRole('button', { name: 'Scan supporting document' }).click()
  await expect(page.getByRole('heading', { name: 'Scan a supporting document' })).toBeVisible()
  await expect(page.locator('.public-document-primary-sample')).not.toBeVisible()
  await expect(page.locator('details.public-ocr-diagnostics')).not.toHaveAttribute('open')
  await expect(page.locator('.public-document-active-languages')).toHaveCount(0)
  await page.getByRole('button', { name: 'Open sample' }).click()
  const extract = page.getByRole('button', { name: 'Extract and review fields' })
  await expect(extract).toBeDisabled()
  await page.getByRole('radio', { name: /The parent/ }).check()
  await extract.click()
  await expect(page.getByRole('heading', { name: 'Review extracted information' })).toBeVisible({ timeout: 240_000 })
  await expect.poll(() => page.getByRole('heading', { name: 'Review extracted information' }).evaluate((element) => element.getBoundingClientRect().top)).toBeLessThan(844)
  await page.getByRole('button', { name: 'Confirm details and continue by text' }).click()
  await expect(page.locator('.current-question h2')).toBeVisible()
  await expect.poll(() => page.locator('.current-question h2').evaluate((element) => element.getBoundingClientRect().top)).toBeLessThan(844)

  await completeTextQuestions(page)
  await expect(page.getByLabel('Declaring parent name')).toHaveValue('Fictional declaring parent')
  await expect(page.getByLabel('Named beneficiary name')).toHaveValue('Fictional beneficiary')
  await expect(page.getByLabel('Annual income in figures')).toHaveValue('85000')
  await expect(page.getByLabel('Annual income in words')).toHaveValue('ఎనభై ఐదు వేల రూపాయలు')
  await expect(page.getByLabel('Calculated total of income categories')).toHaveValue('85000')
  await expect(page.getByText(/The family head is only used as the parent after explicit confirmation/)).toBeVisible()
  const items = await confirmAndDownload(page)
  expect(items).toContain('85,000')
  expect(items).toContain('Fictional declaring parent')
  expect(items).toContain('Fictional beneficiary')
})

test('beneficiary document OCR is not assigned to the declaring parent', async ({ page }) => {
  test.setTimeout(300_000)
  await enterPublicDemo(page)
  await page.getByRole('button', { name: 'Scan supporting document' }).click()
  await page.getByRole('button', { name: 'Open sample' }).click()
  await page.getByRole('radio', { name: /The person the certificate is for/ }).check()
  await page.getByRole('button', { name: 'Extract and review fields' }).click()
  await expect(page.getByRole('heading', { name: 'Review extracted information' })).toBeVisible({ timeout: 240_000 })
  await expect(page.locator('.public-document-field-group')).toHaveCount(0)
  await page.getByRole('button', { name: 'Continue without document' }).click()
  await expect(page.locator('.current-question h2')).toContainText(/parent|gender/i)
})

test('text-only mobile journey skips optional questions and omits unanswered or unmapped fields', async ({ page }) => {
  test.setTimeout(180_000)
  test.skip(!existsSync(sourcePdf), 'The verified local Telangana source PDF is not included in CI.')
  await page.setViewportSize({ width: 390, height: 844 })
  await enterDemo(page, 'en-US', 'wrong')
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await page.getByRole('button', { name: 'Type answers' }).click()
  await page.getByRole('button', { name: 'Skip optional question' }).click()
  await page.getByRole('button', { name: 'Skip optional question' }).click()
  await answerCurrentTextQuestion(page, 'zero')
  const nextQuestion = await page.locator('.current-question h2').innerText()
  await page.getByRole('button', { name: 'Back to start options' }).click()
  await page.getByRole('button', { name: 'Type answers' }).click()
  await expect(page.locator('.current-question h2')).toHaveText(nextQuestion)
  await completeTextQuestions(page, 'zero')
  await expect(page.getByLabel('Locality or landmark')).toHaveValue('Fictional locality')
  await expect(page.locator('.current-question h2')).toHaveCount(0)
  await expect(page.getByLabel('Calculated total of income categories')).toHaveValue('0')
  await expect(page.getByLabel('Annual income in figures')).toHaveValue('0')
  await expect(page.getByLabel('Annual income in words')).toHaveValue('సున్నా రూపాయలు')
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  const items = await confirmAndDownload(page)
  expect(items).toContain('0')
})

test('public fictional preview supports mobile PDF preview, overflow correction, download retry and reset', async ({ page }) => {
  test.skip(!existsSync(sourcePdf), 'The verified local Telangana source PDF is not included in CI.')
  test.setTimeout(240_000)
  await page.setViewportSize({ width: 390, height: 844 })
  await enterPublicDemo(page)
  await expect(page.getByText('Fictional prototype only. Field meanings and candidate PDF placements remain unverified. No government application or submission is available.')).toBeVisible()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await page.getByRole('button', { name: 'Type answers' }).click()
  await completeTextQuestions(page)

  await page.getByLabel('Declaring parent name').fill('Fictional applicant '.repeat(30))
  await page.getByRole('button', { name: 'Confirm reviewed fictional answers' }).click()
  const output = page.getByRole('region', { name: 'Your income certificate draft' })
  await expect(output.getByRole('checkbox')).toHaveCount(0)
  await output.getByRole('button', { name: 'Generate PDF' }).click()
  await expect(output.getByRole('alert')).toContainText('exceeds the mapped area')
  await expect(output.getByRole('button', { name: 'Retry PDF generation' })).toBeVisible()
  await expect(output.getByRole('link', { name: 'Download PDF' })).toHaveCount(0)

  await page.getByRole('button', { name: 'Edit answer' }).click()
  await page.getByLabel('Declaring parent name').fill('Fictional applicant')
  await page.getByRole('button', { name: 'Confirm reviewed fictional answers' }).click()
  await expect(output.getByRole('checkbox')).toHaveCount(0)
  await output.getByRole('button', { name: 'Generate PDF' }).click()
  // A browser without a PDF viewer can auto-download an embedded PDF.
  // Opening the preview must be an explicit action, independent of Download PDF.
  const openPdf = output.getByRole('link', { name: 'Open PDF' })
  await expect(openPdf).toHaveAttribute('href', /^blob:/, { timeout: 30_000 })
  await expect(openPdf).toHaveAttribute('target', '_blank')
  await expect(output.locator('iframe, embed, object')).toHaveCount(0)
  const previewLink = await openPdf.boundingBox()
  expect(previewLink).not.toBeNull()
  expect(previewLink!.x).toBeGreaterThanOrEqual(0)
  expect(previewLink!.x + previewLink!.width).toBeLessThanOrEqual(390)
  const downloadPromise = page.waitForEvent('download')
  await output.getByRole('link', { name: 'Download PDF' }).click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toContain('DEMONSTRATION-DRAFT-NOT-FOR-SUBMISSION')

  await page.getByRole('button', { name: 'Reset sample' }).click()
  await expect(page.getByRole('heading', { name: 'Telangana Income Certificate' })).toBeVisible()
  await expect(page.getByLabel('Select the original Telangana PDF')).toHaveCount(0)
  await expect(page.getByRole('checkbox', { name: /I will use fictional values only/ })).not.toBeChecked()
  await expect(page.getByRole('button', { name: 'Continue to demonstration' })).toBeDisabled()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
})

test('voice-only journey completes with browser recognition and no document scan', async ({ page }) => {
  test.setTimeout(180_000)
  await page.addInitScript(() => {
    type RecognitionResult = Event & { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }
    type RecognitionMock = {
      lang: string
      onstart: (() => void) | null
      onresult: ((event: RecognitionResult) => void) | null
    }
    const host = window as MockSpeechWindow
    host.__incomeDemoSpeech = {
      recognitionStarts: 0,
      emit: (transcript, alternatives = []) => {
        const recognition = (window as MockSpeechWindow & { __activeRecognition?: RecognitionMock }).__activeRecognition
        const result = Object.assign([transcript, ...alternatives].map((value) => ({ transcript: value })), { isFinal: true })
        recognition?.onresult?.({ results: [result] } as RecognitionResult)
      },
    }
    class MockRecognition {
      lang = ''
      onstart: (() => void) | null = null
      onresult: ((event: RecognitionResult) => void) | null = null
      onerror: ((event: Event & { error: string }) => void) | null = null
      onend: (() => void) | null = null
      constructor() {
        Object.defineProperty(host, '__activeRecognition', { configurable: true, value: this })
      }
      start() {
        host.__incomeDemoSpeech.recognitionStarts++
        this.onstart?.()
      }
      stop() { this.onend?.() }
      abort() { this.onend?.() }
    }
    class MockUtterance {
      lang = ''
      voice: SpeechSynthesisVoice | null = null
      onstart: ((event: SpeechSynthesisEvent) => void) | null = null
      onend: ((event: SpeechSynthesisEvent) => void) | null = null
      onerror: ((event: SpeechSynthesisErrorEvent) => void) | null = null
      constructor(public text: string) {}
    }
    const synthesis = {
      getVoices: () => [{ name: 'Fictional English', lang: 'en-US', voiceURI: 'fictional-en', localService: true, default: true }],
      cancel: () => undefined,
      speak: (utterance: MockUtterance) => window.setTimeout(() => {
        utterance.onstart?.(new Event('start') as SpeechSynthesisEvent)
        utterance.onend?.(new Event('end') as SpeechSynthesisEvent)
      }, 0),
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      speaking: false,
      pending: false,
      paused: false,
      pause: () => undefined,
      resume: () => undefined,
    }
    Object.defineProperty(window, 'SpeechRecognition', { configurable: true, value: MockRecognition })
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable: true, value: MockUtterance })
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: synthesis })
  })

  await page.setViewportSize({ width: 390, height: 844 })
  await enterPublicDemo(page, 'en-US', 'unavailable')
  await page.getByRole('button', { name: 'Start voice conversation' }).click()
  for (let count = 0; count < 40; count++) {
    const question = page.locator('.current-question h2')
    if (!await question.count()) break
    const prompt = (await question.innerText()).toLowerCase()
    const answer = answerForPrompt(prompt, 'zero')
    if (answer === null) throw new Error(`Missing fictional voice answer for question: ${prompt}`)
    await expect.poll(() => page.evaluate(() => (window as MockSpeechWindow).__incomeDemoSpeech.recognitionStarts), { timeout: 15_000 }).toBeGreaterThan(count)
    if (prompt === 'what is the pin code?') {
      await page.evaluate(() => (window as MockSpeechWindow).__incomeDemoSpeech.emit('50058', ['five lakhs fifty eight']))
    } else await page.evaluate((transcript) => (window as MockSpeechWindow).__incomeDemoSpeech.emit(transcript), answer)
    await expect.poll(async () => {
      const current = page.locator('.current-question h2')
      return await current.count() === 0 || (await current.innerText()).toLowerCase() !== prompt
    }).toBe(true)
  }
  await expect(page.getByRole('heading', { name: 'Review your answers' })).toBeVisible()
  await expect(page.getByLabel('Annual income in figures')).toHaveValue('0')
  await expect(page.getByLabel('PIN code', { exact: true })).toHaveValue('500058')
  await downloadAnswerCopy(page, false)
})

test('Telugu QR voice journey reaches review and checks PDF when available', async ({ page }) => {
  test.setTimeout(180_000)
  await page.addInitScript(() => {
    type RecognitionResult = Event & { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }
    type RecognitionMock = {
      lang: string
      onstart: (() => void) | null
      onresult: ((event: RecognitionResult) => void) | null
    }
    const host = window as MockSpeechWindow
    host.__incomeDemoSpeech = {
      recognitionStarts: 0,
      emit: (transcript, alternatives = []) => {
        const recognition = (window as MockSpeechWindow & { __activeRecognition?: RecognitionMock }).__activeRecognition
        const result = Object.assign([transcript, ...alternatives].map((value) => ({ transcript: value })), { isFinal: true })
        recognition?.onresult?.({ results: [result] } as RecognitionResult)
      },
      silence: (kind) => {
        const recognition = (window as MockSpeechWindow & { __activeRecognition?: MockRecognition }).__activeRecognition
        if (kind === 'end') recognition?.onend?.()
        else recognition?.onerror?.({ error: 'no-speech' } as Event & { error: string })
      },
    }
    class MockRecognition {
      lang = ''
      maxAlternatives = 1
      onstart: (() => void) | null = null
      onresult: ((event: RecognitionResult) => void) | null = null
      onerror: ((event: Event & { error: string }) => void) | null = null
      onend: (() => void) | null = null
      constructor() {
        Object.defineProperty(host, '__activeRecognition', { configurable: true, value: this })
      }
      start() {
        host.__incomeDemoSpeech.recognitionStarts++
        document.documentElement.dataset.maxAlternatives = String(this.maxAlternatives)
        document.documentElement.dataset.recognitionLanguage = this.lang
        this.onstart?.()
      }
      stop() { this.onend?.() }
      abort() { this.onend?.() }
    }
    class MockUtterance {
      lang = ''
      voice: SpeechSynthesisVoice | null = null
      onstart: ((event: SpeechSynthesisEvent) => void) | null = null
      onend: ((event: SpeechSynthesisEvent) => void) | null = null
      onerror: ((event: SpeechSynthesisErrorEvent) => void) | null = null
      constructor(public text: string) {}
    }
    const synthesis = {
      getVoices: () => [{ name: 'Fictional English', lang: 'en-US', voiceURI: 'fictional-en', localService: true, default: true }],
      cancel: () => undefined,
      speak: (utterance: MockUtterance) => window.setTimeout(() => {
        document.documentElement.dataset.lastQuestionSpeech = utterance.text
        utterance.onstart?.(new Event('start') as SpeechSynthesisEvent)
        utterance.onend?.(new Event('end') as SpeechSynthesisEvent)
      }, 0),
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      speaking: false,
      pending: false,
      paused: false,
      pause: () => undefined,
      resume: () => undefined,
    }
    Object.defineProperty(window, 'SpeechRecognition', { configurable: true, value: MockRecognition })
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable: true, value: MockUtterance })
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: synthesis })
  })

  await page.setViewportSize({ width: 390, height: 844 })
  await enterPublicDemo(page, 'te-IN', existsSync(sourcePdf) ? 'ok' : 'unavailable')
  await page.getByRole('button', { name: 'వాయిస్ సంభాషణ ప్రారంభించండి' }).click()
  await expect(page.locator('.current-question h2')).toHaveAttribute('lang', 'te-IN')
  await expect(page.locator('.current-question h2')).toHaveText('మీ లింగం ఏమిటి?')
  await expect(page.getByRole('radio', { name: 'మహిళ' })).toBeVisible()
  await expect(page.getByRole('radio', { name: 'పురుషుడు' })).toBeVisible()
  let lastRecognitionStart = 0
  for (let count = 0; count < 40; count++) {
    const question = page.locator('.current-question h2')
    if (!await question.count()) break
    const prompt = await question.innerText()
    const answer = teluguAnswerForPrompt(prompt)
    if (answer === null) throw new Error(`Missing fictional Telugu voice answer for question: ${prompt}`)
    const starts = () => page.evaluate(() => (window as MockSpeechWindow).__incomeDemoSpeech.recognitionStarts)
    await expect.poll(starts, { timeout: 15_000 }).toBeGreaterThan(lastRecognitionStart)
    lastRecognitionStart = await starts()
    await expect.poll(() => page.locator('html').getAttribute('data-recognition-language')).toBe('te-IN')
    await expect(page.locator('.citizen-mic-indicator')).toHaveAttribute('data-listening', 'true')
    const spoken = await page.locator('html').getAttribute('data-last-question-speech')
    expect(spoken).toContain(prompt)
    if (prompt === 'పుట్టిన తేదీ ఏమిటి?') expect(spoken).toContain('ఆగస్టు ఐదు')
    if (prompt === 'మీ లింగం ఏమిటి?') expect(spoken).toContain('మహిళ, పురుషుడు')
    expect(spoken).not.toMatch(/DD-MM-YYYY|ప్రకటన చేసే|కల్పిత విలువ/)
    if (count === 0) expect(spoken).toContain('నమస్కారం')
    else expect(spoken).not.toContain('నమస్కారం')
    if (count === 0) {
      // Android may end a recognition attempt before the citizen begins speaking.
      await page.waitForTimeout(1200)
      await page.evaluate(() => (window as MockSpeechWindow).__incomeDemoSpeech.silence?.('end'))
      await expect.poll(starts).toBeGreaterThan(lastRecognitionStart)
      lastRecognitionStart = await starts()
      await page.waitForTimeout(1200)
      await page.evaluate(() => (window as MockSpeechWindow).__incomeDemoSpeech.silence?.('no-speech'))
      await expect.poll(starts).toBeGreaterThan(lastRecognitionStart)
      lastRecognitionStart = await starts()
      await expect(page.locator('.conversation-status')).toContainText('ఇంకా వింటున్నాను', { timeout: 8000 })
      // An invalid voice answer can be corrected by tapping a choice.
      await page.evaluate(() => (window as MockSpeechWindow).__incomeDemoSpeech.emit('అస్పష్టమైన సమాధానం'))
      await expect(page.locator('.current-question h2')).toHaveText(prompt)
      await expect(page.locator('.citizen-mic-indicator')).toHaveAttribute('data-listening', 'false')
      await expect(page.locator('html')).not.toHaveAttribute('data-last-question-speech', spoken!)
      await expect.poll(starts).toBeGreaterThan(lastRecognitionStart)
      lastRecognitionStart = await starts()
      await page.getByRole('radio', { name: answer }).check()
      await page.getByRole('button', { name: 'కొనసాగించండి', exact: true }).click()
    } else if (prompt === 'పిన్ కోడ్ ఏమిటి?') {
      await expect(page.locator('html')).toHaveAttribute('data-max-alternatives', '5')
      // A browser ending midway through the PIN must not discard the first segment.
      await page.evaluate(() => (window as MockSpeechWindow).__incomeDemoSpeech.emit('ఐదు 00'))
      await expect(page.locator('.current-question h2')).toHaveText(prompt)
      await expect(page.locator('.conversation-status')).toContainText('6లో 3 అంకెలు')
      await page.evaluate(() => (window as MockSpeechWindow).__incomeDemoSpeech.silence?.('end'))
      await expect(page.locator('html')).toHaveAttribute('data-last-question-speech', /6లో 3 అంకెలు విన్నాను/ )
      await expect.poll(starts).toBeGreaterThan(lastRecognitionStart)
      await expect(page.locator('.citizen-mic-indicator')).toHaveAttribute('data-listening', 'true')
      await expect(page.locator('.conversation-status')).toContainText('మిగిలిన అంకెలు చెప్పండి.')
      // Consume the restarted recognizer as well. Otherwise the next question
      // sees this PIN restart as its own start and sends a transcript too early.
      lastRecognitionStart = await starts()
      await page.evaluate(() => (window as MockSpeechWindow).__incomeDemoSpeech.emit('0 5 8'))
    } else if (prompt === 'రేషన్ కార్డు నంబర్ ఏమిటి?') {
      await page.evaluate(() => (window as MockSpeechWindow).__incomeDemoSpeech.emit('మూడు ఐదులు 123'))
      await expect(page.locator('.conversation-status')).toContainText('12లో 6 అంకెలు')
      await page.evaluate(() => (window as MockSpeechWindow).__incomeDemoSpeech.silence?.('end'))
      await expect(page.locator('html')).toHaveAttribute('data-last-question-speech', /12లో 6 అంకెలు విన్నాను/)
      await expect.poll(starts).toBeGreaterThan(lastRecognitionStart)
      lastRecognitionStart = await starts()
      await expect(page.locator('.citizen-mic-indicator')).toHaveAttribute('data-listening', 'true')
      await page.evaluate(() => (window as MockSpeechWindow).__incomeDemoSpeech.emit('456789'))
    } else if (prompt === 'పుట్టిన తేదీ ఏమిటి?') {
      // Explicitly type just this answer while retaining voice mode.
      await page.getByRole('button', { name: 'ఈ సమాధానాన్ని టైప్ చేయండి' }).click()
      await page.locator('#conversation-answer').fill(answer)
      await page.getByRole('button', { name: 'కొనసాగించండి', exact: true }).click()
    } else {
      await page.evaluate((transcript) => (window as MockSpeechWindow).__incomeDemoSpeech.emit(transcript), answer)
    }
    await expect.poll(async () => {
      const current = page.locator('.current-question h2')
      return await current.count() === 0 || (await current.innerText()) !== prompt
    }, { message: `Voice journey must advance after answering: ${prompt}` }).toBe(true)
  }
  await expect(page.getByRole('heading', { name: 'మీ సమాధానాలను పరిశీలించండి' })).toBeVisible()
  await expect(page.getByLabel('వార్షిక ఆదాయం అంకెలలో')).toHaveValue('85000')
  await expect(page.getByLabel('పిన్ కోడ్', { exact: true })).toHaveValue('500058')
  await expect(page.getByLabel('రేషన్ కార్డు నంబర్', { exact: true })).toHaveValue('555123456789')
  await expect(page.getByLabel('వార్షిక ఆదాయం అక్షరాలలో')).toHaveValue('ఎనభై ఐదు వేల రూపాయలు')
  if (existsSync(sourcePdf)) await confirmAndDownload(page, 'te-IN')
  else await downloadAnswerCopy(page, true)
})

test('income validation rejects invalid currency and checks overflow when PDF is available', async ({ page }) => {
  test.setTimeout(180_000)
  await enterDemo(page, 'en-US', existsSync(sourcePdf) ? 'ok' : 'unavailable')
  await page.getByRole('button', { name: 'Type answers' }).click()
  await page.getByRole('button', { name: 'Skip optional question' }).click()
  await page.getByRole('button', { name: 'Skip optional question' }).click()

  for (let count = 0; count < 40; count++) {
    const question = page.locator('.current-question h2')
    if (!await question.count()) break
    const prompt = (await question.innerText()).toLowerCase()
    if (prompt === 'is there income from land or buildings?') {
      await page.getByRole('group', { name: 'Your answer', exact: true }).getByRole('radio', { name: 'Yes' }).check()
      await page.getByRole('button', { name: 'Continue' }).click()
      continue
    }
    if (prompt.includes('income from land or buildings')) {
      await page.getByLabel('Your answer').fill('1.2')
      await page.getByRole('button', { name: 'Continue' }).click()
      await expect(page.locator('.conversation-status')).toContainText('could not reliably understand that amount')
      await expect(page.locator('.current-question h2')).toContainText('income from land or buildings')
      await page.getByLabel('Your answer').fill('0')
      await page.getByRole('button', { name: 'Continue' }).click()
      continue
    }
    const answer = answerForPrompt(prompt, 'zero')
    if (answer === null) throw new Error(`Missing fictional answer for question: ${prompt}`)
    const choices = page.getByRole('group', { name: 'Your answer', exact: true })
    if (await choices.count()) await choices.getByRole('radio', { name: new RegExp(`^${answer}$`, 'i') }).check()
    else await page.getByLabel('Your answer').fill(answer)
    await page.getByRole('button', { name: 'Continue' }).click()
  }
  await expect(page.getByRole('heading', { name: 'Review your answers' })).toBeVisible()
  if (!existsSync(sourcePdf)) return
  await page.getByLabel('Declaring parent name').fill('Fictional applicant '.repeat(30))
  await page.getByRole('button', { name: 'Confirm reviewed fictional answers' }).click()
  const output = page.getByRole('region', { name: 'Your income certificate draft' })
  await expect(output.getByRole('checkbox')).toHaveCount(0)
  await output.getByRole('button', { name: 'Generate PDF' }).click()
  await expect(output.getByRole('alert')).toContainText('exceeds the mapped area')
  await expect(output.getByRole('link', { name: 'Download PDF' })).toHaveCount(0)
})

test('citizen Telugu questions and choices are readable without an original PDF', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await enterPublicDemo(page, 'te-IN', 'unavailable')
  await page.getByRole('button', { name: 'సమాధానాలను టైప్ చేయండి' }).click()
  const question = page.locator('.current-question h2')
  await expect(question).toHaveText('మీ లింగం ఏమిటి?')
  await expect(page.getByRole('radio', { name: 'మహిళ' })).toBeVisible()
  await expect(page.getByRole('radio', { name: 'పురుషుడు' })).toBeVisible()
  await page.getByRole('radio', { name: 'మహిళ' }).check()
  await page.getByRole('button', { name: 'కొనసాగించండి', exact: true }).click()
  await expect(question).toHaveText('పుట్టిన తేదీ ఏమిటి?')
  await expect(page.locator('#conversation-answer-help')).toContainText('DD-MM-YYYY')
  await page.locator('#conversation-answer').fill('ఆగస్టు ఐదు పంతొమ్మిది వందల తొంభై')
  await page.getByRole('button', { name: 'కొనసాగించండి', exact: true }).click()
  await expect(question).not.toHaveText('పుట్టిన తేదీ ఏమిటి?')
})

test('ration card sample goes through actual OCR and reviewed address values to voice', async ({ page }) => {
  test.setTimeout(240_000)
  await page.setViewportSize({ width: 390, height: 844 })
  await enterPublicDemo(page, 'en-US', 'unavailable')
  await page.getByRole('button', { name: 'Scan supporting document' }).click()
  await expect(page.getByRole('heading', { name: 'Scan a supporting document' })).toBeVisible()
  await expect(page.locator('.public-document-primary-sample')).toHaveCount(0)
  await page.getByText('Download sample images', { exact: true }).click()
  for (const side of ['front', 'back']) {
    const downloaded = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Download ' + side + ' sample' }).click()
    const sample = await downloaded
    const file = await sample.path()
    if (!file) throw new Error('Missing sample download.')
    const chooserPromise = page.waitForEvent('filechooser')
    await page.getByRole('button', { name: 'Choose ' + side + ' image' }).click()
    const chooser = await chooserPromise
    await chooser.setFiles({ name: 'ration-card-' + side + '.png', mimeType: 'image/png', buffer: await (await import('node:fs/promises')).readFile(file) })
    await expect(page.getByText('Photo ready', { exact: true })).toHaveCount(side === 'front' ? 1 : 2)
  }
  await expect(page.getByRole('img', { name: 'Front side', exact: true })).toBeVisible()
  await expect(page.getByRole('img', { name: 'Back side', exact: true })).toBeVisible()
  await page.getByLabel('Front side — Rotate image').selectOption('90')
  await expect(page.getByLabel('Back side — Rotate image')).toHaveValue('0')
  await page.getByLabel('Front side — Rotate image').selectOption('0')
  await page.getByRole('radio', { name: /The parent/ }).check()
  await page.getByRole('button', { name: 'Extract and review fields' }).click()
  await expect(page.getByRole('heading', { name: 'Review extracted information' })).toBeVisible({ timeout: 180_000 })
  const fields = page.locator('.public-document-field-group')
  await expect(fields).toHaveCount(7)
  const family = page.getByRole('checkbox', { name: /I confirm this person/ })
  await expect(family).not.toBeChecked()
  await family.check()
  await expect(fields.filter({ hasText: 'House number' }).locator('input:not([type=checkbox]):not([type=radio])')).toHaveValue('17')
  await expect(fields.filter({ hasText: 'District' }).locator('input:not([type=checkbox]):not([type=radio])')).toHaveValue('Hyderabad')
  await expect(fields.filter({ hasText: 'PIN code' }).locator('input:not([type=checkbox]):not([type=radio])')).toHaveValue('500058')
  await page.getByRole('button', { name: 'Confirm details and continue by voice' }).click()
  await expect(page.locator('.current-question h2')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible()
})

test('Telugu service screen presents two-sided ration card sample and extracts seven fields', async ({ page }) => {
  test.setTimeout(240_000)
  await page.setViewportSize({ width: 390, height: 844 })
  await enterPublicDemo(page, 'te-IN', 'unavailable')
  await page.getByRole('button', { name: 'సహాయక పత్రాన్ని స్కాన్ చేయండి' }).click()
  await expect(page.getByRole('heading', { name: 'సహాయక పత్రాన్ని స్కాన్ చేయండి' })).toBeVisible()
  await expect(page.locator('.public-document-primary-sample')).toHaveCount(0)
  const guide = page.locator('.public-document-card-guide')
  await expect(guide.getByRole('heading', { name: 'ఈ రకమైన రేషన్ కార్డును స్కాన్ చేయండి' })).toBeVisible()
  await expect(guide.getByRole('img')).toBeVisible()
  await expect.poll(() => guide.getByRole('img').evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0)
  await expect(page.locator('.public-document-preview img')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'వివరాలను వెలికితీసి సమీక్షించండి' })).toBeDisabled()
  await page.getByRole('button', { name: 'నమూనా తెరవండి' }).click()
  await expect(page.locator('.public-document-preview img')).toHaveCount(2)
  await page.getByRole('radio', { name: /తండ్రి లేదా తల్లిది/ }).check()
  await page.getByRole('button', { name: 'వివరాలను వెలికితీసి సమీక్షించండి' }).click()
  await expect(page.getByRole('heading', { name: 'వెలికితీసిన వివరాలను సమీక్షించండి' })).toBeVisible({ timeout: 180_000 })
  const fields = page.locator('.public-document-field-group')
  await expect(fields).toHaveCount(7)
  await expect(fields.filter({ hasText: 'ఇంటి నంబర్' }).locator('input:not([type=checkbox]):not([type=radio])')).toHaveValue('17')
  await expect(fields.filter({ hasText: 'జిల్లా' }).locator('input:not([type=checkbox]):not([type=radio])')).toHaveValue('Hyderabad')
  await expect(fields.filter({ hasText: 'పిన్ కోడ్' }).locator('input:not([type=checkbox]):not([type=radio])')).toHaveValue('500058')
  await page.getByRole('button', { name: 'వివరాలు నిర్ధారించి మాట్లాడి కొనసాగించండి' }).click()
  await expect(page.getByRole('button', { name: 'పాజ్ చేయండి' })).toBeVisible()
})

test('hosted original PDF rejects missing and wrong assets, then retries without losing answers', async ({ page }) => {
  test.setTimeout(180_000)
  test.skip(process.env.VITE_TELANGANA_USE_HOSTED_FORM !== 'true' || !existsSync(sourcePdf),
    'Run this release check with the hosted-template flag and verified source PDF.')
  await page.setViewportSize({ width: 390, height: 844 })
  const hostedPath = '**/forms/approved/telangana-income.pdf'
  await page.route(hostedPath, (route) => route.fulfill({ status: 404, body: 'Not found' }))
  await enterPublicDemo(page, 'en-US', 'unavailable')
  await page.getByRole('button', { name: 'Type answers' }).click()
  await completeTextQuestions(page)
  await page.getByRole('button', { name: 'Confirm reviewed fictional answers' }).click()
  const output = page.locator('.income-demo-output')
  await output.getByRole('button', { name: 'Generate PDF' }).click()
  await expect(output.getByRole('alert')).toContainText('original form could not be loaded or verified')
  await expect(output.getByRole('link', { name: 'Download PDF' })).toHaveCount(0)
  await expect(output.locator('input[type=file]')).toHaveCount(0)
  await page.unroute(hostedPath)
  await page.route(hostedPath, (route) => route.fulfill({ contentType: 'application/pdf', body: 'wrong PDF' }))
  await output.getByRole('button', { name: 'Retry PDF generation' }).click()
  await expect(output.getByRole('alert')).toContainText('original form could not be loaded or verified')
  await expect(output.getByRole('link', { name: 'Download PDF' })).toHaveCount(0)
  await page.unroute(hostedPath)
  await page.route(hostedPath, (route) => route.fulfill({ contentType: 'application/pdf', path: sourcePdf }))
  await output.getByRole('button', { name: 'Retry PDF generation' }).click()
  await expect(output.getByText(/Watermarked demonstration PDF is ready/)).toBeVisible({ timeout: 30_000 })
  await expect(output.locator('iframe, embed, object')).toHaveCount(0)
  const downloadLink = output.getByRole('link', { name: 'Download PDF' })
  const filename = 'Telangana-Income-Certificate-DEMONSTRATION-DRAFT-NOT-FOR-SUBMISSION.pdf'
  await expect(downloadLink).toHaveAttribute('download', filename)
  const [download] = await Promise.all([page.waitForEvent('download'), downloadLink.click()])
  expect(download.suggestedFilename()).toBe(filename)
  const pdf = await PDFDocument.load(await (await import('node:fs/promises')).readFile((await download.path())!))
  expect(pdf.getPageCount()).toBe(1)
  expect(pdf.getPage(0).getSize()).toEqual({ width: 612, height: 792 })
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const bytes = await (await import('node:fs/promises')).readFile((await download.path())!)
  const parsed = await getDocument({ data: new Uint8Array(bytes), useSystemFonts: true }).promise
  const items = (await (await parsed.getPage(1)).getTextContent()).items.map((item) => 'str' in item ? item.str : '')
  expect(items).toContain('85,000')
  expect(items).toContain('Fictional declaring parent')
  expect(items).toContain('DEMONSTRATION DRAFT — NOT FOR SUBMISSION')
})

test('camera-like back-side image reads separate address columns and a spaced house number', async ({ page }) => {
  test.setTimeout(180_000)
  await page.setViewportSize({ width: 390, height: 844 })
  await enterPublicDemo(page, 'en-US', 'unavailable')
  await page.getByRole('button', { name: 'Scan supporting document' }).click()
  // Fictional holdout; no owner images or personal identifiers are stored.
  const data = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 1500; canvas.height = 920
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#19232b'; ctx.fillRect(0, 0, 1500, 920)
    ctx.fillStyle = '#fff8e9'; ctx.fillRect(210, 130, 1080, 660)
    ctx.strokeStyle = '#17664d'; ctx.lineWidth = 9; ctx.strokeRect(220, 140, 1060, 640)
    ctx.fillStyle = '#193529'; ctx.font = 'bold 26px Arial'; ctx.fillText('PRACTICE ADDRESS — NOT AN ID', 250, 190)
    ctx.fillStyle = '#171717'; ctx.font = 'bold 34px Arial'
    const rows = [['Village', 'Example Town'], ['Mandal', 'Example Region'], ['District', 'Example District'], ['Residential Address', 'H.NO - 2 - 90,'], ['', 'Example Town,'], ['', 'Example District, 500058']]
    rows.forEach(([label, value], index) => {
      const y = 260 + index * 74
      if (label) { ctx.fillText(label, 250, y); ctx.fillText(':', 615, y) }
      ctx.fillText(value!, 650, y)
    })
    // A separate high-contrast non-text decoration to exercise segmentation.
    ctx.fillStyle = '#333'; ctx.fillRect(1170, 205, 45, 45); ctx.fillRect(1230, 250, 24, 24)
    return canvas.toDataURL('image/png').split(',')[1]!
  })
  const chooserPromise = page.waitForEvent('filechooser')
  await page.getByRole('button', { name: 'Choose back image' }).click()
  await (await chooserPromise).setFiles({ name: 'practice-back.png', mimeType: 'image/png', buffer: Buffer.from(data, 'base64') })
  await page.getByRole('radio', { name: /The parent/ }).check()
  await page.getByRole('button', { name: 'Extract and review fields' }).click()
  await expect(page.getByRole('heading', { name: 'Review extracted information' })).toBeVisible({ timeout: 150_000 })
  const fields = page.locator('.public-document-field-group')
  const expected = [['Ward or village', 'Example Town'], ['Mandal', 'Example Region'], ['District', 'Example District'], ['House number', '2-90'], ['PIN code', '500058']]
  for (const [label, value] of expected) {
    const group = fields.filter({ has: page.locator('legend', { hasText: new RegExp('^' + label + '$', 'i') }) })
    await expect(group.locator('input:not([type=checkbox]):not([type=radio])')).toHaveValue(value!)
  }
})
