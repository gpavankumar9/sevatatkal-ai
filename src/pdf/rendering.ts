import fontkit from '@pdf-lib/fontkit'

export async function createTextOverlayRenderer() {
  if (typeof document === 'undefined' || !('fonts' in document) || typeof FontFace === 'undefined') throw new Error('This browser cannot load the required Noto fonts.')
  const fonts: ReturnType<typeof fontkit.create>[] = []
  for (const [family, file] of [
    ['SevaTatkalNoto', 'NotoSans.ttf'],
    ['SevaTatkalTelugu', 'NotoSansTelugu.ttf'],
    ['SevaTatkalDevanagari', 'NotoSansDevanagari.ttf'],
  ]) {
    const response = await fetch(`${import.meta.env.BASE_URL}fonts/${file}`)
    if (!response.ok) throw new Error(`Could not load required font ${file}.`)
    const bytes = await response.arrayBuffer()
    fonts.push(fontkit.create(new Uint8Array(bytes)))
    const face = new FontFace(family, bytes)
    document.fonts.add(await face.load())
  }

  return async function renderTextOverlay(text: string, label: string, width: number, height: number, fontSize: number, alignment: 'left' | 'center' | 'right'): Promise<Uint8Array> {
    for (const character of text) {
      const codePoint = character.codePointAt(0)!
      if (codePoint === 0x200c || codePoint === 0x200d) continue
      if (!fonts.some((font) => font.hasGlyphForCodePoint(codePoint))) throw new Error(`${label} contains a character not supported by the bundled fonts.`)
    }
    const scale = 3
    const canvas = document.createElement('canvas')
    canvas.width = Math.ceil(width * scale)
    canvas.height = Math.ceil(height * scale)
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Canvas text rendering is unavailable in this browser.')
    context.scale(scale, scale)
    context.textBaseline = 'alphabetic'
    const availableWidth = width - 8
    const paragraphs = text.trim().split(/\s+/u)
    if (!text.trim() || availableWidth <= 0 || height <= 0) throw new Error(`${label} has no usable text area.`)

    let fitted: { lines: string[]; size: number; lineHeight: number } | null = null
    const minimumSize = Math.max(4, Math.min(fontSize, 6))
    for (let size = fontSize; size >= minimumSize; size -= 0.5) {
      context.font = `${size}px SevaTatkalTelugu, SevaTatkalDevanagari, SevaTatkalNoto`
      const lines: string[] = []
      let line = ''
      let canFit = true
      for (const word of paragraphs) {
        if (context.measureText(word).width > availableWidth) {
          canFit = false
          break
        }
        const proposed = line ? `${line} ${word}` : word
        if (line && context.measureText(proposed).width > availableWidth) {
          lines.push(line)
          line = word
        } else {
          line = proposed
        }
      }
      if (!canFit) continue
      if (line) lines.push(line)
      const lineHeight = size * 1.25
      if (lines.length * lineHeight <= height - 4) {
        fitted = { lines, size, lineHeight }
        break
      }
    }
    if (!fitted) throw new Error(`${label} is too long to fit. Shorten it before generating the PDF.`)

    context.font = `${fitted.size}px SevaTatkalTelugu, SevaTatkalDevanagari, SevaTatkalNoto`
    const totalHeight = fitted.lines.length * fitted.lineHeight
    const firstBaseline = (height - totalHeight) / 2 + fitted.size * 0.9
    context.fillStyle = '#142d3d'
    fitted.lines.forEach((line, index) => {
      const lineWidth = context.measureText(line).width
      const offset = alignment === 'center' ? (availableWidth - lineWidth) / 2 : alignment === 'right' ? availableWidth - lineWidth : 0
      context.fillText(line, 4 + offset, firstBaseline + index * fitted.lineHeight)
    })
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((result) => result ? resolve(result) : reject(new Error('Could not render the text overlay.')), 'image/png')
    })
    return new Uint8Array(await blob.arrayBuffer())
  }
}
