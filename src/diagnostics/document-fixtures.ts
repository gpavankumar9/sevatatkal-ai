export type DocumentFixtureId = 'ration-card-sample' | 'ration-card-front' | 'ration-card-back' | 'english-card' | 'telugu-card' | 'hindi-card' | 'address-proof' | 'low-quality-rotated' | 'holdout-compact' | 'holdout-telugu-rotated'

export type EvaluationField = 'name' | 'dateOfBirth' | 'gender' | 'houseNumber' | 'district' | 'pinCode'

type FixtureLine = { text: string; script: 'latin' | 'telugu' | 'devanagari'; column?: 'left' | 'right' }

export interface DocumentFixture {
  id: DocumentFixtureId
  title: string
  lines: FixtureLine[]
  languages: ('eng' | 'hin' | 'tel')[]
  width: number
  height: number
  lowQuality?: boolean
  sourceRotation: 0 | 90
  recommendedRotation?: 0 | 90 | 180 | 270
  groundTruth?: Partial<Record<EvaluationField, string>>
  evaluationOnly?: boolean
  fontSize?: number
  layout?: 'single-column' | 'two-column'
  lighting?: 'flat' | 'uneven'
  nameRegion?: { left: number; top: number; width: number; height: number }
}

const rationCardSample: DocumentFixture = {
  id: 'ration-card-sample',
  title: 'Ration card demonstration sample',
  languages: ['eng'],
  width: 1600,
  height: 1000,
  sourceRotation: 0,
  groundTruth: { name: 'Meera Example', houseNumber: '17', district: 'Hyderabad', pinCode: '500058' },
  lines: [
    { text: 'DEMONSTRATION ONLY — NOT A GOVERNMENT DOCUMENT', script: 'latin' },
    { text: 'RATION CARD — SAMPLE', script: 'latin' },
    { text: 'Full name: Meera Example', script: 'latin' },
    { text: 'House number: 17', script: 'latin' },
    { text: 'District: Hyderabad', script: 'latin' },
    { text: 'PIN code: 500058', script: 'latin' },
    { text: 'Household member details omitted', script: 'latin' },
  ],
}

const rationCardFront: DocumentFixture = {
  id: 'ration-card-front', title: 'Sample ration card — front', languages: ['eng'],
  width: 1600, height: 850, sourceRotation: 0, fontSize: 54,
  lines: [
    { text: 'SAMPLE ONLY — NOT A GOVERNMENT ID', script: 'latin' },
    { text: 'Food security card / రేషన్ కార్డు — practice front', script: 'telugu' },
    { text: 'Ration Card No. : 000000000001', script: 'latin' },
    { text: 'Head of the Family : Meera Example', script: 'latin' },
    { text: 'FP Shop No. : 0000000', script: 'latin' },
  ],
}
const rationCardBack: DocumentFixture = {
  id: 'ration-card-back', title: 'Sample ration card — back', languages: ['eng'],
  width: 1600, height: 980, sourceRotation: 0, fontSize: 48,
  lines: [
    { text: 'SAMPLE ONLY — NOT A GOVERNMENT ID', script: 'latin' },
    { text: 'Residential details / చిరునామా — practice back', script: 'telugu' },
    { text: 'Village : Sample Village', script: 'latin' },
    { text: 'Mandal : Sample Mandal', script: 'latin' },
    { text: 'District : Hyderabad', script: 'latin' },
    { text: 'Residential Address : H.NO - 17,', script: 'latin' },
    { text: 'Sample Village, Sample Mandal,', script: 'latin' },
    { text: 'Hyderabad, 500058', script: 'latin' },
  ],
}

export const documentFixtures: readonly DocumentFixture[] = [
  {
    id: 'english-card',
    title: 'English fictional information card',
    languages: ['eng'],
    width: 1600,
    height: 1000,
    sourceRotation: 0,
    nameRegion: { left: 0, top: 24, width: 100, height: 11 },
    groundTruth: { name: 'Meera Example', dateOfBirth: '14/02/1992', gender: 'Woman', houseNumber: '17', district: 'Demo District', pinCode: '000000' },
    lines: [
      { text: 'FICTIONAL SAMPLE — NOT A GOVERNMENT ID', script: 'latin' },
      { text: 'PRACTICE INFORMATION CARD', script: 'latin' },
      { text: 'Full name: Meera Example', script: 'latin' },
      { text: 'Date of birth: 14/02/1992', script: 'latin' },
      { text: 'Gender: Woman', script: 'latin' },
      { text: 'Address: 17 Fictional Lane, Sample Town', script: 'latin' },
      { text: 'District: Demo District', script: 'latin' },
      { text: 'PIN code: 000000', script: 'latin' },
    ],
  },
  {
    id: 'telugu-card',
    title: 'తెలుగు కల్పిత సమాచారం కార్డు',
    languages: ['eng', 'tel'],
    width: 1600,
    height: 1600,
    sourceRotation: 0,
    nameRegion: { left: 0, top: 15, width: 100, height: 8 },
    groundTruth: { name: 'మీరా ఉదాహరణ', dateOfBirth: '14/02/1992', gender: 'మహిళ', houseNumber: '17', district: 'నమూనా జిల్లా', pinCode: '000000' },
    lines: [
      { text: 'FICTIONAL SAMPLE — NOT A GOVERNMENT ID', script: 'latin' },
      { text: 'PRACTICE INFORMATION CARD', script: 'latin' },
      { text: 'పూర్తి పేరు: మీరా ఉదాహరణ', script: 'telugu' },
      { text: 'Full name: Meera Example', script: 'latin' },
      { text: 'పుట్టిన తేదీ: 14/02/1992', script: 'telugu' },
      { text: 'Date of birth: 14/02/1992', script: 'latin' },
      { text: 'లింగం: మహిళ', script: 'telugu' },
      { text: 'Gender: Woman', script: 'latin' },
      { text: 'చిరునామా: 17 కల్పిత వీధి, నమూనా పట్టణం', script: 'telugu' },
      { text: 'Address: 17 Fictional Street, Sample Town', script: 'latin' },
      { text: 'జిల్లా: నమూనా జిల్లా', script: 'telugu' },
      { text: 'District: Demo District', script: 'latin' },
      { text: 'పిన్ కోడ్: 000000', script: 'telugu' },
      { text: 'PIN code: 000000', script: 'latin' },
    ],
  },
  {
    id: 'hindi-card',
    title: 'हिंदी काल्पनिक जानकारी कार्ड',
    languages: ['eng', 'hin'],
    width: 1600,
    height: 1600,
    sourceRotation: 0,
    nameRegion: { left: 0, top: 15, width: 100, height: 8 },
    groundTruth: { name: 'मीरा उदाहरण', dateOfBirth: '14/02/1992', gender: 'महिला', houseNumber: '17', district: 'नमूना जिला', pinCode: '000000' },
    lines: [
      { text: 'FICTIONAL SAMPLE — NOT A GOVERNMENT ID', script: 'latin' },
      { text: 'PRACTICE INFORMATION CARD', script: 'latin' },
      { text: 'पूरा नाम: मीरा उदाहरण', script: 'devanagari' },
      { text: 'Full name: Meera Example', script: 'latin' },
      { text: 'जन्म तिथि: 14/02/1992', script: 'devanagari' },
      { text: 'Date of birth: 14/02/1992', script: 'latin' },
      { text: 'लिंग: महिला', script: 'devanagari' },
      { text: 'Gender: Woman', script: 'latin' },
      { text: 'पता: 17 काल्पनिक मार्ग, नमूना नगर', script: 'devanagari' },
      { text: 'Address: 17 Fictional Road, Sample Town', script: 'latin' },
      { text: 'जिला: नमूना जिला', script: 'devanagari' },
      { text: 'District: Demo District', script: 'latin' },
      { text: 'पिन कोड: 000000', script: 'devanagari' },
      { text: 'PIN code: 000000', script: 'latin' },
    ],
  },
  {
    id: 'address-proof',
    title: 'Fictional address information sheet',
    languages: ['eng'],
    width: 1600,
    height: 1000,
    sourceRotation: 0,
    groundTruth: { name: 'Ravi Example', houseNumber: '42', district: 'Demo District', pinCode: '000000' },
    lines: [
      { text: 'FICTIONAL SAMPLE — NOT A GOVERNMENT ID', script: 'latin' },
      { text: 'PRACTICE ADDRESS SHEET — NOT PROOF OF RESIDENCE', script: 'latin' },
      { text: 'Full name: Ravi Example', script: 'latin' },
      { text: 'Address: 42 Practice Road, Sample Town', script: 'latin' },
      { text: 'District: Demo District', script: 'latin' },
      { text: 'PIN code: 000000', script: 'latin' },
    ],
  },
  {
    id: 'low-quality-rotated',
    title: 'Low-quality rotated English sample',
    languages: ['eng'],
    width: 680,
    height: 460,
    lowQuality: true,
    sourceRotation: 90,
    recommendedRotation: 270,
    groundTruth: { name: 'Tara Sample', dateOfBirth: '03/11/1988', houseNumber: '9', district: 'Demo District', pinCode: '000000' },
    lines: [
      { text: 'FICTIONAL SAMPLE — NOT A GOVERNMENT ID', script: 'latin' },
      { text: 'PRACTICE INFORMATION CARD', script: 'latin' },
      { text: 'Full name: Tara Sample', script: 'latin' },
      { text: 'Date of birth: 03/11/1988', script: 'latin' },
      { text: 'Address: 9 Example Street, Sample Town', script: 'latin' },
      { text: 'District: Demo District', script: 'latin' },
      { text: 'PIN code: 000000', script: 'latin' },
    ],
  },
  {
    id: 'holdout-compact',
    title: 'Evaluation-only compact two-column sample',
    languages: ['eng'],
    width: 1100,
    height: 820,
    sourceRotation: 0,
    evaluationOnly: true,
    fontSize: 28,
    layout: 'two-column',
    nameRegion: { left: 0, top: 31, width: 52, height: 13 },
    groundTruth: { name: 'Asha Nair', dateOfBirth: '09/08/1987', gender: 'Woman', houseNumber: '63B', district: 'Riverbend District', pinCode: '682001' },
    lines: [
      { text: 'FICTIONAL SAMPLE — NOT A GOVERNMENT ID', script: 'latin' },
      { text: 'COMPACT PRACTICE RECORD', script: 'latin' },
      { text: 'Full name: Asha Nair', script: 'latin', column: 'left' },
      { text: 'Date of birth: 09/08/1987', script: 'latin', column: 'right' },
      { text: 'Gender: Woman', script: 'latin', column: 'left' },
      { text: 'Address: 63B Cypress Walk', script: 'latin', column: 'right' },
      { text: 'District: Riverbend District', script: 'latin', column: 'left' },
      { text: 'PIN code: 682001', script: 'latin', column: 'right' },
    ],
  },
  {
    id: 'holdout-telugu-rotated',
    title: 'Evaluation-only rotated Telugu sample with uneven light',
    languages: ['eng', 'tel'],
    width: 1500,
    height: 1000,
    sourceRotation: 90,
    recommendedRotation: 90,
    evaluationOnly: true,
    fontSize: 34,
    lighting: 'uneven',
    groundTruth: { name: 'కిరణ్ నమూనా', dateOfBirth: '21/06/1990', gender: 'పురుషుడు', houseNumber: '8-4', district: 'సూర్య జిల్లా', pinCode: '500081' },
    lines: [
      { text: 'FICTIONAL SAMPLE — NOT A GOVERNMENT ID', script: 'latin' },
      { text: 'PRACTICE INFORMATION CARD', script: 'latin' },
      { text: 'పూర్తి పేరు: కిరణ్ నమూనా', script: 'telugu' },
      { text: 'పుట్టిన తేదీ: 21/06/1990', script: 'telugu' },
      { text: 'లింగం: పురుషుడు', script: 'telugu' },
      { text: 'చిరునామా: 8-4 కల్పిత రహదారి', script: 'telugu' },
      { text: 'జిల్లా: సూర్య జిల్లా', script: 'telugu' },
      { text: 'పిన్ కోడ్: 500081', script: 'telugu' },
    ],
  },
]

export function getDocumentFixture(id: DocumentFixtureId): DocumentFixture {
  const fixture = id === 'ration-card-sample' ? rationCardSample : id === 'ration-card-front' ? rationCardFront : id === 'ration-card-back' ? rationCardBack : documentFixtures.find((item) => item.id === id)
  if (!fixture) throw new Error(`Unknown fictional document fixture: ${id}`)
  return fixture
}

function fontFor(script: FixtureLine['script']): string {
  if (script === 'telugu') return 'FixtureNotoTelugu'
  if (script === 'devanagari') return 'FixtureNotoDevanagari'
  return 'FixtureNotoLatin'
}

export async function createDocumentFixture(id: DocumentFixtureId): Promise<{ blob: Blob; filename: string; type: string }> {
  const fixture = getDocumentFixture(id)
  await Promise.all([
    document.fonts.load(`${fixture.fontSize ?? 28}px FixtureNotoLatin`),
    document.fonts.load(`${fixture.fontSize ?? 28}px FixtureNotoTelugu`),
    document.fonts.load(`${fixture.fontSize ?? 28}px FixtureNotoDevanagari`),
  ])
  const canvas = document.createElement('canvas')
  canvas.width = fixture.width
  canvas.height = fixture.height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('This browser could not create a sample image.')
  if (fixture.lighting === 'uneven') {
    const lighting = context.createLinearGradient(0, 0, canvas.width, canvas.height)
    lighting.addColorStop(0, '#fff')
    lighting.addColorStop(0.55, '#f2f0e9')
    lighting.addColorStop(1, '#d6d2c8')
    context.fillStyle = lighting
  } else {
    context.fillStyle = '#fff'
  }
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.strokeStyle = id === 'ration-card-front' || id === 'ration-card-back' ? '#087b6c' : '#354a43'
  context.lineWidth = fixture.lowQuality ? 2 : 4
  context.strokeRect(16, 16, canvas.width - 32, canvas.height - 32)
  context.fillStyle = id === 'ration-card-front' || id === 'ration-card-back' ? '#15534e' : '#9b2d26'
  context.fillRect(20, 20, canvas.width - 40, fixture.lowQuality ? 58 : 104)
  context.fillStyle = '#fff'
  context.font = `${fixture.lowQuality ? 17 : 33}px FixtureNotoLatin`
  context.textBaseline = 'middle'
  context.fillText(fixture.lines[0].text, 42, fixture.lowQuality ? 49 : 72)

  const firstLine = fixture.lines[1]
  context.fillStyle = '#153d34'
  context.font = `${fixture.lowQuality ? 20 : 42}px ${fontFor(firstLine.script)}`
  context.fillText(firstLine.text, 48, fixture.lowQuality ? 108 : 180)
  context.fillStyle = '#1d2c28'
  const fontSize = fixture.fontSize ?? (fixture.lowQuality ? 17 : 40)
  const lineHeight = fixture.lowQuality ? 42 : 96
  const nextRow = { left: 0, right: 0 }
  for (const line of fixture.lines.slice(2)) {
    const column = line.column ?? 'left'
    const y = fixture.lowQuality ? 160 + nextRow[column] * lineHeight
      : 280 + nextRow[column] * lineHeight
    const x = fixture.layout === 'two-column' && column === 'right' ? Math.floor(canvas.width * 0.53) : 48
    context.font = `${fontSize}px ${fontFor(line.script)}`
    context.fillText(line.text, x, y)
    nextRow[column]++
  }

  if (!fixture.lowQuality) {
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((value) => value ? resolve(value) : reject(new Error('The fictional image could not be encoded.')), 'image/png')
    })
    return { blob, filename: `${fixture.id}.png`, type: 'image/png' }
  }

  const rotated = document.createElement('canvas')
  rotated.width = fixture.height
  rotated.height = fixture.width
  const rotatedContext = rotated.getContext('2d')
  if (!rotatedContext) throw new Error('This browser could not rotate the sample image.')
  rotatedContext.translate(rotated.width / 2, rotated.height / 2)
  rotatedContext.rotate(Math.PI / 2)
  rotatedContext.drawImage(canvas, -canvas.width / 2, -canvas.height / 2)
  const blob = await new Promise<Blob>((resolve, reject) => {
    rotated.toBlob((value) => value ? resolve(value) : reject(new Error('The rotated sample could not be encoded.')), 'image/jpeg', 0.28)
  })
  return { blob, filename: `${fixture.id}.jpg`, type: 'image/jpeg' }
}
