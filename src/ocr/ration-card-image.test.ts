import { describe, expect, it } from 'vitest'
import { cardTextRows, lightCardBounds } from './ration-card-image'

describe('card photo cropping', () => {
  it('removes dark margins while retaining all of a bright landscape card', () => {
    const width = 240, height = 160
    const data = new Uint8ClampedArray(width * height * 4)
    for (let y = 32; y < 128; y++) for (let x = 40; x < 200; x++) {
      const i = (y * width + x) * 4
      data[i] = data[i + 1] = data[i + 2] = 220
      data[i + 3] = 255
    }
    const crop = lightCardBounds(data, width, height)!
    expect(crop.x).toBeLessThan(40)
    expect(crop.y).toBeLessThan(32)
    expect(crop.x + crop.width).toBeGreaterThan(200)
    expect(crop.y + crop.height).toBeGreaterThan(128)
    expect(crop.width).toBeLessThan(width)
  })
  it('retains an already tightly framed image and a dark ambiguous image', () => {
    expect(lightCardBounds(new Uint8ClampedArray(100 * 60 * 4).fill(255), 100, 60)).toBeNull()
    expect(lightCardBounds(new Uint8ClampedArray(100 * 60 * 4), 100, 60)).toBeNull()
  })
})

it('reassembles separated label and value blocks using OCR word coordinates', () => {
  const word = (text: string, x: number, y: number) => ({ text, x, y, width: 20, height: 12 })
  expect(cardTextRows([word('Village', 0, 10), word('Mandal', 0, 40), word('District', 0, 70),
    word(':', 50, 11), word('Example Town', 75, 12), word(':', 50, 41), word('Example Region', 75, 42),
    word(':', 50, 71), word('Example District', 75, 72)])).toBe('Village : Example Town\nMandal : Example Region\nDistrict : Example District')
})
