import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'

describe('Amplify Gen 3 configuration', () => {
  it('defines a static Vite build and the SPA fallback without backend or header configuration', async () => {
    const source = await readFile(new URL('../../amplify.jsonc', import.meta.url), 'utf8')
    const config = JSON.parse(source) as {
      name: string
      deploy: { install: string; build: string; output_directory: string }
      spa_fallback: string
      backend?: unknown
      headers?: unknown
    }

    expect(config).toMatchObject({
      name: 'sevatatkal-ai',
      deploy: {
        install: 'npm ci',
        build: 'npm run build',
        output_directory: 'dist',
      },
      spa_fallback: '/index.html',
    })
    expect(config.backend).toBeUndefined()
    expect(config.headers).toBeUndefined()
  })

  it('excludes local credentials, documents, fixtures and unapproved audio from deployment uploads', async () => {
    const ignore = await readFile(new URL('../../.amplifyignore', import.meta.url), 'utf8')
    for (const path of [
      '.env*',
      '.aws/',
      '.secrets/',
      'local-forms/',
      'tests/fixtures/',
      'public/tests/',
      'public/audio/',
      'docs/*screenshot.png',
    ]) {
      expect(ignore).toContain(path)
    }
  })
})
