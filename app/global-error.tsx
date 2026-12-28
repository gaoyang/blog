'use client'

export default function GlobalError({
  error,
  reset
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <html lang='zh-CN'>
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          backgroundColor: '#07080a',
          color: '#e6e8eb',
          fontFamily:
            'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px'
        }}
      >
        <div
          style={{
            maxWidth: '520px',
            width: '100%',
            border: '1px solid rgba(255,255,255,0.12)',
            borderRadius: '10px',
            backgroundColor: '#0d0f12',
            padding: '24px'
          }}
        >
          <div
            style={{ color: '#ff5ea8', fontSize: '12px', marginBottom: '12px' }}
          >
            KERNEL PANIC // GLOBAL_ERROR
          </div>
          <p style={{ fontSize: '14px', lineHeight: 1.6, margin: '0 0 16px' }}>
            {error.message || 'An unexpected error occurred.'}
          </p>
          <button
            type='button'
            onClick={reset}
            style={{
              background: 'rgba(60,255,158,0.14)',
              border: '1px solid rgba(60,255,158,0.55)',
              color: '#3cff9e',
              padding: '8px 14px',
              borderRadius: '6px',
              fontFamily: 'inherit',
              fontSize: '12px',
              cursor: 'pointer'
            }}
          >
            $ reboot
          </button>
        </div>
      </body>
    </html>
  )
}
