import { createHash } from 'node:crypto'

const suppliedUrl = process.argv[2]
if (!suppliedUrl) {
  throw new Error('Provide the HTTPS Visit URL printed by the successful Amplify Gen 3 deployment.')
}

const origin = new URL(suppliedUrl)
if (origin.protocol !== 'https:' || origin.pathname !== '/' || origin.search || origin.hash) {
  throw new Error('The deployment URL must be an HTTPS origin without a path, query, or fragment.')
}

async function get(path) {
  const response = await fetch(new URL(path, origin), { redirect: 'follow' })
  if (new URL(response.url).protocol !== 'https:') {
    throw new Error(`${path} did not remain on HTTPS (final URL: ${response.url}).`)
  }
  return response
}

for (const path of [
  '/',
  '/apply/demo',
  '/start/demo?lang=te-IN',
  '/telangana-income-certificate-demo?lang=te-IN',
  '/start/in-telangana-income-certificate?lang=te-IN',
  '/privacy',
]) {
  const response = await get(path)
  const contentType = response.headers.get('content-type') ?? ''
  if (response.status !== 200 || !contentType.includes('text/html')) {
    throw new Error(`${path} expected HTTPS HTML 200; received ${response.status} (${contentType}).`)
  }
  console.log(`PASS ${path}: HTTPS ${response.status}, ${contentType}`)
}

const headersResponse = await get('/')
const strictTransportSecurity = headersResponse.headers.get('strict-transport-security')
const contentTypeOptions = headersResponse.headers.get('x-content-type-options')
if (!strictTransportSecurity?.includes('max-age=')) {
  throw new Error('The deployed response is missing Strict-Transport-Security.')
}
if (contentTypeOptions?.toLowerCase() !== 'nosniff') {
  throw new Error('The deployed response is missing X-Content-Type-Options: nosniff.')
}
console.log(`PASS security headers: HSTS ${strictTransportSecurity}; X-Content-Type-Options ${contentTypeOptions}`)

const missingAssets = [
  '/assets/__amplify-missing-smoke__.js',
  '/images/__amplify-missing-smoke__.png',
  '/ocr/__amplify-missing-smoke__.wasm',
  '/tests/fixtures/synthetic-application.pdf',
  '/local-forms/IncomeGeneralApplicationForm.pdf',
  '/screenshots/sevatatkal-desktop.png',
  '/audio/te-IN/__unapproved-amplify-smoke__.mp3',
]
for (const path of missingAssets) {
  const response = await get(path)
  const contentType = response.headers.get('content-type') ?? ''
  if (response.status !== 404 || contentType.includes('text/html')) {
    throw new Error(`${path} expected a non-HTML 404; received ${response.status} (${contentType}).`)
  }
  console.log(`PASS ${path}: HTTPS 404, ${contentType}`)
}

if (process.argv.includes('--expect-hosted-template')) {
  const path = '/forms/approved/telangana-income.pdf'
  const response = await get(path)
  const bytes = Buffer.from(await response.arrayBuffer())
  const hash = createHash('sha256').update(bytes).digest('hex')
  if (response.status !== 200 || new URL(response.url).origin !== origin.origin
    || !response.headers.get('content-type')?.toLowerCase().includes('application/pdf')
    || hash !== '8cf8af22caa17bebebd1b1b634b8dd79d1e1726bcac0b4a86ede0ffbbfc8b522') {
    throw new Error('Hosted blank form verification failed: expected the exact same-origin PDF.')
  }
  console.log('PASS hosted blank form: HTTPS 200, application/pdf, verified SHA-256.')
}

const contentSecurityPolicy = headersResponse.headers.get('content-security-policy')
console.log(contentSecurityPolicy
  ? 'INFO Content-Security-Policy is present; review its directives for this static app.'
  : 'INFO Content-Security-Policy is absent as expected: Gen 3 does not configure custom headers for a plain static Vite site.')

