'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/_-+=#$%&*<>'

export function Scramble({
  text,
  className = '',
  trigger = 'inview',
  duration = 560,
  delay = 0
}: {
  text: string
  className?: string
  trigger?: 'mount' | 'inview' | 'hover' | 'both'
  duration?: number
  delay?: number
}) {
  const [display, setDisplay] = useState(text)
  const elRef = useRef<HTMLSpanElement | null>(null)
  const rafRef = useRef<number>(0)
  const hasPlayedRef = useRef(false)

  const runScramble = useCallback(() => {
    if (typeof window === 'undefined') return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplay(text)
      return
    }

    window.cancelAnimationFrame(rafRef.current)
    const segmenter = new Intl.Segmenter('en', { granularity: 'grapheme' })
    const chars = Array.from(segmenter.segment(text), (s) => s.segment)
    const total = chars.length
    if (total === 0) return

    const startTime = performance.now()

    function step(now: number) {
      const elapsed = now - startTime
      const progress = Math.min(1, elapsed / duration)
      const resolvedCount = Math.floor(progress * total)

      let next = ''
      for (let i = 0; i < total; i++) {
        const ch = chars[i]!
        if (i < resolvedCount || ch === ' ' || ch === '\n') {
          next += ch
        } else {
          const randIdx = Math.floor(Math.random() * SCRAMBLE_CHARS.length)
          next += SCRAMBLE_CHARS[randIdx]
        }
      }

      setDisplay(next)

      if (progress < 1) {
        rafRef.current = window.requestAnimationFrame(step)
      } else {
        setDisplay(text)
      }
    }

    rafRef.current = window.requestAnimationFrame(step)
  }, [text, duration])

  useEffect(() => {
    setDisplay(text)
  }, [text])

  useEffect(() => {
    if (trigger === 'hover') return

    let timer: number | undefined

    if (trigger === 'mount') {
      timer = window.setTimeout(() => {
        runScramble()
      }, delay)
      return () => {
        window.clearTimeout(timer)
        window.cancelAnimationFrame(rafRef.current)
      }
    }

    const el = elRef.current
    if (!el) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !hasPlayedRef.current) {
          hasPlayedRef.current = true
          timer = window.setTimeout(() => runScramble(), delay)
          observer.disconnect()
        }
      },
      { threshold: 0.2 }
    )
    observer.observe(el)

    return () => {
      observer.disconnect()
      if (timer) window.clearTimeout(timer)
      window.cancelAnimationFrame(rafRef.current)
    }
  }, [trigger, delay, runScramble])

  const enableHover = trigger === 'hover' || trigger === 'both'

  return (
    <span
      ref={elRef}
      onMouseEnter={enableHover ? runScramble : undefined}
      className={className}
    >
      {display}
    </span>
  )
}
