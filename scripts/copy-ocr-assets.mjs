import { copyFileSync, mkdirSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'

const root = process.cwd()
const outputRoot = join(root, 'public', 'ocr')
const files = [
  ['node_modules/tesseract.js/dist/worker.min.js', 'worker.min.js'],
  ...[
    'tesseract-core-lstm.wasm',
    'tesseract-core-lstm.wasm.js',
    'tesseract-core-simd-lstm.wasm',
    'tesseract-core-simd-lstm.wasm.js',
    'tesseract-core-relaxedsimd-lstm.wasm',
    'tesseract-core-relaxedsimd-lstm.wasm.js',
  ].map((file) => [`node_modules/tesseract.js-core/${file}`, `core/${file}`]),
  ...['eng', 'hin', 'tel'].map((language) => [
    `node_modules/@tesseract.js-data/${language}/4.0.0_best_int/${language}.traineddata.gz`,
    `lang/${language}.traineddata.gz`,
  ]),
  ...['eng', 'hin', 'tel'].map((language) => [
    `node_modules/@tesseract.js-data/${language}/4.0.0/${language}.traineddata.gz`,
    `lang-standard/${language}.traineddata.gz`,
  ]),
]

for (const [sourceRelative, outputRelative] of files) {
  const source = resolve(root, sourceRelative)
  const destination = join(outputRoot, outputRelative)
  statSync(source)
  mkdirSync(dirname(destination), { recursive: true })
  copyFileSync(source, destination)
}

const totalBytes = files.reduce((total, [, relative]) => total + statSync(join(outputRoot, relative)).size, 0)
console.info(`Prepared ${files.length} same-origin OCR assets (${totalBytes} bytes).`)
