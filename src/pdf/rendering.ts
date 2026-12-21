import fontkit from '@pdf-lib/fontkit'

export async function createTextOverlayRenderer() {
  if (typeof document === 'undefined' || !('fonts' in document) || typeof FontFace === 'undefined') throw new Error('This browser cannot load the required Noto fonts.')
  const fonts: ReturnType<typeof fontkit.create>[] = []
  for (const [family, file] of [
    ['FormBridgeNoto', 'NotoSans.ttf'],
    ['FormBridgeTelugu', 'NotoSansTelugu.ttf'],
    ['FormBridgeDevanagari', 'NotoSansDevanagari.ttf'],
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
    context.font = `${fontSize}px FormBridgeTelugu, FormBridgeDevanagari, FormBridgeNoto`
    context.textBaseline = 'alphabetic'
    const metrics = context.measureText(text)
    const left = Math.max(0, metrics.actualBoundingBoxLeft)
    const right = Math.max(metrics.width, metrics.actualBoundingBoxRight)
    const top = metrics.actualBoundingBoxAscent
    const bottom = metrics.actualBoundingBoxDescent
    if (![left, right, top, bottom].every(Number.isFinite) || right + left > width - 8 || top + bottom > height - 4) {
      throw new Error(`${label} is too long to fit. Shorten it before generating the PDF.`)
    }
    const space = width - 8 - right - left
    const offset = alignment === 'center' ? space / 2 : alignment === 'right' ? space : 0
    context.fillStyle = '#142d3d'
    context.fillText(text, 4 + left + offset, (height + top - bottom) / 2)
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((result) => result ? resolve(result) : reject(new Error('Could not render the text overlay.')), 'image/png')
    })
    return new Uint8Array(await blob.arrayBuffer())
  }
}
