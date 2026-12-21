import type { InterfaceLanguage } from '../i18n'
import type { SampleValues } from './samples'

export type ExtractionResult = Partial<SampleValues>

export interface ExtractionProvider {
  extract(text: string, language: InterfaceLanguage): Promise<ExtractionResult>
}

const word = "[\\p{L}\\p{M}][\\p{L}\\p{M}\\u200c\\u200d'’\\-]*"
const phrase = `${word}(?:\\s+${word}){0,4}?`
const number = '(?:[0-9]{1,2}(?:,[0-9]{2})+,[0-9]{3}|[0-9]{1,3}(?:,[0-9]{3})+|[0-9]+)(?![\\p{L}\\p{M}0-9,]|\\.[0-9])'

const patterns: Record<InterfaceLanguage, Partial<Record<keyof SampleValues, RegExp[]>>> = {
  'en-US': {
    name: [new RegExp(`\\bmy name is\\s+(${phrase})(?=\\s*(?:[.,!?;।]|$)|\\s+(?:and\\s+)?(?:i live|my name is|my age|my annual income|i am\\s+\\d))`, 'giu')],
    location: [new RegExp(`\\bi live in\\s+(${phrase})(?=\\s*(?:[.,!?;।]|$)|\\s+(?:and\\s+)?(?:my age|my annual income|i am\\s+\\d|my name))`, 'giu')],
    age: [new RegExp(`\\bmy age is\\s+(${number})`, 'giu'), new RegExp(`\\bi am\\s+(${number})\\s+years? old\\b`, 'giu')],
    income: [new RegExp(`\\bmy annual income is\\s+(${number})`, 'giu')],
  },
  'hi-IN': {
    name: [new RegExp(`मेरा\\s+नाम\\s+(?:है\\s+)?(${phrase})(?=\\s+(?:है|हूँ|हूं)(?:\\s|[।,.!?]|$)|\\s*(?:[।,.!?]|$))`, 'gu')],
    location: [new RegExp(`(?:मैं|मै|माय|माई)\\s+(${phrase})\\s+में\\s+(?:रहता|रहती|रहते|निवास)`, 'gu')],
    age: [new RegExp(`मेरी\\s+(?:उम्र|आयु)\\s+(?:है\\s+)?(${number})`, 'gu')],
    income: [new RegExp(`मेरी\\s+वार्षिक\\s+आय\\s+(?:है\\s+)?(${number})`, 'gu')],
  },
  'te-IN': {
    name: [new RegExp(`నా\\s+పేరు\\s+(${phrase})(?=\\s*(?:[।,.!?]|$)|\\s+(?:నేను|నా\\s+వయస్సు))`, 'gu')],
    location: [new RegExp(`నేను\\s+(${phrase})\\s*[-–\\u200c\\u200d]?లో\\s+(?:నివసిస్తున్నాను|ఉంటున్నాను|ఉంటాను|నివసిస్తాను)`, 'gu')],
    age: [new RegExp(`నా\\s+వయస్సు\\s+(${number})`, 'gu')],
    income: [new RegExp(`నా\\s+వార్షిక\\s+ఆదాయం\\s+(${number})`, 'gu')],
  },
}

export const deterministicExtractor: ExtractionProvider = {
  async extract(text, language) {
    const result: ExtractionResult = {}
    for (const [field, expressions] of Object.entries(patterns[language]) as [keyof SampleValues, RegExp[]][]) {
      const candidates = new Set<string>()
      for (const expression of expressions) {
        for (const match of text.matchAll(expression)) {
          const raw = match[1].trim()
          const value = field === 'location' && language === 'te-IN'
            ? raw.replace(/[-–\u200c\u200d]+$/u, '').trim()
            : raw
          if (field === 'name' || field === 'location') {
            const ambiguous = new Set(['or', 'and', 'not', 'no', 'या', 'और', 'नहीं', 'లేదా', 'మరియు', 'కాదు'])
            if (value.toLocaleLowerCase().split(/\s+/u).some((part) => ambiguous.has(part))) continue
          }
          if (field === 'age' || field === 'income') {
            const rest = text.slice((match.index ?? 0) + match[0].length)
            if (/^\s*(?:thousand|million|billion|lakhs?|crores?|हज़ार|हजार|लाख|करोड़|వేల|లక్ష|కోటి)(?![\p{L}\p{M}])/iu.test(rest)) continue
            if (field === 'age' && Number(value.replaceAll(',', '')) > 120) continue
          }
          if (value) candidates.add(field === 'age' || field === 'income' ? value.replaceAll(',', '') : value)
        }
      }
      if (candidates.size === 1) result[field] = [...candidates][0]
    }
    return result
  },
}
