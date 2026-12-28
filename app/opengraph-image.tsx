import { ImageResponse } from 'next/og'

import { site } from '@/lib/site'

export const alt = site.name
export const size = {
  width: 1200,
  height: 630
}
export const contentType = 'image/png'

async function loadGoogleFont(text: string): Promise<ArrayBuffer | null> {
  try {
    const cssRes = await fetch(
      `https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@600&text=${encodeURIComponent(text)}`,
      { signal: AbortSignal.timeout(4000) }
    )
    if (!cssRes.ok) return null
    const css = await cssRes.text()
    const match = css.match(
      /src:\s*url\(([^)]+)\)\s*format\(['"](?:opentype|truetype|woff2?)['"]\)/
    )
    const fontUrl = match?.[1]
    if (!fontUrl) return null
    const fontRes = await fetch(fontUrl, { signal: AbortSignal.timeout(4000) })
    if (!fontRes.ok) return null
    return await fontRes.arrayBuffer()
  } catch {
    return null
  }
}

export default async function OpenGraphImage() {
  const headline = site.name
  const subtitle = 'Engineering Notes // Systems, AI Agents & Dev Tools'
  const fontData = await loadGoogleFont(`${headline} ${subtitle}`)

  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        backgroundColor: '#07080a',
        backgroundImage:
          'radial-gradient(rgba(255,255,255,0.08) 1px, transparent 1px)',
        backgroundSize: '28px 28px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '64px',
        fontFamily: fontData ? '"Noto Sans SC", monospace' : 'monospace',
        color: '#e6e8eb'
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid rgba(255,255,255,0.12)',
          paddingBottom: '22px',
          fontSize: '24px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ color: '#3cff9e' }}>gaoyang@lgysh</span>
          <span style={{ color: '#8b929c' }}>:</span>
          <span style={{ color: '#5ee7ff' }}>~</span>
          <span style={{ color: '#8b929c' }}>$ whoami</span>
        </div>
        <span style={{ color: '#3cff9e', fontSize: '20px' }}>● ONLINE</span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <div
          style={{
            fontSize: '74px',
            fontWeight: 700,
            color: '#ffffff',
            letterSpacing: '-0.03em',
            lineHeight: 1.1
          }}
        >
          {headline}
        </div>
        <div
          style={{
            fontSize: '28px',
            color: '#8b929c',
            lineHeight: 1.4
          }}
        >
          {subtitle}
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderTop: '1px solid rgba(255,255,255,0.12)',
          paddingTop: '22px',
          fontSize: '22px',
          color: '#8b929c'
        }}
      >
        <span style={{ color: '#3cff9e' }}>https://{site.domain}</span>
        <span>Next.js 16 • Notion Sync • Terminal Edition</span>
      </div>
    </div>,
    {
      ...size,
      fonts: fontData
        ? [
            {
              name: 'Noto Sans SC',
              data: fontData,
              weight: 600,
              style: 'normal'
            }
          ]
        : undefined
    }
  )
}
