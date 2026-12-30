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
    emit: (transcript: string) => void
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
  if (prompt === "what gender should be entered?") return "Woman"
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
  if (prompt.includes('form does not establish whose gender')) return 'Woman'
  if (prompt.includes('date of birth')) return '14-02-1992'
  if (prompt.includes('locality')) return 'Fictional locality'
  if (prompt.includes('district')) return 'Fictional district'
  if (prompt.includes('pin code')) return '123456'
  if (prompt.includes('name of the parent making the declaration')) return 'Fictional declaring parent'
  if (prompt.includes('name of the person named as the beneficiary')) return 'Fictional beneficiary'
  if (prompt.includes('mandal')) return 'Fictional mandal'
  if (prompt.includes('ward or village')) return 'Fictional village'
  if (prompt.includes('house number')) return '12-3'
  if (prompt.includes('ration card number')) return 'TEST-000'
  if (prompt.includes('pink or white')) return 'Pink'
  if (prompt.includes('certificate needed for')) return 'Fictional evaluation'
  if (prompt.includes('land or buildings? answer yes or no')) return scenario === 'all-positive' ? 'yes' : 'no'
  if (prompt.includes('income from land or buildings')) return '20000'
  if (prompt.includes('annual income from a business? answer yes or no')) return scenario === 'all-positive' ? 'yes' : 'no'
  if (prompt.includes('kind of business')) return 'Fictional grocery shop'
  if (prompt.includes('annual business income')) return '15000'
  if (prompt.includes('combined salary income in the printed category? answer yes or no')) return scenario === 'all-positive' ? 'yes' : 'no'
  if (prompt.includes('combined annual salary income')) return '30000'
  if (prompt.includes('daily-wage work? answer yes or no')) return scenario === 'all-positive' ? 'yes' : 'no'
  if (prompt.includes('what daily-wage work')) return 'Fictional farm work'
  if (prompt.includes('annual income from daily-wage work')) return '15000'
  if (prompt.includes('another source? answer yes or no')) return scenario === 'all-positive' ? 'yes' : 'no'
  if (prompt.includes('source of this other income')) return 'Fictional tailoring'
  if (prompt.includes('annual income from other sources')) return '5000'
  return null
}

function teluguAnswerForPrompt(prompt: string, scenario: 'all-positive' | 'zero' = 'all-positive'): string | null {
  if (prompt === "తండ్రి లేదా తల్లి పేరు ఏమిటి?") return "Fictional declaring parent"
  if (prompt === "ఈ ధ్రువపత్రం అవసరమైన వ్యక్తి పేరు ఏమిటి?") return "Fictional beneficiary"
  if (prompt === "లింగం ఏమిటి?") return "మహిళ"
  if (prompt === "పుట్టిన తేదీ ఏమిటి?") return "ఆగస్టు ఐదు పంతొమ్మిది వందల తొంభై"
  if (prompt === "తండ్రి లేదా తల్లి నివసించే ప్రాంతం లేదా దగ్గరలోని గుర్తింపు స్థలం ఏమిటి?") return "Fictional locality"
  if (prompt === "తండ్రి లేదా తల్లి ఏ జిల్లాలో నివసిస్తున్నారు?") return "Fictional district"
  if (prompt === "పిన్ కోడ్ ఏమిటి?") return "123456"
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
  if (prompt.includes('లింగ వివరము')) return 'మహిళ'
  if (prompt.includes('పుట్టిన తే')) return '14-02-1992'
  if (prompt.includes('లబ్ధిదారుగా పేర్కొన్న')) return 'Fictional beneficiary'
  if (prompt.includes('తండ్రి లేదా తల్లి పేరు')) return 'Fictional declaring parent'
  if (prompt.includes('ప్రాంతం') || prompt.includes('గుర్తింపు స్థలం')) return 'Fictional locality'
  if (prompt.includes('జిల్లా')) return 'Fictional district'
  if (prompt.includes('పిన్ కోడ్')) return '123456'
  if (prompt.includes('మండలం')) return 'Fictional mandal'
  if (prompt.includes('వార్డు లేదా గ్రామం')) return 'Fictional village'
  if (prompt.includes('ఇంటి నంబర్')) return '12-3'
  if (prompt.includes('రేషన్ కార్డు నంబర్')) return 'TEST-000'
  if (prompt.includes('గులాబీ') || prompt.includes('పింక్') || prompt.includes('తెలుపు కార్డు')) return 'గులాబీ'
  if (prompt.includes('ధ్రువపత్రం') && prompt.includes('ప్రయోజనం')) return 'Fictional evaluation'
  if (prompt.includes('అవును లేదా కాదు')) return scenario === 'all-positive' ? 'అవును' : 'కాదు'
  if (prompt.includes('ఏ వ్యాపారం')) return 'Fictional grocery shop'
  if (prompt.includes('ఏ రోజు కూలి పని')) return 'Fictional farm work'
  if (prompt.includes('ఇతర ఆదాయానికి మూలం')) return 'Fictional tailoring'
  if (prompt.includes('ఇతర వనరుల నుండి వార్షిక ఆదాయం')) return '5000'
  if (prompt.includes('భూమి లేదా భవనాల నుండి వార్షిక ఆదాయం')) return '20000'
  if (prompt.includes('వ్యాపారం ద్వారా వార్షిక ఆదాయం')) return '15000'
  if (prompt.includes('కలిపిన') && prompt.includes('జీతం ఆదాయం')) return '30000'
  if (prompt.includes('రోజువారీ కూలి పని ద్వారా వార్షిక ఆదాయం')) return '15000'
  if (prompt.includes('ఇతర వనరు ద్వారా వార్షిక ఆదాయం')) return '5000'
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

async function confirmAndDownload(page: Page, language: 'en-US' | 'te-IN' = 'en-US'): Promise<string[]> {
  const telugu = language === 'te-IN'
  await page.getByRole('button', { name: telugu ? 'సమీక్షించిన కల్పిత సమాధానాలను నిర్ధారించండి' : 'Confirm reviewed fictional answers' }).click()
  const output = page.getByRole('region', { name: telugu ? 'వాటర్‌మార్క్ అసలు ఫారమ్ నమూనా' : 'Watermarked original-form demonstration' })
  await expect(output).toBeVisible()
  await expect(page.locator('.session-metrics')).toHaveCount(0)
  await expect(page.getByLabel(telugu ? 'అసలు తెలంగాణ PDF‌ను ఎంచుకోండి' : 'Select the original Telangana PDF')).toHaveCount(0)
  await expect(output).toContainText(telugu ? 'రేషన్ కార్డు రకం' : 'Ration card type')
  await expect(output).toContainText(telugu ? 'ఇతర ఆదాయ వనరు వివరాలు' : 'Other income source description')
  await output.getByRole('checkbox').check()
  await output.getByRole('button', { name: telugu ? 'వాటర్‌మార్క్ నమూనా PDF సృష్టించండి' : 'Generate watermarked demonstration PDF' }).click()
  const sourceInput = page.getByLabel(telugu ? 'అసలు తెలంగాణ PDF‌ను ఎంచుకోండి' : 'Select the original Telangana PDF')
  await expect.poll(async () => await sourceInput.count() || await output.getByRole('link', { name: telugu ? 'PDF డౌన్‌లోడ్ చేయండి' : 'Download PDF' }).count(), { timeout: 30_000 }).toBeGreaterThan(0)
  if (await sourceInput.count()) {
    await sourceInput.setInputFiles(join(process.cwd(), 'tests', 'fixtures', 'synthetic-application.pdf'))
    await expect(output).toContainText(telugu ? 'ఎంచుకున్న PDF ఆశించిన అసలు ఫారమ్ కాదు' : 'The selected PDF is not the expected original form.')
    await expect(output.getByRole('button', { name: telugu ? 'వాటర్‌మార్క్ నమూనా PDF సృష్టించండి' : 'Generate watermarked demonstration PDF' })).toBeDisabled()
    await sourceInput.setInputFiles(sourcePdf)
    await expect(output).toContainText(telugu ? 'అసలు మూలాన్ని ఈ బ్రౌజర్‌లో ధృవీకరించాం' : 'Original source verified in this browser.')
    await output.getByRole('button', { name: telugu ? 'వాటర్‌మార్క్ నమూనా PDF సృష్టించండి' : 'Generate watermarked demonstration PDF' }).click()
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

test('OCR-assisted journey associates a fictional document with the declaring parent and generates the clean original PDF', async ({ page }) => {
  test.setTimeout(300_000)
  test.skip(!existsSync(sourcePdf), 'The verified local Telangana source PDF is not included in CI.')
  await page.setViewportSize({ width: 390, height: 844 })
  await enterPublicDemo(page)
  await page.getByRole('button', { name: 'Scan supporting document' }).click()
  await expect(page.getByRole('heading', { name: 'Scan or upload a sample document' })).toBeVisible()
  await expect(page.locator('.public-document-primary-sample')).not.toBeVisible()
  await expect(page.locator('details.public-ocr-diagnostics')).not.toHaveAttribute('open')
  await expect(page.locator('.public-document-active-languages')).toHaveCount(0)
  await page.getByText('Demonstration / testing cards').click()
  await page.locator('.public-document-primary-sample').getByRole('button', { name: 'Use this sample' }).click()
  const extract = page.getByRole('button', { name: 'Extract and review fields' })
  await expect(extract).toBeDisabled()
  await page.getByRole('radio', { name: /The parent/ }).check()
  await page.getByRole('radio', { name: 'Fictional practice information card' }).check()
  await extract.click()
  await expect(page.getByRole('heading', { name: 'Review extracted information' })).toBeVisible({ timeout: 240_000 })
  await expect.poll(() => page.getByRole('heading', { name: 'Review extracted information' }).evaluate((element) => element.getBoundingClientRect().top)).toBeLessThan(844)
  await page.getByRole('button', { name: 'Accept reviewed information and continue' }).click()
  await expect(page.locator('.current-question h2')).toBeVisible()
  await expect.poll(() => page.locator('.current-question h2').evaluate((element) => element.getBoundingClientRect().top)).toBeLessThan(844)
  expect((await page.locator('.current-question h2').innerText()).toLowerCase()).not.toContain('gender')
  expect((await page.locator('.current-question h2').innerText()).toLowerCase()).not.toContain('date of birth')

  await completeTextQuestions(page)
  await expect(page.getByLabel('Declaring parent name')).toHaveValue('Fictional declaring parent')
  await expect(page.getByLabel('Named beneficiary name')).toHaveValue('Fictional beneficiary')
  await expect(page.getByLabel('Annual income in figures')).toHaveValue('85000')
  await expect(page.getByLabel('Annual income in words')).toHaveValue('ఎనభై ఐదు వేల రూపాయలు')
  await expect(page.getByLabel('Calculated total of income categories')).toHaveValue('85000')
  await expect(page.getByText(/Names are asked separately and are never inferred from OCR/)).toBeVisible()
  const items = await confirmAndDownload(page)
  expect(items).toContain('85,000')
  expect(items).toContain('Fictional declaring parent')
  expect(items).toContain('Fictional beneficiary')
})

test('beneficiary document OCR is not assigned to the declaring parent', async ({ page }) => {
  test.setTimeout(300_000)
  test.skip(!existsSync(sourcePdf), 'The verified local Telangana source PDF is not included in CI.')
  await enterDemo(page)
  await page.getByRole('button', { name: 'Scan supporting document' }).click()
  await page.getByText('Demonstration / testing cards').click()
  await page.locator('.public-document-primary-sample').getByRole('button', { name: 'Use this sample' }).click()
  await page.getByRole('radio', { name: /The person the certificate is for/ }).check()
  await page.getByRole('radio', { name: 'Fictional practice information card' }).check()
  await page.getByRole('button', { name: 'Extract and review fields' }).click()
  await expect(page.getByRole('heading', { name: 'Review extracted information' })).toBeVisible({ timeout: 240_000 })
  await expect(page.locator('p.public-document-status')).toContainText('Text found, but no supported details matched.')
  await page.getByRole('button', { name: 'Continue without document' }).click()
  await expect(page.locator('.current-question h2')).toContainText('gender')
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
  const output = page.getByRole('region', { name: 'Watermarked original-form demonstration' })
  await output.getByRole('checkbox').check()
  await output.getByRole('button', { name: 'Generate watermarked demonstration PDF' }).click()
  await expect(output.getByRole('alert')).toContainText('exceeds the mapped area')
  await expect(output.getByRole('button', { name: 'Retry PDF generation' })).toBeVisible()
  await expect(output.getByRole('link', { name: 'Download PDF' })).toHaveCount(0)

  await page.getByRole('button', { name: 'Edit answer' }).click()
  await page.getByLabel('Declaring parent name').fill('Fictional applicant')
  await page.getByRole('button', { name: 'Confirm reviewed fictional answers' }).click()
  await output.getByRole('checkbox').check()
  await output.getByRole('button', { name: 'Generate watermarked demonstration PDF' }).click()
  await expect(output.locator('iframe')).toHaveAttribute('src', /^blob:/, { timeout: 30_000 })
  const frame = await output.locator('iframe').boundingBox()
  expect(frame).not.toBeNull()
  expect(frame!.x).toBeGreaterThanOrEqual(0)
  expect(frame!.x + frame!.width).toBeLessThanOrEqual(390)
  await expect(output.getByRole('link', { name: 'Open PDF' })).toHaveAttribute('href', /^blob:/)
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
  test.skip(!existsSync(sourcePdf), 'The verified local Telangana source PDF is not included in CI.')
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
      emit: (transcript) => {
        const recognition = (window as MockSpeechWindow & { __activeRecognition?: RecognitionMock }).__activeRecognition
        const result = Object.assign([{ transcript }], { isFinal: true })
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
    await page.evaluate((transcript) => (window as MockSpeechWindow).__incomeDemoSpeech.emit(transcript), answer)
    await expect.poll(async () => {
      const current = page.locator('.current-question h2')
      return await current.count() === 0 || (await current.innerText()).toLowerCase() !== prompt
    }).toBe(true)
  }
  await expect(page.getByRole('heading', { name: 'Review your answers' })).toBeVisible()
  await expect(page.getByLabel('Annual income in figures')).toHaveValue('0')
  await confirmAndDownload(page)
})

test('Telugu voice-only journey uses localized answers and retains the watermarked original PDF', async ({ page }) => {
  test.setTimeout(180_000)
  test.skip(!existsSync(sourcePdf), 'The verified local Telangana source PDF is not included in CI.')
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
      emit: (transcript) => {
        const recognition = (window as MockSpeechWindow & { __activeRecognition?: RecognitionMock }).__activeRecognition
        const result = Object.assign([{ transcript }], { isFinal: true })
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

  await enterDemo(page, 'te-IN')
  await page.getByRole('button', { name: 'వాయిస్ సంభాషణ ప్రారంభించండి' }).click()
  await expect(page.locator('.current-question h2')).toHaveAttribute('lang', 'te-IN')
  await expect(page.locator('.current-question h2')).toHaveText('లింగం ఏమిటి?')
  await expect(page.getByRole('radio', { name: 'మహిళ' })).toBeVisible()
  await expect(page.getByRole('radio', { name: 'పురుషుడు' })).toBeVisible()
  for (let count = 0; count < 40; count++) {
    const question = page.locator('.current-question h2')
    if (!await question.count()) break
    const prompt = await question.innerText()
    const answer = teluguAnswerForPrompt(prompt)
    if (answer === null) throw new Error(`Missing fictional Telugu voice answer for question: ${prompt}`)
    await expect.poll(() => page.evaluate(() => (window as MockSpeechWindow).__incomeDemoSpeech.recognitionStarts), { timeout: 15_000 }).toBeGreaterThan(count)
    await expect.poll(() => page.locator('html').getAttribute('data-recognition-language')).toBe('te-IN')
    const spoken = await page.locator('html').getAttribute('data-last-question-speech')
    expect(spoken).not.toMatch(/DD-MM-YYYY|ప్రకటన చేసే|కల్పిత విలువ/)
    if (count === 0) expect(spoken).toContain('నమస్కారం')
    else expect(spoken).not.toContain('నమస్కారం')
    await page.evaluate((transcript) => (window as MockSpeechWindow).__incomeDemoSpeech.emit(transcript), answer)
    await expect.poll(async () => {
      const current = page.locator('.current-question h2')
      return await current.count() === 0 || (await current.innerText()) !== prompt
    }).toBe(true)
  }
  await expect(page.getByRole('heading', { name: 'మీ సమాధానాలను పరిశీలించండి' })).toBeVisible()
  await expect(page.getByLabel('వార్షిక ఆదాయం అంకెలలో')).toHaveValue('85000')
  await expect(page.getByLabel('వార్షిక ఆదాయం అక్షరాలలో')).toHaveValue('ఎనభై ఐదు వేల రూపాయలు')
  await confirmAndDownload(page, 'te-IN')
})

test('income validation rejects invalid currency and PDF generation refuses overflowing text', async ({ page }) => {
  test.setTimeout(180_000)
  test.skip(!existsSync(sourcePdf), 'The verified local Telangana source PDF is not included in CI.')
  await enterDemo(page)
  await page.getByRole('button', { name: 'Type answers' }).click()
  await page.getByRole('button', { name: 'Skip optional question' }).click()
  await page.getByRole('button', { name: 'Skip optional question' }).click()

  for (let count = 0; count < 40; count++) {
    const question = page.locator('.current-question h2')
    if (!await question.count()) break
    const prompt = (await question.innerText()).toLowerCase()
    if (prompt.includes('land or buildings? answer yes or no')) {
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
  await page.getByLabel('Declaring parent name').fill('Fictional applicant '.repeat(30))
  await page.getByRole('button', { name: 'Confirm reviewed fictional answers' }).click()
  const output = page.getByRole('region', { name: 'Watermarked original-form demonstration' })
  await output.getByRole('checkbox').check()
  await output.getByRole('button', { name: 'Generate watermarked demonstration PDF' }).click()
  await expect(output.getByRole('alert')).toContainText('exceeds the mapped area')
  await expect(output.getByRole('link', { name: 'Download PDF' })).toHaveCount(0)
})

test('citizen Telugu questions and choices are readable without an original PDF', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await enterPublicDemo(page, 'te-IN', 'unavailable')
  await page.getByRole('button', { name: 'సమాధానాలను టైప్ చేయండి' }).click()
  const question = page.locator('.current-question h2')
  await expect(question).toHaveText('లింగం ఏమిటి?')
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
