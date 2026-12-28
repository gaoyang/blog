'use client'

import { useEffect, useState } from 'react'

import { optimizeNotionImage } from '@/lib/format'

export function ImageBlock({
  src,
  alt,
  width,
  caption
}: {
  src: string
  alt: string
  width?: number
  caption?: React.ReactNode
}) {
  const [open, setOpen] = useState(false)
  const inlineSrc = optimizeNotionImage(src, 1200) ?? src

  useEffect(() => {
    if (!open) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open])

  return (
    <>
      <figure className='my-7 flex flex-col items-center'>
        <button
          type='button'
          onClick={() => setOpen(true)}
          className='group relative block max-w-full overflow-hidden rounded-lg border border-white/10 bg-surface cursor-zoom-in focus:outline-none focus-visible:ring-1 focus-visible:ring-accent'
          style={width ? { width: `min(100%, ${width}px)` } : undefined}
        >
          <img
            src={inlineSrc}
            alt={alt}
            loading='lazy'
            decoding='async'
            className='block w-full h-auto transition-transform duration-300 group-hover:scale-[1.01]'
          />
          <span className='pointer-events-none absolute right-2.5 bottom-2.5 rounded border border-white/15 bg-bg/80 px-2 py-0.5 font-mono text-[10px] text-muted opacity-0 backdrop-blur-xs transition-opacity group-hover:opacity-100'>
            [zoom]
          </span>
        </button>
        {caption && (
          <figcaption className='mt-2.5 max-w-2xl text-center font-mono text-xs text-muted'>
            {caption}
          </figcaption>
        )}
      </figure>

      {open && (
        <div
          role='dialog'
          aria-modal='true'
          aria-label={alt || 'Image preview'}
          onClick={() => setOpen(false)}
          className='fixed inset-0 z-50 flex items-center justify-center bg-bg/90 p-4 sm:p-8 backdrop-blur-sm cursor-zoom-out'
        >
          <button
            type='button'
            onClick={() => setOpen(false)}
            className='fixed top-4 right-4 rounded border border-white/15 bg-surface px-2.5 py-1 font-mono text-xs text-muted hover:border-accent/50 hover:text-accent cursor-pointer'
          >
            [esc] close
          </button>
          <img
            src={src}
            alt={alt}
            onClick={(e) => e.stopPropagation()}
            className='max-h-[90vh] max-w-[92vw] rounded-lg border border-white/15 bg-surface object-contain shadow-2xl cursor-default'
          />
        </div>
      )}
    </>
  )
}
