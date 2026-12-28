import type { InterfaceLanguage } from '../i18n'

export interface LocalAudioCallbacks {
  onStart: () => void
  onEnd: () => void
  onError: (error: string) => void
}

export type LocalAudioStartResult =
  | { status: 'started' }
  | { status: 'unavailable' }
  | { status: 'unsupported' }
  | { status: 'error'; message: string }

interface ActiveAudio {
  generation: number
  element: HTMLAudioElement
  callbacks: LocalAudioCallbacks
  started: boolean
  timer: number | null
}

const supportedAudioExtension = /\.(?:mp3|m4a|ogg|wav|webm)$/iu
const playbackTimeoutMs = 60_000

export class LocalAudioPlaybackAdapter {
  private generation = 0
  private active: ActiveAudio | null = null

  play(
    source: string | undefined,
    language: InterfaceLanguage,
    questionId: string | undefined,
    callbacks: LocalAudioCallbacks,
  ): LocalAudioStartResult {
    if (!source || !questionId) return { status: 'unavailable' }
    if (typeof window === 'undefined' || typeof Audio !== 'function') return { status: 'unsupported' }
    const url = this.resolveLocalSource(source, language, questionId)
    if (!url) return { status: 'error', message: 'Audio source is not an allowlisted local question recording.' }

    this.stop()
    let element: HTMLAudioElement
    try {
      element = new Audio(url.href)
    } catch (error) {
      return { status: 'error', message: error instanceof Error ? error.message : String(error) }
    }
    const active: ActiveAudio = {
      generation: ++this.generation,
      element,
      callbacks,
      started: false,
      timer: null,
    }
    this.active = active
    active.element.preload = 'none'
    active.element.onplay = () => {
      if (!this.isCurrent(active) || active.started) return
      active.started = true
      active.callbacks.onStart()
    }
    active.element.onended = () => {
      if (!this.isCurrent(active)) return
      this.finish(active)
      active.callbacks.onEnd()
    }
    active.element.onerror = () => {
      if (!this.isCurrent(active)) return
      this.finish(active)
      active.callbacks.onError('recorded-audio-failed')
    }
    active.timer = window.setTimeout(() => {
      if (!this.isCurrent(active)) return
      this.finish(active)
      active.element.pause()
      active.element.removeAttribute('src')
      active.callbacks.onError('recorded-audio-timeout')
    }, playbackTimeoutMs)
    try {
      void active.element.play().catch((error: unknown) => {
        if (!this.isCurrent(active)) return
        this.finish(active)
        active.callbacks.onError(error instanceof Error ? error.message : String(error))
      })
      return { status: 'started' }
    } catch (error) {
      this.finish(active)
      return { status: 'error', message: error instanceof Error ? error.message : String(error) }
    }
  }

  private resolveLocalSource(
    source: string,
    language: InterfaceLanguage,
    questionId: string,
  ): URL | null {
    if (!/^[\w.-]+$/u.test(questionId)) return null
    const base = new URL(import.meta.env.BASE_URL, window.location.origin)
    const audioRoot = new URL('audio/', base)
    let url: URL
    try {
      url = new URL(source, base)
    } catch {
      return null
    }
    const relativePath = url.pathname.startsWith(audioRoot.pathname)
      ? url.pathname.slice(audioRoot.pathname.length)
      : ''
    if (url.origin !== window.location.origin || url.search || url.hash
      || !relativePath.startsWith(`${language}/`)
      || relativePath.slice(language.length + 1).replace(supportedAudioExtension, '') !== questionId
      || !supportedAudioExtension.test(relativePath)) return null
    return url
  }

  private isCurrent(active: ActiveAudio): boolean {
    return this.active === active && this.generation === active.generation
  }

  private finish(active: ActiveAudio): void {
    if (!this.isCurrent(active)) return
    if (active.timer !== null) window.clearTimeout(active.timer)
    active.timer = null
    active.element.onplay = null
    active.element.onended = null
    active.element.onerror = null
    this.active = null
    this.generation++
  }

  stop(): void {
    const active = this.active
    this.generation++
    this.active = null
    if (!active) return
    active.element.onplay = null
    active.element.onended = null
    active.element.onerror = null
    if (active.timer !== null) window.clearTimeout(active.timer)
    active.element.pause()
    active.element.removeAttribute('src')
  }

  dispose(): void {
    this.stop()
  }
}
