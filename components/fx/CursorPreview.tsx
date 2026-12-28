'use client'

import { useEffect, useState } from 'react'

import { optimizeNotionImage } from '@/lib/format'

export interface CursorPreviewTarget {
  cover: string
  title: string
  slug: string
}

export function CursorPreview({
  target
}: {
  target: CursorPreviewTarget | null
}) {
  const [pos, setPos] = useState({ x: 0, y: 0 })
  const [enabled, setEnabled] = useState(false)

  useEffect(() => {
    const finePointer = window.matchMedia(
      '(pointer: fine) and (min-width: 1024px)'
    )
    const update = () => setEnabled(finePointer.matches)
    update()
    finePointer.addEventListener('change', update)
    return () => finePointer.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    if (!enabled) return
    function onPointerMove(e: PointerEvent) {
      const cardW = 288
      const cardH = 190
      const pad = 20
      const x =
        e.clientX + pad + cardW > window.innerWidth
          ? Math.max(12, e.clientX - cardW - pad)
          : e.clientX + pad
      const y =
        e.clientY + pad + cardH > window.innerHeight
          ? Math.max(12, e.clientY - cardH - pad)
          : e.clientY + pad
      setPos({ x, y })
    }
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    return () => window.removeEventListener('pointermove', onPointerMove)
  }, [enabled])

  if (!enabled || !target) return null

  return (
    <div
      aria-hidden='true'
      style={{
        transform: `translate3d(${pos.x}px, ${pos.y}px, 0)`
      }}
      className='pointer-events-none fixed top-0 left-0 z-50 w-72 overflow-hidden rounded-lg border border-accent/40 bg-surface shadow-[0_20px_50px_rgba(0,0,0,0.65)] transition-opacity duration-150'
    >
      <div className='flex items-center justify-between border-b border-white/8 bg-surface-2 px-2.5 py-1 font-mono text-[10px] text-muted'>
        <span className='truncate text-accent'>preview://{target.slug}</span>
        <span>16:9</span>
      </div>
      <div className='relative aspect-video w-full overflow-hidden bg-bg'>
        <img
          src={optimizeNotionImage(target.cover, 480) ?? target.cover}
          alt=''
          decoding='async'
          className='size-full object-cover brightness-95 contrast-105'
        />
        <div className='scanline-overlay absolute inset-0 opacity-60' />
      </div>
    </div>
  )
}
