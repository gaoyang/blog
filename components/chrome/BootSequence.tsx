'use client'

import { useEffect, useState } from 'react'

const BOOT_KEY = 'gy_boot_done'

const BOOT_LINES = [
  {
    delay: 0,
    text: '[  0.002] BIOS lgysh v2.8 :: terminal kernel initializing…',
    tone: 'muted'
  },
  {
    delay: 90,
    text: '[  0.064] MOUNT /notion/blog-posts (swr-cache) ........... OK',
    tone: 'text'
  },
  {
    delay: 180,
    text: '[  0.142] LOAD shiki + katex + mermaid + vector-field .... OK',
    tone: 'text'
  },
  {
    delay: 280,
    text: '[  0.238] ATTACH cmdk(⌘K) + interactive-shell + hud ...... OK',
    tone: 'text'
  },
  {
    delay: 380,
    text: '[  0.340] LOGIN gaoyang@lgysh:~ .......................... READY',
    tone: 'accent'
  }
] as const

export function BootSequence() {
  const [phase, setPhase] = useState<'idle' | 'running' | 'fading' | 'done'>(
    'idle'
  )
  const [visibleCount, setVisibleCount] = useState(0)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setPhase('done')
      return
    }

    try {
      if (window.sessionStorage.getItem(BOOT_KEY) === '1') {
        setPhase('done')
        return
      }
      window.sessionStorage.setItem(BOOT_KEY, '1')
    } catch {
      setPhase('done')
      return
    }

    setPhase('running')
    const timers: number[] = []

    BOOT_LINES.forEach((line, idx) => {
      timers.push(
        window.setTimeout(() => {
          setVisibleCount(idx + 1)
        }, line.delay)
      )
    })

    timers.push(
      window.setTimeout(() => {
        setPhase('fading')
      }, 540)
    )

    timers.push(
      window.setTimeout(() => {
        setPhase('done')
      }, 690)
    )

    function skip() {
      for (const t of timers) window.clearTimeout(t)
      setPhase('done')
    }

    window.addEventListener('keydown', skip, { once: true })
    return () => {
      for (const t of timers) window.clearTimeout(t)
      window.removeEventListener('keydown', skip)
    }
  }, [])

  if (phase === 'idle' || phase === 'done') return null

  return (
    <div
      onClick={() => setPhase('done')}
      role='presentation'
      className={`fixed inset-0 z-50 flex items-center justify-center bg-bg/96 p-6 font-mono transition-opacity duration-150 ${
        phase === 'fading' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className='corner-frame w-full max-w-xl rounded-lg border border-accent/30 bg-surface p-5 shadow-[0_0_60px_rgba(60,255,158,0.12)]'>
        <div className='mb-3 flex items-center justify-between border-b border-white/8 pb-2 text-[11px] text-muted'>
          <span className='text-accent phosphor-glow'>
            BOOT // gaoyang@lgysh
          </span>
          <span>press any key to skip</span>
        </div>
        <div className='space-y-1.5 text-xs sm:text-[13px] leading-relaxed min-h-[120px]'>
          {BOOT_LINES.slice(0, visibleCount).map((line) => (
            <div
              key={line.text}
              className={
                line.tone === 'accent'
                  ? 'text-accent font-semibold phosphor-glow'
                  : line.tone === 'muted'
                    ? 'text-muted'
                    : 'text-text/90'
              }
            >
              {line.text}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
