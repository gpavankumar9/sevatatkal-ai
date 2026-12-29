import { rm } from 'node:fs/promises'

await Promise.all([
  rm('dist/tests', { recursive: true, force: true }),
  rm('dist/screenshots', { recursive: true, force: true }),
])
