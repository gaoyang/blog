'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'

import { useTerminal } from './TerminalProvider'

function formatClock(date: Date): string {
  const h = String(date.getHours()).padStart(2, '0')
  const m = String(date.getMinutes()).padStart(2, '0')
  const s = String(date.getSeconds()).padStart(2, '0')
  return `${h}:${m}:${s}`
}

export function StatusLine({ postCount }: { postCount: number }) {
  const pathname = usePathname()
  const { crtEnabled, toggleCrt, setPaletteOpen } = useTerminal()
  const [scrollLabel, setScrollLabel] = useState('TOP')
  const [clock, setClock] = useState<string>('--:--:--')

  useEffect(() => {
    function updateScroll() {
      const doc = document.documentElement
      const max = doc.scrollHeight - window.innerHeight
      if (max <= 10) {
        setScrollLabel('ALL')
        return
      }
      const ratio = window.scrollY / max
      if (ratio <= 0.01) setScrollLabel('TOP')
      else if (ratio >= 0.99) setScrollLabel('BOT')
      else setScrollLabel(`${Math.round(ratio * 100)}%`)
    }

    updateScroll()
    window.addEventListener('scroll', updateScroll, { passive: true })
    window.addEventListener('resize', updateScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', updateScroll)
      window.removeEventListener('resize', updateScroll)
    }
  }, [pathname])

  useEffect(() => {
    setClock(formatClock(new Date()))
    const id = window.setInterval(() => {
      setClock(formatClock(new Date()))
    }, 1000)
    return () => window.clearInterval(id)
  }, [])

  const displayPath = pathname === '/' ? '~/index.sh' : `~${pathname}`

  return (
    <footer
      aria-label='Terminal status bar'
      className='fixed right-0 bottom-0 left-0 z-30 border-t border-white/10 bg-surface/92 backdrop-blur-md font-mono text-[11px] select-none'
    >
      <div className='mx-auto flex max-w-[1200px] items-center justify-between gap-2 px-3 sm:px-6 h-8'>
        <div className='flex items-center gap-2.5 min-w-0'>
          <span className='rounded-xs bg-accent px-1.5 py-0.5 font-bold tracking-wider text-bg'>
            NORMAL
          </span>
          <span className='truncate text-text/90'>{displayPath}</span>
          <span className='hidden md:inline text-white/15'>│</span>
          <span className='hidden md:inline text-muted'>
            posts:<span className='text-cyan ml-1'>{postCount}</span>
          </span>
        </div>

        <div className='flex items-center gap-2.5 shrink-0 text-muted'>
          <button
            type='button'
            onClick={() => setPaletteOpen(true)}
            className='hidden sm:inline hover:text-accent transition-colors cursor-pointer'
          >
            :cmd
          </button>
          <span className='hidden sm:inline text-white/15'>│</span>
          <button
            type='button'
            onClick={toggleCrt}
            aria-pressed={crtEnabled}
            className={`cursor-pointer transition-colors ${
              crtEnabled ? 'text-accent' : 'text-muted hover:text-text'
            }`}
          >
            CRT:{crtEnabled ? 'ON' : 'OFF'}
          </button>
          <span className='text-white/15'>│</span>
          <span className='w-9 text-right text-text/85 tabular-nums'>
            {scrollLabel}
          </span>
          <span className='hidden sm:inline text-white/15'>│</span>
          <span
            className='hidden sm:inline text-muted tabular-nums'
            suppressHydrationWarning
          >
            {clock}
          </span>
        </div>
      </div>
    </footer>
  )
}
