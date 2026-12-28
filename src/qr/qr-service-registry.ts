import type { InterfaceLanguage } from '../i18n'
import { formTemplateRegistry } from '../templates/registry'

export type QrServiceAvailability = 'available' | 'information-only'

export interface QrService {
  id: string
  name: Readonly<Record<InterfaceLanguage, string>>
  jurisdiction: string
  description: Readonly<Record<InterfaceLanguage, string>>
  supportedLanguages: readonly InterfaceLanguage[]
  availability: QrServiceAvailability
  destinationRoute: string
}

const demoService: QrService = {
  id: 'demo',
  name: {
    'en-US': 'Fictional SevaTatkal AI demo',
    'te-IN': 'కల్పిత SevaTatkal AI నమూనా',
    'hi-IN': 'काल्पनिक SevaTatkal AI डेमो',
  },
  jurisdiction: 'Independent prototype',
  description: {
    'en-US': 'Try a fictional application with optional document scanning, voice or text.',
    'te-IN': 'ఐచ్ఛిక పత్ర స్కానింగ్, వాయిస్ లేదా టెక్స్ట్‌తో కల్పిత దరఖాస్తును ప్రయత్నించండి.',
    'hi-IN': 'वैकल्पिक दस्तावेज़ स्कैन, आवाज़ या टेक्स्ट के साथ काल्पनिक आवेदन आज़माएँ।',
  },
  supportedLanguages: ['en-US', 'te-IN', 'hi-IN'],
  availability: 'available',
  destinationRoute: '/apply/demo',
}

const governmentServices: readonly QrService[] = formTemplateRegistry.map((template) => ({
  id: template.templateId,
  name: {
    'en-US': template.display?.applicationName ?? template.source.name,
    'te-IN': template.display?.applicationName ?? template.source.name,
    'hi-IN': template.display?.applicationName ?? template.source.name,
  },
  jurisdiction: template.display?.region ?? template.country,
  description: {
    'en-US': template.display?.description ?? '',
    'te-IN': template.display?.description ?? '',
    'hi-IN': template.display?.description ?? '',
  },
  supportedLanguages: template.inputLanguages,
  availability: 'information-only',
  destinationRoute: `/forms/${template.templateId}`,
}))

export const qrServiceRegistry: readonly QrService[] = [demoService, ...governmentServices]

export type QrEntryError = 'unknown-service' | 'unsupported-language' | 'unsupported-parameters'

export interface QrEntryResolution {
  service: QrService | null
  language: InterfaceLanguage | null
  error: QrEntryError | null
}

export function resolveQrService(serviceId: string): QrService | null {
  return qrServiceRegistry.find((service) => service.id === serviceId) ?? null
}

export function resolveQrEntry(serviceId: string | undefined, query: string): QrEntryResolution {
  const service = serviceId ? resolveQrService(serviceId) : null
  if (!service) return { service: null, language: null, error: 'unknown-service' }

  const parameters = new URLSearchParams(query)
  const keys = [...parameters.keys()]
  if (keys.some((key) => key !== 'lang') || parameters.getAll('lang').length > 1) {
    return { service, language: null, error: 'unsupported-parameters' }
  }

  const requestedLanguage = parameters.get('lang')
  if (requestedLanguage === null) return { service, language: null, error: null }
  if (!service.supportedLanguages.includes(requestedLanguage as InterfaceLanguage)) {
    return { service, language: null, error: 'unsupported-language' }
  }
  return { service, language: requestedLanguage as InterfaceLanguage, error: null }
}

function validateOrigin(value: string): string {
  let url: URL
  try {
    url = new URL(value)
  } catch {
    throw new Error('The poster origin must be a valid trusted URL.')
  }
  const isLoopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  if ((url.protocol !== 'https:' && !(url.protocol === 'http:' && isLoopback))
    || url.username
    || url.password
    || url.pathname !== '/'
    || url.search
    || url.hash) {
    throw new Error('Use an HTTPS application origin or a localhost origin without a path.')
  }
  return url.origin
}

export function getTrustedPosterOrigin(currentOrigin: string, configuredOrigin?: string): string {
  return validateOrigin(configuredOrigin?.trim() || currentOrigin)
}

export function buildServiceStartUrl(
  serviceId: string,
  language: InterfaceLanguage,
  trustedOrigin: string,
): string {
  const service = resolveQrService(serviceId)
  if (!service) throw new Error(`Unknown QR service: ${serviceId}.`)
  if (!service.supportedLanguages.includes(language)) {
    throw new Error(`Service ${serviceId} does not support ${language}.`)
  }
  const origin = validateOrigin(trustedOrigin)
  const url = new URL(`/start/${encodeURIComponent(service.id)}`, origin)
  url.searchParams.set('lang', language)
  return url.toString()
}

export function initialQrLanguage(pathname: string, query: string): InterfaceLanguage {
  if (!pathname.startsWith('/start/')) return 'en-US'
  const serviceId = pathname.slice('/start/'.length).split('/')[0]
  const result = resolveQrEntry(serviceId, query)
  return result.error ? 'en-US' : result.language ?? 'en-US'
}
