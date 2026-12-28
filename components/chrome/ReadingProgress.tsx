'use client'

import { useEffect, useState } from 'react'

export function ReadingProgress() {
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    function update() {
      const doc = document.documentElement
      const max = doc.scrollHeight - window.innerHeight
      if (max <= 0) {
        setProgress(0)
        return
      }
      setProgress(Math.min(100, Math.max(0, (window.scrollY / max) * 100)))
    }

    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update, { passive: true })
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])

  return (
    <div
      aria-hidden='true'
      className='pointer-events-none fixed top-0 right-0 left-0 z-40 h-[2px] bg-transparent'
    >
      <div
        className='h-full bg-gradient-to-r from-accent via-cyan to-accent shadow-[0_0_10px_rgba(60,255,158,0.75)] transition-[width] duration-75 ease-out'
        style={{ width: `${progress}%` }}
      />
    </div>
  )
}
