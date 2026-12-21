export type ValidationResult =
  | { status: 'valid'; value: string }
  | { status: 'missing' | 'invalid' | 'ambiguous'; message: string }

export function validateValue(input: string, options: { required: boolean; numeric?: boolean; min?: number; max?: number; choices?: readonly string[] }): ValidationResult {
  const text = input.trim()
  if (!text) return options.required ? { status: 'missing', message: 'A value is required.' } : { status: 'valid', value: '' }
  if (/\b(?:not|isn't|is not|or)\b|(?:नहीं| లేదా | లేదా| కాదు)/iu.test(text)) return { status: 'ambiguous', message: 'Please clarify this value.' }
  if (options.choices && !options.choices.includes(text)) return { status: 'invalid', message: 'Choose one of the allowed values.' }
  if (!options.numeric) return /[\r\n]/u.test(text) ? { status: 'invalid', message: 'Use a single line.' } : { status: 'valid', value: text }
  if ([...text].some((char) => /\p{L}/u.test(char))) return { status: 'ambiguous', message: 'Enter the complete number in digits.' }
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})+,\d{3})$/u.test(text)) return { status: 'invalid', message: 'Enter a whole number using valid grouping.' }
  const normalized = text.replaceAll(',', '')
  const value = Number(normalized)
  if (!Number.isSafeInteger(value) || (options.min !== undefined && value < options.min) || (options.max !== undefined && value > options.max)) return { status: 'invalid', message: 'Number is outside the permitted range.' }
  return { status: 'valid', value: normalized }
}
