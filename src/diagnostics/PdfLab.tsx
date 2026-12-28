import { useEffect, useRef, useState } from 'react'
import type { InterfaceLanguage } from '../i18n'
import { generateSamplePdf } from './pdf'
import type { SampleValues } from './samples'

export function PdfLab({ language, confirmed }: { language: InterfaceLanguage; confirmed: SampleValues }) {
  const [url, setUrl] = useState<string | null>(null)
  const [status, setStatus] = useState('Ready to generate a fictional sample.')
  const [busy, setBusy] = useState(false)
  const urlRef = useRef<string | null>(null)
  const mountedRef = useRef(false)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    }
  }, [])

  function clearGenerated() {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    urlRef.current = null
    setUrl(null)
  }

  async function generate() {
    clearGenerated()
    setBusy(true)
    setStatus('Generating the PDF in your browser…')
    try {
      const bytes = await generateSamplePdf(confirmed)
      if (!mountedRef.current) return
      const copy = new Uint8Array(bytes)
      const next = URL.createObjectURL(new Blob([copy.buffer], { type: 'application/pdf' }))
      urlRef.current = next
      setUrl(next)
      setStatus('PDF generated. Open it and visually verify every field and the blank signature.')
    } catch (error) {
      if (mountedRef.current) setStatus(`PDF generation failed: ${error instanceof Error ? error.message : 'Unknown error.'}`)
    } finally {
      if (mountedRef.current) setBusy(false)
    }
  }

  return (
    <section className="diagnostic-card lab" aria-labelledby="pdf-lab-heading">
      <h2 id="pdf-lab-heading">4. Generate, preview and download PDF</h2>
      <p>Use fictional data only. This creates a synthetic, unsigned document in your browser; no government PDF is modified.</p>
      {Object.values(confirmed).some((value) => !value) && <p className="lab-warning"><strong>Incomplete draft:</strong> Unconfirmed and empty fields will be blank in the PDF.</p>}
      <p>Only confirmed values from the review section are included.</p>
      <p><strong>Rendering strategy:</strong> fixed coordinates with locally hosted Noto fonts and high-resolution browser Canvas text overlays. Overlay text is not searchable or screen-reader accessible; review the editable values above.</p>
      <p role="status" aria-live="polite">{status}</p>
      <div className="lab-actions">
        <button type="button" className="button button-primary" disabled={busy} onClick={generate}>{busy ? 'Generating…' : 'Generate filled PDF'}</button>
        {url && <><a className="button button-secondary" href={url} target="_blank" rel="noreferrer">Open generated PDF</a><a className="button button-secondary" href={url} download={`sevatatkal-synthetic-${language}.pdf`}>Download generated PDF</a></>}
      </div>
      <p>Indic shaping and positioning require manual visual verification; successful generation does not establish correct rendering.</p>
    </section>
  )
}
