/**
 * Detect a light card photographed against a dark background. Crop conservatively
 * only when the central bright rectangle is separated from dark outer margins.
 * The original remains available in the photo preview.
 */
export function lightCardBounds(
  data: Uint8ClampedArray, width: number, height: number,
): { x: number; y: number; width: number; height: number } | null {
  const columns = Array.from({ length: width }, () => 0)
  const rows = Array.from({ length: height }, () => 0)
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = (y * width + x) * 4
    if (.299 * data[i]! + .587 * data[i + 1]! + .114 * data[i + 2]! > 135) {
      columns[x]!++
      rows[y]!++
    }
  }
  const interval = (counts: number[], perpendicular: number) => {
    const selected = counts.flatMap((count, i) => count >= perpendicular * .32 ? [i] : [])
    if (!selected.length) return null
    const first = selected[0]!, last = selected[selected.length - 1]!
    return { first, last, length: last - first + 1 }
  }
  const horizontal = interval(columns, height), vertical = interval(rows, width)
  if (!horizontal || !vertical) return null
  if (horizontal.length < width * .45 || vertical.length < height * .35
    || horizontal.length > width * .94 && vertical.length > height * .94
    || horizontal.first < width * .025 || horizontal.last > width * .975
    || vertical.first < height * .025 || vertical.last > height * .975) return null
  const aspect = horizontal.length / vertical.length
  if (aspect < 1.25 || aspect > 2.15) return null
  // Extra padding protects the outer text when the photograph is slightly skewed.
  const x = Math.max(0, horizontal.first - Math.ceil(width * .04))
  const y = Math.max(0, vertical.first - Math.ceil(height * .04))
  return { x, y, width: Math.min(width, horizontal.last + 1 + Math.ceil(width * .04)) - x,
    height: Math.min(height, vertical.last + 1 + Math.ceil(height * .04)) - y }
}

export function prepareRationCardCanvas(source: HTMLCanvasElement, contrast = false): HTMLCanvasElement {
  const sample = document.createElement('canvas')
  const scale = Math.min(1, 240 / Math.max(source.width, source.height))
  sample.width = Math.max(1, Math.round(source.width * scale))
  sample.height = Math.max(1, Math.round(source.height * scale))
  const small = sample.getContext('2d', { willReadFrequently: true })!
  small.drawImage(source, 0, 0, sample.width, sample.height)
  const bounds = lightCardBounds(small.getImageData(0, 0, sample.width, sample.height).data, sample.width, sample.height)
  const sx = bounds ? Math.floor(bounds.x * source.width / sample.width) : 0
  const sy = bounds ? Math.floor(bounds.y * source.height / sample.height) : 0
  const sw = bounds ? Math.min(source.width - sx, Math.ceil(bounds.width * source.width / sample.width)) : source.width
  const sh = bounds ? Math.min(source.height - sy, Math.ceil(bounds.height * source.height / sample.height)) : source.height
  const output = document.createElement('canvas')
  const resize = Math.min(1.6, 1800 / Math.max(sw, sh))
  output.width = Math.max(1, Math.round(sw * resize))
  output.height = Math.max(1, Math.round(sh * resize))
  const context = output.getContext('2d', { willReadFrequently: contrast })!
  context.imageSmoothingQuality = 'high'
  context.drawImage(source, sx, sy, sw, sh, 0, 0, output.width, output.height)
  if (contrast) {
    const pixels = context.getImageData(0, 0, output.width, output.height)
    for (let i = 0; i < pixels.data.length; i += 4) {
      const gray = .299 * pixels.data[i]! + .587 * pixels.data[i + 1]! + .114 * pixels.data[i + 2]!
      const boosted = Math.max(0, Math.min(255, (gray - 128) * 1.5 + 128))
      pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = boosted
    }
    context.putImageData(pixels, 0, 0)
  }
  return output
}

/** Restore reading order when sparse OCR emits labels and values as separate blocks. */
export function cardTextRows(words: readonly { text: string; x: number; y: number; width: number; height: number }[]): string {
  const usable = words.filter((word) => word.text.trim() && word.height > 2 && word.width > 1)
  if (!usable.length) return ''
  const heights = usable.map((word) => word.height).sort((a, b) => a - b)
  const median = heights[Math.floor(heights.length / 2)]!
  const ordered = usable.filter((word) => word.height <= median * 2.5)
    .sort((a, b) => (a.y + a.height / 2) - (b.y + b.height / 2))
  const rows: { center: number; words: typeof ordered }[] = []
  for (const word of ordered) {
    const center = word.y + word.height / 2
    const row = rows.find((candidate) => Math.abs(candidate.center - center) <= median * .48)
    if (row) row.words.push(word)
    else rows.push({ center, words: [word] })
  }
  return rows.map((row) => row.words.sort((a, b) => a.x - b.x).map((word) => word.text).join(' ')).join('\n')
}
