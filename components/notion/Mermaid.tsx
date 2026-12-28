'use client'

import { useEffect, useId, useRef, useState } from 'react'

import { CopyButton } from './CopyButton'

let renderQueue: Promise<void> = Promise.resolve()

function enqueueMermaidRender<T>(task: () => Promise<T>): Promise<T> {
  const result = renderQueue.then(task, task)
  renderQueue = result.then(
    () => undefined,
    () => undefined
  )
  return result
}

export function Mermaid({
  code,
  fallbackHtml,
  caption
}: {
  code: string
  fallbackHtml: string
  caption?: React.ReactNode
}) {
  const reactId = useId().replaceAll(/[^a-zA-Z0-9_-]/g, '')
  const renderCountRef = useRef(0)
  const [svg, setSvg] = useState<string | null>(null)
  const [hasError, setHasError] = useState(false)
  const [showSource, setShowSource] = useState(false)

  useEffect(() => {
    let cancelled = false
    const renderId = `mermaid-${reactId}-${++renderCountRef.current}`

    void enqueueMermaidRender(async () => {
      try {
        const { default: mermaid } = await import('mermaid')
        if (cancelled) return

        mermaid.initialize({
          startOnLoad: false,
          securityLevel: 'strict',
          theme: 'dark',
          themeVariables: {
            darkMode: true,
            background: '#0d0f12',
            primaryColor: '#13161b',
            primaryTextColor: '#e6e8eb',
            primaryBorderColor: '#3cff9e',
            lineColor: '#5ee7ff',
            secondaryColor: '#171c24',
            tertiaryColor: '#0d0f12',
            fontFamily: 'var(--font-geist-mono), monospace'
          }
        })

        const { svg: renderedSvg } = await mermaid.render(renderId, code)
        if (!cancelled) {
          setSvg(renderedSvg)
          setHasError(false)
        }
      } catch (err) {
        console.warn('mermaid render error', err)
        if (!cancelled) {
          setSvg(null)
          setHasError(true)
        }
      }
    })

    return () => {
      cancelled = true
    }
  }, [code, reactId])

  return (
    <figure className='my-6'>
      <div className='rounded-lg border border-white/10 bg-surface overflow-hidden'>
        <div className='flex items-center justify-between gap-2 px-3.5 py-2 border-b border-white/8 bg-surface-2/80'>
          <div className='flex items-center gap-2'>
            <span className='inline-flex items-center gap-1.5'>
              <span className='size-2.5 rounded-full bg-white/15' />
              <span className='size-2.5 rounded-full bg-white/15' />
              <span className='size-2.5 rounded-full bg-accent/60' />
            </span>
            <span className='font-mono text-[11px] uppercase tracking-wider text-accent'>
              mermaid
            </span>
          </div>
          <div className='flex items-center gap-2'>
            {!hasError && (
              <button
                type='button'
                onClick={() => setShowSource((v) => !v)}
                className='font-mono text-[11px] px-2 py-0.5 rounded border border-white/10 bg-white/4 text-muted hover:text-text hover:border-white/25 transition-colors cursor-pointer'
              >
                {showSource ? 'diagram' : 'source'}
              </button>
            )}
            <CopyButton text={code} />
          </div>
        </div>

        {showSource || hasError ? (
          <div
            className='notion-shiki overflow-x-auto p-4 text-[13px] leading-relaxed font-mono'
            dangerouslySetInnerHTML={{ __html: fallbackHtml }}
          />
        ) : svg ? (
          <div
            className='p-5 overflow-x-auto flex justify-center [&_svg]:max-w-full [&_svg]:h-auto'
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        ) : (
          <div className='min-h-28 flex items-center justify-center font-mono text-xs text-muted'>
            rendering mermaid diagram…
          </div>
        )}
      </div>
      {caption && (
        <figcaption className='mt-2 text-center font-mono text-xs text-muted'>
          {caption}
        </figcaption>
      )}
    </figure>
  )
}
