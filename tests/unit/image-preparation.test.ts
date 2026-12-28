import { describe, expect, it } from 'vitest'
import {
  ImageInputFailure,
  MAX_IMAGE_FILE_BYTES,
  inspectImageFile,
  prepareImageForOcr,
  preprocessPixels,
  readEncodedImageDimensions,
  validateImageHeader,
} from '../../src/diagnostics/image-preparation'

function pngBytes(width: number, height: number): Uint8Array {
  const bytes = new Uint8Array(24)
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  const view = new DataView(bytes.buffer)
  view.setUint32(16, width)
  view.setUint32(20, height)
  return bytes
}

describe('OCR image input validation', () => {
  it('accepts JPEG and PNG signatures and rejects mismatched or unsupported files', () => {
    expect(validateImageHeader('image/png', 8, new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe('image/png')
    expect(validateImageHeader('image/jpeg', 3, new Uint8Array([0xff, 0xd8, 0xff]))).toBe('image/jpeg')
    expect(() => validateImageHeader('application/pdf', 8, new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toThrowError(new ImageInputFailure('unsupported-file'))
    expect(() => validateImageHeader('image/png', 8, new Uint8Array([0, 0, 0, 0, 0, 0, 0, 0]))).toThrowError(new ImageInputFailure('unsupported-file'))
  })

  describe('OCR preprocessing variants', () => {
    it('converts source pixels to grayscale and enhances contrast', () => {
      const grayscale = new Uint8ClampedArray([255, 0, 0, 255])
      preprocessPixels(grayscale, 1, 1, 'grayscale')
      expect([...grayscale]).toEqual([76, 76, 76, 255])

      const contrast = new Uint8ClampedArray([200, 200, 200, 255])
      preprocessPixels(contrast, 1, 1, 'contrast')
      expect([...contrast]).toEqual([232, 232, 232, 255])
    })

    it('applies local adaptive thresholding without changing pixels in original mode', () => {
      const pixels = new Uint8ClampedArray([
        10, 10, 10, 255,
        200, 200, 200, 255,
      ])
      const unchanged = [...pixels]
      preprocessPixels(pixels, 2, 1, 'none')
      expect([...pixels]).toEqual(unchanged)
      preprocessPixels(pixels, 2, 1, 'adaptive-threshold')
      expect([...pixels]).toEqual([0, 0, 0, 255, 255, 255, 255, 255])
    })
  })

  it('enforces the 10 MB limit and rejects empty files', () => {
    const header = new Uint8Array([0xff, 0xd8, 0xff])
    expect(validateImageHeader('image/jpeg', MAX_IMAGE_FILE_BYTES, header)).toBe('image/jpeg')
    expect(() => validateImageHeader('image/jpeg', MAX_IMAGE_FILE_BYTES + 1, header)).toThrowError(new ImageInputFailure('file-too-large'))
    expect(() => validateImageHeader('image/jpeg', 0, header)).toThrowError(new ImageInputFailure('unsupported-file'))
  })

  it('reads PNG and JPEG dimensions before decoding and enforces the pixel ceiling', async () => {
    const png = pngBytes(6000, 5000)
    expect(readEncodedImageDimensions('image/png', png)).toEqual({ width: 6000, height: 5000 })
    const jpeg = new Uint8Array(21)
    jpeg.set([0xff, 0xd8, 0xff, 0xc0, 0x00, 0x11, 0x08, 0x03, 0xe8, 0x06, 0x40])
    expect(readEncodedImageDimensions('image/jpeg', jpeg)).toEqual({ width: 1600, height: 1000 })
    const largeImageFile = new Blob([png], { type: 'image/png' }) as File
    await expect(prepareImageForOcr(
      largeImageFile,
      { left: 0, top: 0, width: 100, height: 100 },
      0,
      24_000_000,
    )).rejects.toMatchObject({ category: 'pixel-limit' })
  })

  it('rejects missing encoded dimensions and oversized files during preview prevalidation', async () => {
    const headerOnly = new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])], { type: 'image/png' }) as File
    await expect(inspectImageFile(headerOnly)).rejects.toMatchObject({ category: 'decode-failed' })
    const large = new Blob([new Uint8Array(MAX_IMAGE_FILE_BYTES + 1)], { type: 'image/jpeg' }) as File
    await expect(inspectImageFile(large)).rejects.toMatchObject({ category: 'file-too-large' })
  })
})
