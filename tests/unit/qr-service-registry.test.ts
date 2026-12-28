import { describe, expect, it } from 'vitest'
import {
  buildServiceStartUrl,
  getTrustedPosterOrigin,
  qrServiceRegistry,
  resolveQrEntry,
} from '../../src/qr/qr-service-registry'

describe('QR service registry', () => {
  it('keeps the fictional demo available and registered government forms information-only', () => {
    expect(qrServiceRegistry.find((service) => service.id === 'demo')?.availability).toBe('available')
    const governmentServices = qrServiceRegistry.filter((service) => service.id !== 'demo')
    expect(governmentServices).toHaveLength(3)
    expect(governmentServices.every((service) => service.availability === 'information-only')).toBe(true)
    expect(governmentServices.every((service) => service.destinationRoute.startsWith('/forms/'))).toBe(true)
  })

  it('validates service IDs, supported languages and query parameters', () => {
    expect(resolveQrEntry('demo', '?lang=te-IN')).toMatchObject({ language: 'te-IN', error: null })
    expect(resolveQrEntry('demo', '?lang=hi-IN')).toMatchObject({ language: 'hi-IN', error: null })
    expect(resolveQrEntry('demo', '?lang=fr-FR').error).toBe('unsupported-language')
    expect(resolveQrEntry('us-massachusetts-snap', '?lang=te-IN').error).toBe('unsupported-language')
    expect(resolveQrEntry('not-a-service', '').error).toBe('unknown-service')
    expect(resolveQrEntry('demo', '?redirect=https%3A%2F%2Fexample.org').error).toBe('unsupported-parameters')
    expect(resolveQrEntry('demo', '?lang=te-IN&lang=hi-IN').error).toBe('unsupported-parameters')
  })

  it('constructs a QR URL with only the registered route and allowed language', () => {
    const destination = new URL(buildServiceStartUrl('demo', 'te-IN', 'https://services.example'))
    expect(destination.origin).toBe('https://services.example')
    expect(destination.pathname).toBe('/start/demo')
    expect([...destination.searchParams.entries()]).toEqual([['lang', 'te-IN']])
    expect(destination.href).not.toMatch(/aadhaar|applicant|phone|session|redirect/iu)
    expect(() => buildServiceStartUrl('missing', 'en-US', 'https://services.example')).toThrow('Unknown QR service')
  })

  it('accepts only HTTPS deployment origins or loopback origins', () => {
    expect(getTrustedPosterOrigin('http://localhost:5173')).toBe('http://localhost:5173')
    expect(getTrustedPosterOrigin('http://localhost:5173', 'https://services.example')).toBe('https://services.example')
    expect(() => getTrustedPosterOrigin('http://public.example')).toThrow('HTTPS application origin')
    expect(() => getTrustedPosterOrigin('https://services.example', 'https://services.example/path')).toThrow('HTTPS application origin')
  })
})
