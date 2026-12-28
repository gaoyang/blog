'use client'

import { useEffect, useRef } from 'react'

export function CyberCursor() {
  const glowRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const fineMq = window.matchMedia('(pointer: fine) and (min-width: 1024px)')
    const reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (!fineMq.matches || reducedMq.matches) return

    const glow = glowRef.current
    if (!glow) return

    let targetX = -200
    let targetY = -200
    let currentX = -200
    let currentY = -200
    let visible = false
    let rafId = 0

    function onPointerMove(e: PointerEvent) {
      targetX = e.clientX
      targetY = e.clientY
      if (!visible) {
        currentX = targetX
        currentY = targetY
        visible = true
        if (glow) glow.style.opacity = '1'
      }
    }

    function onPointerLeave() {
      visible = false
      if (glow) glow.style.opacity = '0'
    }

    function tick() {
      rafId = window.requestAnimationFrame(tick)
      if (!visible || !glow) return
      currentX += (targetX - currentX) * 0.28
      currentY += (targetY - currentY) * 0.28
      glow.style.transform = `translate3d(${(currentX - 140).toFixed(1)}px, ${(currentY - 140).toFixed(1)}px, 0)`
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    document.addEventListener('mouseleave', onPointerLeave)
    rafId = window.requestAnimationFrame(tick)

    return () => {
      window.cancelAnimationFrame(rafId)
      window.removeEventListener('pointermove', onPointerMove)
      document.removeEventListener('mouseleave', onPointerLeave)
    }
  }, [])

  return (
    <div
      ref={glowRef}
      aria-hidden='true'
      style={{
        opacity: 0,
        width: '280px',
        height: '280px',
        background:
          'radial-gradient(circle, rgba(60, 255, 158, 0.055) 0%, rgba(94, 231, 255, 0.02) 40%, transparent 70%)'
      }}
      className='pointer-events-none fixed top-0 left-0 z-40 hidden lg:block rounded-full transition-opacity duration-300 will-change-transform'
    />
  )
}
