import type { ImagePreparationDiagnostics, ImagePreprocessing } from '../ocr/ocr-types'

export const MAX_IMAGE_FILE_BYTES = 10 * 1024 * 1024
export const DEFAULT_MAX_DECODED_PIXELS = 24_000_000
export const MAX_OCR_IMAGE_SIDE = 2600

export class ImageInputFailure extends Error {
  readonly category: 'unsupported-file' | 'file-too-large' | 'decode-failed' | 'pixel-limit' | 'invalid-crop'

  constructor(category: 'unsupported-file' | 'file-too-large' | 'decode-failed' | 'pixel-limit' | 'invalid-crop') {
    super(category)
    this.name = 'ImageInputFailure'
    this.category = category
  }
}

export type CropSelection = { left: number; top: number; width: number; height: number }
export type ImageRotation = 0 | 90 | 180 | 270
export type ImageUpscaleFactor = 1 | 1.5 | 2

export function preprocessPixels(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  preprocessing: ImagePreprocessing,
): void {
  if (preprocessing === 'none') return

  if (preprocessing === 'adaptive-threshold') {
    const blockSize = 32
    for (let blockY = 0; blockY < height; blockY += blockSize) {
      for (let blockX = 0; blockX < width; blockX += blockSize) {
        const endY = Math.min(height, blockY + blockSize)
        const endX = Math.min(width, blockX + blockSize)
        let total = 0
        let count = 0
        for (let y = blockY; y < endY; y++) {
          for (let x = blockX; x < endX; x++) {
            const index = (y * width + x) * 4
            total += pixels[index] * 0.299 + pixels[index + 1] * 0.587 + pixels[index + 2] * 0.114
            count++
          }
        }
        const threshold = total / count - 8
        for (let y = blockY; y < endY; y++) {
          for (let x = blockX; x < endX; x++) {
            const index = (y * width + x) * 4
            const gray = pixels[index] * 0.299 + pixels[index + 1] * 0.587 + pixels[index + 2] * 0.114
            const value = gray < threshold ? 0 : 255
            pixels[index] = value
            pixels[index + 1] = value
            pixels[index + 2] = value
            pixels[index + 3] = 255
          }
        }
      }
    }
    return
  }

  for (let index = 0; index < pixels.length; index += 4) {
    if (preprocessing === 'grayscale') {
      const gray = Math.round(pixels[index] * 0.299 + pixels[index + 1] * 0.587 + pixels[index + 2] * 0.114)
      pixels[index] = gray
      pixels[index + 1] = gray
      pixels[index + 2] = gray
      continue
    }
    for (let channel = 0; channel < 3; channel++) {
      pixels[index + channel] = Math.max(0, Math.min(255, Math.round((pixels[index + channel] - 128) * 1.45 + 128)))
    }
  }
}

export function validateImageHeader(fileType: string, fileSize: number, header: Uint8Array): 'image/jpeg' | 'image/png' {
  if (fileSize > MAX_IMAGE_FILE_BYTES) throw new ImageInputFailure('file-too-large')
  if (fileSize <= 0) throw new ImageInputFailure('unsupported-file')
  const isPng = header.length >= 8
    && header[0] === 0x89 && header[1] === 0x50 && header[2] === 0x4e && header[3] === 0x47
    && header[4] === 0x0d && header[5] === 0x0a && header[6] === 0x1a && header[7] === 0x0a
  const isJpeg = header.length >= 3 && header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff
  const actualType = isPng ? 'image/png' : isJpeg ? 'image/jpeg' : null
  if (!actualType || (fileType && fileType !== actualType)) throw new ImageInputFailure('unsupported-file')
  return actualType
}

export function readEncodedImageDimensions(
  type: 'image/jpeg' | 'image/png',
  bytes: Uint8Array,
): { width: number; height: number } | null {
  if (type === 'image/png') {
    if (bytes.length < 24) return null
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
    return { width: view.getUint32(16), height: view.getUint32(20) }
  }

  const startOfFrameMarkers = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf])
  let offset = 2
  while (offset + 3 < bytes.length) {
    if (bytes[offset] !== 0xff) {
      offset++
      continue
    }
    let markerOffset = offset
    while (bytes[markerOffset] === 0xff) markerOffset++
    const marker = bytes[markerOffset]
    if (marker === undefined || marker === 0xda || marker === 0xd9) return null
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      offset = markerOffset + 1
      continue
    }
    const segmentLength = (bytes[markerOffset + 1] << 8) | bytes[markerOffset + 2]
    if (segmentLength < 2 || markerOffset + segmentLength + 1 > bytes.length) return null
    if (startOfFrameMarkers.has(marker)) {
      return {
        height: (bytes[markerOffset + 4] << 8) | bytes[markerOffset + 5],
        width: (bytes[markerOffset + 6] << 8) | bytes[markerOffset + 7],
      }
    }
    offset = markerOffset + segmentLength + 1
  }
  return null
}

function validateCrop(crop: CropSelection): void {
  const values = [crop.left, crop.top, crop.width, crop.height]
  if (values.some((value) => !Number.isFinite(value))
    || crop.left < 0 || crop.top < 0 || crop.width <= 0 || crop.height <= 0
    || crop.left + crop.width > 100 || crop.top + crop.height > 100) {
    throw new ImageInputFailure('invalid-crop')
  }
}

type DecodedImage = { source: CanvasImageSource; width: number; height: number; close: () => void }

async function decodeImage(file: File): Promise<DecodedImage> {
  let objectUrl: string | null = null
  try {
    if (typeof createImageBitmap === 'function') {
      const bitmap = await createImageBitmap(file)
      return { source: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() }
    }
    objectUrl = URL.createObjectURL(file)
    const image = new Image()
    image.src = objectUrl
    await image.decode()
    return {
      source: image,
      width: image.naturalWidth,
      height: image.naturalHeight,
      close: () => {
        if (objectUrl) URL.revokeObjectURL(objectUrl)
      },
    }
  } catch {
    if (objectUrl) URL.revokeObjectURL(objectUrl)
    throw new ImageInputFailure('decode-failed')
  }
}

export async function inspectImageFile(
  file: File,
  maxDecodedPixels = DEFAULT_MAX_DECODED_PIXELS,
): Promise<{ type: 'image/jpeg' | 'image/png'; width: number; height: number }> {
  if (file.size > MAX_IMAGE_FILE_BYTES) throw new ImageInputFailure('file-too-large')
  if (file.size <= 0) throw new ImageInputFailure('unsupported-file')
  const contents = new Uint8Array(await file.arrayBuffer())
  const type = validateImageHeader(file.type, file.size, contents.subarray(0, 8))
  const dimensions = readEncodedImageDimensions(type, contents)
  if (!dimensions || dimensions.width <= 0 || dimensions.height <= 0) {
    throw new ImageInputFailure('decode-failed')
  }
  if (dimensions.width * dimensions.height > maxDecodedPixels) throw new ImageInputFailure('pixel-limit')
  return { type, ...dimensions }
}

function sharpnessVariance(canvas: HTMLCanvasElement): number {
  const side = 160
  const sample = document.createElement('canvas')
  sample.width = side
  sample.height = side
  const context = sample.getContext('2d', { willReadFrequently: true })
  if (!context) throw new ImageInputFailure('decode-failed')
  context.drawImage(canvas, 0, 0, side, side)
  const { data } = context.getImageData(0, 0, side, side)
  const gray = new Float32Array(side * side)
  for (let index = 0; index < gray.length; index++) {
    const pixel = index * 4
    gray[index] = data[pixel] * 0.299 + data[pixel + 1] * 0.587 + data[pixel + 2] * 0.114
  }
  let sum = 0
  let sumSquares = 0
  let count = 0
  for (let y = 1; y < side - 1; y++) {
    for (let x = 1; x < side - 1; x++) {
      const index = y * side + x
      const value = gray[index - side] + gray[index - 1] - (4 * gray[index]) + gray[index + 1] + gray[index + side]
      sum += value
      sumSquares += value * value
      count++
    }
  }
  const average = sum / count
  return Math.max(0, sumSquares / count - average * average)
}

export async function prepareImageForOcr(
  file: File,
  crop: CropSelection,
  rotationDegrees: ImageRotation,
  maxDecodedPixels = DEFAULT_MAX_DECODED_PIXELS,
  options: { preprocessing?: ImagePreprocessing; upscaleFactor?: ImageUpscaleFactor } = {},
): Promise<{ canvas: HTMLCanvasElement; diagnostics: ImagePreparationDiagnostics }> {
  const preprocessing = options.preprocessing ?? 'none'
  const upscaleFactor = options.upscaleFactor ?? 1
  validateCrop(crop)
  await inspectImageFile(file, maxDecodedPixels)
  const decoded = await decodeImage(file)
  try {
    if (decoded.width * decoded.height > maxDecodedPixels) throw new ImageInputFailure('pixel-limit')
    const cropX = Math.floor(decoded.width * crop.left / 100)
    const cropY = Math.floor(decoded.height * crop.top / 100)
    const cropWidth = Math.max(1, Math.floor(decoded.width * crop.width / 100))
    const cropHeight = Math.max(1, Math.floor(decoded.height * crop.height / 100))
    if (cropX + cropWidth > decoded.width || cropY + cropHeight > decoded.height) {
      throw new ImageInputFailure('invalid-crop')
    }
    const cropped = document.createElement('canvas')
    cropped.width = cropWidth
    cropped.height = cropHeight
    const cropContext = cropped.getContext('2d')
    if (!cropContext) throw new ImageInputFailure('decode-failed')
    cropContext.drawImage(decoded.source, cropX, cropY, cropWidth, cropHeight, 0, 0, cropWidth, cropHeight)

    const rotatedWidth = rotationDegrees === 90 || rotationDegrees === 270 ? cropHeight : cropWidth
    const rotatedHeight = rotationDegrees === 90 || rotationDegrees === 270 ? cropWidth : cropHeight
    const scale = Math.min(upscaleFactor, MAX_OCR_IMAGE_SIDE / Math.max(rotatedWidth, rotatedHeight))
    const outputWidth = Math.max(1, Math.round(rotatedWidth * scale))
    const outputHeight = Math.max(1, Math.round(rotatedHeight * scale))
    const canvas = document.createElement('canvas')
    canvas.width = outputWidth
    canvas.height = outputHeight
    const context = canvas.getContext('2d')
    if (!context) throw new ImageInputFailure('decode-failed')
    context.imageSmoothingEnabled = true
    context.imageSmoothingQuality = 'high'
    context.translate(outputWidth / 2, outputHeight / 2)
    context.rotate(rotationDegrees * Math.PI / 180)
    const drawWidth = Math.round(cropWidth * scale)
    const drawHeight = Math.round(cropHeight * scale)
    context.drawImage(cropped, -drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight)
    if (preprocessing !== 'none') {
      const imageData = context.getImageData(0, 0, outputWidth, outputHeight)
      preprocessPixels(imageData.data, outputWidth, outputHeight, preprocessing)
      context.putImageData(imageData, 0, 0)
    }

    const sharpnessScore = sharpnessVariance(canvas)
    const qualityWarnings = [
      ...(Math.min(decoded.width, decoded.height) < 800 ? ['The source image is small; fine print may be difficult to read.'] : []),
      ...(sharpnessScore < 18 ? ['The image may be blurry; retake it in focus if the text is unclear.'] : []),
    ]
    return {
      canvas,
      diagnostics: {
        sourceWidth: decoded.width,
        sourceHeight: decoded.height,
        croppedWidth: cropWidth,
        croppedHeight: cropHeight,
        outputWidth,
        outputHeight,
        rotationDegrees,
        crop: { ...crop },
        preprocessing,
        upscaleFactor,
        sharpnessScore,
        qualityWarnings,
      },
    }
  } finally {
    decoded.close()
  }
}
