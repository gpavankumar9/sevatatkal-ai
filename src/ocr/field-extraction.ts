import { normalizeIndianDigits } from '../engine/income-reconciliation'

export type DocumentSourceField = 'name' | 'dateOfBirth' | 'gender' | 'address' | 'houseNumber' | 'district' | 'pinCode' | 'mandal' | 'village' | 'rationCardNumber' | 'residentialAddress' | 'familyHeadName'

export interface ExtractedFieldOccurrence {
  field: DocumentSourceField
  originalValue: string
  lineIndex: number
}

const aliases: Readonly<Record<DocumentSourceField, readonly string[]>> = {
  name: ['Full name', 'Fullname', 'Name', 'पूरा नाम', 'पूर्ण नाम', 'नाम', 'పూర్తి పేరు', 'పూర్తిపేరు', 'పేరు'],
  familyHeadName: ['Head of the Family', 'Head of Family', 'కుటుంబ యజమాని', 'కుటుంబ పెద్ద'],
  dateOfBirth: ['Date of birth', 'Date of Birth', 'DOB', 'जन्म तिथि', 'जन्मतिथि', 'जन्म की तारीख', 'పుట్టిన తేదీ', 'పుట్టినతేది'],
  gender: ['Gender', 'लिंग', 'లింగం'],
  address: ['Address', 'पता', 'చిరునామా'],
  residentialAddress: ['Residential Address', 'చిరునామా /'],
  mandal: ['Mandal', 'మండలం', 'మండలము'],
  village: ['Village', 'గ్రామం', 'గ్రామము'],
  rationCardNumber: ['Ration Card No.', 'Ration Card No', 'Ration Card Number', 'రేషన్ కార్డు నంబర్', 'రేషన్ కార్డు నెంబరు'],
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

const rationRow = /^\s*(?:[\p{L}\p{M} \t]{1,80}\/\s*)?(Village|Mandal|District|Residential\s+Address|Head\s+of\s+(?:the\s+)?Family|Ration\s+Card\s+(?:No\.?|Number))\s*(?:[:：;=]|\s)\s*(.+)$/iu
const rationRowFields: Record<string, DocumentSourceField> = {
  village: 'village', mandal: 'mandal', district: 'district', residentialaddress: 'residentialAddress',
  headofthefamily: 'familyHeadName', headoffamily: 'familyHeadName', rationcardno: 'rationCardNumber', rationcardnumber: 'rationCardNumber',
}
// Ration-card photos contain bilingual labels and numbered callouts near the colon.
const backLabels = [
  ['Village', 'village'], ['Mandal', 'mandal'], ['District', 'district'],
  ['Residential Address', 'residentialAddress'],
] as const
const backLabelPattern = new RegExp(`(?:^|[\\s/])(?:${backLabels.map(([label]) => labelPattern(label)).join('|')})(?=\\s|[:：;=]|$)`, 'iu')
// Clean only separators at the boundary of an OCR location, never its spelling.
export function stripCardPlaceEdgeNoise(value: string): string {
  return value.trim().replace(/^[\s|,:;：，–—-]+|[\s|,:;：，–—-]+$/gu, '')
}
export function plausibleCardPlace(value: string): boolean {
  const clean = value.trim()
  // Reject OCR callout digits, pipes, labels swallowed from adjacent rows and QR debris.
  return /^[\p{L}\p{M}][\p{L}\p{M} .'-]{1,79}$/u.test(clean)
    && (clean.match(/\p{L}/gu)?.length ?? 0) >= 2
    && !/^(?:Village|Mandal|District|Residential|Address|గ్రామం|గ్రామము|మండలం|మండలము|జిల్లా|చిరునామా)(?:\s|[.:/]|$)/iu.test(clean)
}
const explicitHousePrefix = /^(?:H\s*\.?\s*N[O0]\.?|HOUSE\s*(?:NO\.?|NUMBER))\s*[-:–—]?\s*/iu
function prepareRationRows(text: string): string[] {
  const lines = text.split(/\r?\n/u)
  // Some page segmentation modes read the three labels first and the adjacent
  // value column second. Recover only this complete, ordered, contiguous block.
  const labelOnly = (line: string, label: string) => {
    const match = line.match(backLabelPattern)
    if (!match || match.index === undefined || normalizedLabel(match[0]) !== normalizedLabel(label)) return false
    const prefix = line.slice(0, match.index).trim()
    return (!prefix || prefix.endsWith('/')) && /^[\s:：;=]*$/u.test(line.slice(match.index + match[0].length))
  }
  for (let index = 0; index + 5 < lines.length; index++) {
    const labels = ['Village', 'Mandal', 'District']
    if (!labels.every((label, offset) => labelOnly(lines[index + offset]!, label))) continue
    const values = lines.slice(index + 3, index + 6).map((line) => line.trim())
    if (!values.every((value) => plausibleCardPlace(stripCardPlaceEdgeNoise(value))
      && !backLabels.some(([label]) => labelOnly(value, label)))) continue
    lines.splice(index, 6, ...labels.map((label, offset) => `${label}: ${values[offset]}`))
  }
  return lines.map((line, index) => {
    const match = line.match(backLabelPattern)
    if (!match || match.index === undefined) return line
    const label = backLabels.find(([name]) => normalizedLabel(name) === normalizedLabel(match[0]))?.[0]
    if (!label) return line
    // Only accept a bilingual prefix or a label at the start, not a word inside an address value.
    const prefix = line.slice(0, match.index).trim()
    if (prefix && !prefix.endsWith('/') && !/^[\p{L}\p{M}\s/]+\/$/u.test(prefix)) return line
    const suffix = line.slice(match.index + match[0].length).trim()
    if (label === 'Residential Address' && !/[:：;=]/u.test(suffix)) return line
    let value = suffix
      .replace(/^(?:[⑴-⑽①-⑩]|\(?[1-9]\)?)?\s*[:：;=]\s*/u, '')
    if (!value && /[:：;=]/u.test(suffix) && lines[index + 1] && !rationRow.test(lines[index + 1]!) && !lines[index + 1]!.includes(':')) {
      const next = lines[index + 1]!.trim()
      if (label === 'Residential Address' ? explicitHousePrefix.test(next) : plausibleCardPlace(stripCardPlaceEdgeNoise(next))) value = next
    }
    return `${label}: ${value}`
  })
}

export function extractLabeledFields(text: string, rationLayout = false): ExtractedFieldOccurrence[] {
  const occurrences: ExtractedFieldOccurrence[] = []
  const lines = rationLayout ? prepareRationRows(text) : text.split(/\r?\n/u)
  for (const [lineIndex, line] of lines.entries()) {
    const matches = [...line.matchAll(labelExpression)]
    if (rationLayout && !matches.length && explicitHousePrefix.test(line.trim()) && /\d/u.test(line.trim().replace(explicitHousePrefix, ''))) {
      let value = line.trim()
      for (const continuation of lines.slice(lineIndex + 1, lineIndex + 6)) {
        if (/\d{6}[.,;]?$/u.test(value)) break
        if (!continuation.trim()) continue
        if (rationRow.test(continuation) || /[:：]/u.test(continuation) || !/^[\p{L}\p{M}\d\s,./-]+$/u.test(continuation)) break
        value += ' ' + continuation.trim()
      }
      occurrences.push({ field: 'residentialAddress', originalValue: value, lineIndex })
    }
    if (rationLayout && !matches.length) {
      const row = line.match(rationRow)
      const field = row?.[1] && rationRowFields[row[1].toLowerCase().replace(/[\s.]/gu, '')]
      if (row && field && row[2]) {
        let value = row[2].trim()
        if (field === 'residentialAddress') {
          for (const continuation of lines.slice(lineIndex + 1, lineIndex + 7)) {
            if (/\d{6}[.,;]?$/u.test(value)) break
            if (!continuation.trim()) continue
            if (rationRow.test(continuation) || [...continuation.matchAll(labelExpression)].length || !/^[\p{L}\p{M}\d\s,./-]+$/u.test(continuation)) break
            value += ' ' + continuation.trim()
          }
        }
        occurrences.push({ field, originalValue: value, lineIndex })
      }
    }
    for (const [index, match] of matches.entries()) {
      const label = match[2]
      const field = label?.trim().endsWith('/') ? 'residentialAddress' : label ? labelToField.get(normalizedLabel(label)) : undefined
      if (!field || match.index === undefined) continue
      const valueStart = match.index + match[0].length
      const nextStart = matches[index + 1]?.index ?? line.length
      let originalValue = line.slice(valueStart, nextStart).trim()
      // The Telangana card prints the PIN at the end of a multiline residential address.
      // Only follow this explicit label; stop at any new labeled field or non-address-looking row.
      if (field === 'residentialAddress' && index === matches.length - 1 && !/\d{6}[.,;]?$/u.test(originalValue)) {
        for (const continuation of lines.slice(lineIndex + 1, lineIndex + 9)) {
          const rawRow = continuation.trim()
          if (!rawRow) continue
          if ([...rawRow.matchAll(labelExpression)].length) break
          const row = rawRow.replace(/^Residential\s+Address\s+/iu, '')
          if (!/^[\p{L}\p{M}\d][\p{L}\p{M}\d\s,./-]*$/u.test(row)) break
          originalValue = [originalValue, row].filter(Boolean).join(' ')
          if (/\d{6}[.,;]?$/u.test(row)) break
        }
      }
      if (originalValue) occurrences.push({ field, originalValue, lineIndex })
    }
  }
  return occurrences
}

export function extractHouseNumber(address: string): string | null {
  const normalized = normalizeIndianDigits(address.trim()).replace(explicitHousePrefix, '').replace(/(?<=[A-Za-z0-9])\s*[-–—/]\s*(?=[A-Za-z0-9])/gu, (separator) => separator.includes('/') ? '/' : '-')
  const match = normalized.match(/^([A-Za-z0-9]+(?:[-/][A-Za-z0-9]+)*)\b/u)
  return match?.[1] ?? null
}
