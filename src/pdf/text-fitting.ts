export interface PdfTextRegion {
  width: number
  height: number
}

export interface FittedPdfText {
  fontSize: number
  lineHeight: number
  linesByRegion: string[][]
}

type MeasureText = (text: string, fontSize: number) => number

function graphemes(value: string): string[] {
  return Array.from(new Intl.Segmenter('te-IN', { granularity: 'grapheme' }).segment(value), (segment) => segment.segment)
}

function splitLongWord(word: string, maxWidth: number, fontSize: number, measure: MeasureText): string[] | null {
  if (measure(word, fontSize) <= maxWidth) return [word]
  const parts: string[] = []
  let current = ''
  for (const grapheme of graphemes(word)) {
    const proposed = current + grapheme
    if (measure(proposed, fontSize) <= maxWidth) {
      current = proposed
      continue
    }
    if (!current) return null
    parts.push(current)
    current = grapheme
    if (measure(current, fontSize) > maxWidth) return null
  }
  if (current) parts.push(current)
  return parts.length ? parts : null
}

function wrapText(text: string, maxWidth: number, fontSize: number, measure: MeasureText): string[] | null {
  const lines: string[] = []
  for (const paragraph of text.split(/\r?\n/u)) {
    const words = paragraph.trim().split(/\s+/u).filter(Boolean)
    if (!words.length) {
      lines.push('')
      continue
    }
    let line = ''
    for (const word of words) {
      const parts = splitLongWord(word, maxWidth, fontSize, measure)
      if (!parts) return null
      for (const [index, part] of parts.entries()) {
        if (index > 0) {
          if (line) lines.push(line)
          line = part
          continue
        }
        const proposed = line ? `${line} ${part}` : part
        if (line && measure(proposed, fontSize) > maxWidth) {
          lines.push(line)
          line = part
        } else {
          line = proposed
        }
      }
    }
    if (line) lines.push(line)
  }
  return lines
}

export function fitTextIntoRegions(
  text: string,
  regions: readonly PdfTextRegion[],
  requestedFontSize: number,
  measure: MeasureText,
  minimumFontSize = Math.max(4, Math.min(requestedFontSize, 6)),
): FittedPdfText | null {
  const trimmed = text.trim()
  if (!trimmed || !regions.length || regions.some((region) => region.width <= 8 || region.height <= 2)) return null
  const maxWidth = Math.min(...regions.map((region) => region.width - 8))
  for (let fontSize = requestedFontSize; fontSize >= minimumFontSize; fontSize -= 0.5) {
    const lineHeight = fontSize * 1.25
    const capacities = regions.map((region) => Math.floor((region.height - 2) / lineHeight))
    if (capacities.some((capacity) => capacity < 1)) continue
    const lines = wrapText(trimmed, maxWidth, fontSize, measure)
    if (!lines || lines.length > capacities.reduce((sum, capacity) => sum + capacity, 0)) continue

    const linesByRegion = regions.map(() => [] as string[])
    let regionIndex = 0
    for (const line of lines) {
      while (regionIndex < regions.length && linesByRegion[regionIndex]!.length >= capacities[regionIndex]!) regionIndex += 1
      if (regionIndex >= regions.length) break
      linesByRegion[regionIndex]!.push(line)
    }
    if (linesByRegion.reduce((count, regionLines) => count + regionLines.length, 0) === lines.length) {
      return { fontSize, lineHeight, linesByRegion }
    }
  }
  return null
}
