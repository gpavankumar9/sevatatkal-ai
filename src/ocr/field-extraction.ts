import { normalizeIndianDigits } from '../engine/income-reconciliation'

export type DocumentSourceField = 'name' | 'dateOfBirth' | 'gender' | 'address' | 'houseNumber' | 'district' | 'pinCode'

export interface ExtractedFieldOccurrence {
  field: DocumentSourceField
  originalValue: string
  lineIndex: number
}

const aliases: Readonly<Record<DocumentSourceField, readonly string[]>> = {
  name: ['Full name', 'Fullname', 'Name', 'पूरा नाम', 'पूर्ण नाम', 'नाम', 'పూర్తి పేరు', 'పూర్తిపేరు', 'పేరు'],
  dateOfBirth: ['Date of birth', 'Date of Birth', 'DOB', 'जन्म तिथि', 'जन्मतिथि', 'जन्म की तारीख', 'పుట్టిన తేదీ', 'పుట్టినతేది'],
  gender: ['Gender', 'लिंग', 'లింగం'],
  address: ['Address', 'पता', 'చిరునామా'],
  houseNumber: ['House number', 'House No', 'House/door no', 'मकान नंबर', 'मकान संख्या', 'घर नंबर', 'घर संख्या', 'ఇంటి నంబరు', 'ఇంటి నెంబరు', 'ఇంటి నం'],
  district: ['District', 'जिला', 'జిల్లా'],
  pinCode: ['PIN code', 'PIN', 'Postal code', 'पिन कोड', 'पिनकोड', 'पिन संख्या', 'పిన్ కోడ్', 'పిన్‌కోడ్'],
}

function escapeExpression(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')
}

function normalizedLabel(value: string): string {
  return value.normalize('NFKC').toLocaleLowerCase()
    .replace(/[0]/gu, 'o')
    .replace(/[1l|]/gu, 'i')
    .replace(/[5]/gu, 's')
    .replace(/[3]/gu, 'e')
    .replace(/[\p{P}\p{Z}\s]/gu, '')
}

function labelPattern(alias: string): string {
  const confusableCharacters: Readonly<Record<string, string>> = {
    e: 'e3',
    i: 'i1l|',
    l: 'l1i|',
    o: 'o0',
    s: 's5',
  }
  return Array.from(alias, (character) => {
    if (/\s/u.test(character)) return '\\s+'
    const variants = confusableCharacters[character.toLocaleLowerCase()]
    return variants ? `[${variants}]` : escapeExpression(character)
  }).join('')
}

function labelEntries(): readonly { alias: string; field: DocumentSourceField }[] {
  return Object.entries(aliases)
    .flatMap(([field, names]) => names.map((alias) => ({ alias, field: field as DocumentSourceField })))
    .sort((left, right) => right.alias.length - left.alias.length)
}

const fieldLabels = labelEntries()
const labelExpression = new RegExp(`(^|\\s)(${fieldLabels.map(({ alias }) => labelPattern(alias)).join('|')})\\s*[:：]`, 'giu')
const labelToField = new Map(fieldLabels.map(({ alias, field }) => [normalizedLabel(alias), field]))

export function extractLabeledFields(text: string): ExtractedFieldOccurrence[] {
  const occurrences: ExtractedFieldOccurrence[] = []
  for (const [lineIndex, line] of text.split(/\r?\n/u).entries()) {
    const matches = [...line.matchAll(labelExpression)]
    for (const [index, match] of matches.entries()) {
      const label = match[2]
      const field = label ? labelToField.get(normalizedLabel(label)) : undefined
      if (!field || match.index === undefined) continue
      const valueStart = match.index + match[0].length
      const nextStart = matches[index + 1]?.index ?? line.length
      const originalValue = line.slice(valueStart, nextStart).trim()
      if (originalValue) occurrences.push({ field, originalValue, lineIndex })
    }
  }
  return occurrences
}

export function extractHouseNumber(address: string): string | null {
  const normalized = normalizeIndianDigits(address.trim())
  const match = normalized.match(/^([A-Za-z0-9]+(?:[-/][A-Za-z0-9]+)*)\b/u)
  return match?.[1] ?? null
}
