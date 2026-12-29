import fontkit from '@pdf-lib/fontkit'
import { fitTextIntoRegions, type PdfTextRegion } from './text-fitting'

export interface TextOverlayRegion extends PdfTextRegion {
  alignment: 'left' | 'center' | 'right'
}

async function canvasPng(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => result ? resolve(result) : reject(new Error('Could not render the text overlay.')), 'image/png')
  })
  return new Uint8Array(await blob.arrayBuffer())
}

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

  const renderTextOverlayRegions = async (
    text: string,
    label: string,
    regions: readonly TextOverlayRegion[],
    fontSize: number,
  ): Promise<Uint8Array[]> => {
    for (const character of text) {
      const codePoint = character.codePointAt(0)!
      if (codePoint === 0x200c || codePoint === 0x200d) continue
      if (!fonts.some((font) => font.hasGlyphForCodePoint(codePoint))) throw new Error(`${label} contains a character not supported by the bundled fonts.`)
    }

    const measurementCanvas = document.createElement('canvas')
    const measurementContext = measurementCanvas.getContext('2d')
    if (!measurementContext) throw new Error('Canvas text rendering is unavailable in this browser.')
    const measure = (value: string, size: number) => {
      measurementContext.font = `${size}px SevaTatkalTelugu, SevaTatkalDevanagari, SevaTatkalNoto`
      return measurementContext.measureText(value).width
    }
    const fitted = fitTextIntoRegions(text, regions, fontSize, measure)
    if (!fitted) throw new Error(`${label} is too long to fit. Shorten it before generating the PDF.`)

    const scale = 4
    return Promise.all(regions.map(async (region, index) => {
      const canvas = document.createElement('canvas')
      canvas.width = Math.ceil(region.width * scale)
      canvas.height = Math.ceil(region.height * scale)
      const context = canvas.getContext('2d')
      if (!context) throw new Error('Canvas text rendering is unavailable in this browser.')
      context.scale(scale, scale)
      context.textBaseline = 'alphabetic'
      context.font = `${fitted.fontSize}px SevaTatkalTelugu, SevaTatkalDevanagari, SevaTatkalNoto`
      context.fillStyle = '#142d3d'
      const lines = fitted.linesByRegion[index]!
      const totalHeight = lines.length * fitted.lineHeight
      const firstBaseline = (region.height - totalHeight) / 2 + fitted.fontSize * 0.9
      const availableWidth = region.width - 8
      lines.forEach((line, lineIndex) => {
        const lineWidth = context.measureText(line).width
        const offset = region.alignment === 'center' ? (availableWidth - lineWidth) / 2 : region.alignment === 'right' ? availableWidth - lineWidth : 0
        context.fillText(line, 4 + offset, firstBaseline + lineIndex * fitted.lineHeight)
      })
      return canvasPng(canvas)
    }))
  }

  return Object.assign(
    async (text: string, label: string, width: number, height: number, fontSize: number, alignment: 'left' | 'center' | 'right'): Promise<Uint8Array> => {
      const [image] = await renderTextOverlayRegions(text, label, [{ width, height, alignment }], fontSize)
      if (!image) throw new Error(`${label} has no usable text area.`)
      return image
    },
    { renderRegions: renderTextOverlayRegions },
  )
}
