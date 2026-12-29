import type { InterfaceLanguage } from '../i18n'
import { sessionCopy } from './session-copy'

export type ValidationResult =
  | { status: 'valid'; value: string }
  | { status: 'missing' | 'invalid' | 'ambiguous'; message: string }

export function validateValue(input: string, options: {
  required: boolean
  numeric?: boolean
  min?: number
  max?: number
  choices?: readonly string[]
  language?: InterfaceLanguage
}): ValidationResult {
  const copy = sessionCopy[options.language ?? 'en-US']
  const text = input.trim()
  if (!text) return options.required ? { status: 'missing', message: copy.validationRequired } : { status: 'valid', value: '' }
  if (/\b(?:not|isn't|is not|or)\b|(?:नहीं| അല്ലാ | లేదా | അല്ലെങ്കിൽ| కాదు)/iu.test(text)) {
    return { status: 'ambiguous', message: copy.validationAmbiguous }
  }
  if (options.choices && !options.choices.includes(text)) return { status: 'invalid', message: copy.validationChoices }
  if (!options.numeric) return /[\r\n]/u.test(text)
    ? { status: 'invalid', message: copy.validationSingleLine }
    : { status: 'valid', value: text }
  if ([...text].some((char) => /\p{L}/u.test(char))) {
    return { status: 'ambiguous', message: copy.validationNumberAmbiguous }
  }
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})+,\d{3})$/u.test(text)) {
    return { status: 'invalid', message: copy.validationNumberFormat }
  }
  const normalized = text.replaceAll(',', '')
  const value = Number(normalized)
  if (!Number.isSafeInteger(value) || (options.min !== undefined && value < options.min) || (options.max !== undefined && value > options.max)) {
    return { status: 'invalid', message: copy.validationNumberRange }
  }
  return { status: 'valid', value: normalized }
}
