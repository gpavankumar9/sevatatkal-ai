import type { DocumentFixture, EvaluationField } from './document-fixtures'

const fieldLabels: Record<EvaluationField, string> = {
  name: '(?:full\\s*name|name|पूरा\\s*नाम|పూర్తి\\s*పేరు)',
  dateOfBirth: '(?:date\\s*of\\s*birth|birth\\s*date|dob|जन्म\\s*तिथि|పుట్టిన\\s*తేదీ)',
  gender: '(?:gender|sex|लिंग|లింగం)',
  district: '(?:district|जिला|జిల్లా)',
  pinCode: '(?:pin\\s*code|postal\\s*code|पिन\\s*कोड|పిన్\\s*కోడ్)',
  houseNumber: '(?:house\\s*(?:no|number)|h\\.?\\s*no\\.?)',
}

const allFieldLabels = Object.values(fieldLabels).join('|')
const addressLabel = '(?:address|पता|చిరునామా)'

export interface EvaluatedField {
  field: EvaluationField
  expected: string
  extracted: string | null
  exactMatch: boolean
  highConfidenceIncorrect: boolean
}

export interface FixtureEvaluation {
  fixtureId: string
  fieldCount: number
  extractedFieldCount: number
  exactMatches: number
  fieldExactMatchAccuracy: number
  fieldExtractionCoverage: number
  engineConfidence: number | null
  incorrectHighConfidenceFieldCount: number
  fields: EvaluatedField[]
}

function normalizedFieldValue(value: string): string {
  return value.normalize('NFKC').trim().replace(/\s+/gu, ' ').replace(/^[\p{P}\p{Z}\s|]+|[\p{P}\p{Z}\s|]+$/gu, '').toLocaleLowerCase()
}

function labeledValue(text: string, label: string): string | null {
  const searchableText = text.normalize('NFKC').replace(/[\u200B-\u200D\uFEFF\u00AD]/gu, '')
  const nextLabel = `(?:${allFieldLabels}|${addressLabel})`
  const matcher = new RegExp(`${label}\\s*[:：-]\\s*(.*?)(?=\\s+${nextLabel}\\s*[:：-]|\\s*$|$)`, 'iu')
  return searchableText.match(matcher)?.[1]?.trim() || null
}

export function extractFictionalFieldValues(text: string): Partial<Record<EvaluationField, string>> {
  const extracted: Partial<Record<EvaluationField, string>> = {}
  for (const field of ['name', 'dateOfBirth', 'gender', 'district', 'pinCode', 'houseNumber'] as const) {
    const value = labeledValue(text, fieldLabels[field])
    if (value) extracted[field] = value
  }

  if (!extracted.houseNumber) {
    const address = labeledValue(text, addressLabel)
    const houseNumber = address?.match(/^\s*([A-Za-z0-9][A-Za-z0-9/-]*)/u)?.[1]
    if (houseNumber) extracted.houseNumber = houseNumber
  }
  return extracted
}

export function evaluateFixtureText(
  fixture: Pick<DocumentFixture, 'id' | 'groundTruth'>,
  extractedText: string,
  engineConfidence: number | null,
  highConfidenceThreshold = 80,
): FixtureEvaluation {
  const groundTruth = fixture.groundTruth ?? {}
  const actual = extractFictionalFieldValues(extractedText)
  const fields = (Object.entries(groundTruth) as [EvaluationField, string][]).map(([field, expected]) => {
    const extracted = actual[field] ?? null
    const exactMatch = extracted !== null
      && normalizedFieldValue(extracted) === normalizedFieldValue(expected)
    return {
      field,
      expected,
      extracted,
      exactMatch,
      highConfidenceIncorrect: engineConfidence !== null
        && engineConfidence >= highConfidenceThreshold
        && !exactMatch,
    }
  })
  const fieldCount = fields.length
  const extractedFieldCount = fields.filter((field) => field.extracted !== null).length
  const exactMatches = fields.filter((field) => field.exactMatch).length
  return {
    fixtureId: fixture.id,
    fieldCount,
    extractedFieldCount,
    exactMatches,
    fieldExactMatchAccuracy: fieldCount ? exactMatches / fieldCount : 0,
    fieldExtractionCoverage: fieldCount ? extractedFieldCount / fieldCount : 0,
    engineConfidence,
    incorrectHighConfidenceFieldCount: fields.filter((field) => field.highConfidenceIncorrect).length,
    fields,
  }
}
