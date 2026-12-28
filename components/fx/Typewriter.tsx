'use client'

import { useEffect, useState } from 'react'

export function Typewriter({
  text,
  speed = 48,
  delay = 120,
  className = '',
  showCursor = true
}: {
  text: string
  speed?: number
  delay?: number
  className?: string
  showCursor?: boolean
}) {
  const [count, setCount] = useState(text.length)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setCount(text.length)
      return
    }

    setCount(0)
    let intervalId: number | undefined
    const startTimer = window.setTimeout(() => {
      let current = 0
      intervalId = window.setInterval(() => {
        current += 1
        setCount(current)
        if (current >= text.length && intervalId) {
          window.clearInterval(intervalId)
        }
      }, speed)
    }, delay)

    return () => {
      window.clearTimeout(startTimer)
      if (intervalId) window.clearInterval(intervalId)
    }
  }, [text, speed, delay])

  return (
    <span className={className}>
      {text.slice(0, count)}
      {showCursor && (
        <span
          aria-hidden='true'
          className='ml-0.5 inline-block h-[1em] w-[0.55em] translate-y-[0.12em] bg-accent animate-cursor'
        />
      )}
    </span>
  )
}
