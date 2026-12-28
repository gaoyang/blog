'use client'

import { useEffect, useRef } from 'react'

export function CyberCursor() {
  const rootRef = useRef<HTMLDivElement | null>(null)
  const frameRef = useRef<HTMLDivElement | null>(null)
  const coordRef = useRef<HTMLSpanElement | null>(null)

  useEffect(() => {
    const fineMq = window.matchMedia('(pointer: fine) and (min-width: 1024px)')
    const reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (!fineMq.matches || reducedMq.matches) return

    const root = rootRef.current
    const frame = frameRef.current
    const coord = coordRef.current
    if (!root || !frame || !coord) return

    let targetX = -100
    let targetY = -100
    let currentX = -100
    let currentY = -100
    let hoveringInteractive = false
    let visible = false
    let idleTimer = 0
    let rafId = 0

    function onPointerMove(e: PointerEvent) {
      targetX = e.clientX
      targetY = e.clientY
      if (!visible) {
        currentX = targetX
        currentY = targetY
        visible = true
        if (root) root.style.opacity = '1'
      }

      if (coord) {
        coord.textContent = `${String(Math.round(targetX)).padStart(4, '0')}:${String(Math.round(targetY)).padStart(4, '0')}`
        coord.style.opacity = '0.75'
      }

      window.clearTimeout(idleTimer)
      idleTimer = window.setTimeout(() => {
        if (coord) coord.style.opacity = '0'
      }, 1100)

      const el = e.target as HTMLElement | null
      const isInteractive = Boolean(
        el?.closest(
          'a, button, input, summary, [cmdk-item], [data-interactive]'
        )
      )
      if (isInteractive !== hoveringInteractive) {
        hoveringInteractive = isInteractive
        if (frame) {
          frame.dataset.active = isInteractive ? 'true' : 'false'
        }
      }
    }

    function onPointerLeave() {
      visible = false
      if (root) root.style.opacity = '0'
    }

    function onPointerDown() {
      if (!frame) return
      frame.style.transform = 'translate(-50%, -50%) scale(0.78)'
      window.setTimeout(() => {
        if (frame) frame.style.transform = 'translate(-50%, -50%) scale(1)'
      }, 120)
    }

    function tick() {
      rafId = window.requestAnimationFrame(tick)
      if (!visible || !root) return
      currentX += (targetX - currentX) * 0.34
      currentY += (targetY - currentY) * 0.34
      root.style.transform = `translate3d(${currentX.toFixed(1)}px, ${currentY.toFixed(1)}px, 0)`
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerdown', onPointerDown, { passive: true })
    document.addEventListener('mouseleave', onPointerLeave)
    rafId = window.requestAnimationFrame(tick)

    return () => {
      window.cancelAnimationFrame(rafId)
      window.clearTimeout(idleTimer)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('mouseleave', onPointerLeave)
    }
  }, [])

  return (
    <div
      ref={rootRef}
      aria-hidden='true'
      style={{ opacity: 0 }}
      className='pointer-events-none fixed top-0 left-0 z-50 hidden lg:block transition-opacity duration-200 will-change-transform'
    >
      <div
        ref={frameRef}
        data-active='false'
        style={{ transform: 'translate(-50%, -50%) scale(1)' }}
        className='relative size-6 rounded-xs border border-accent/40 transition-[width,height,border-color,background-color,transform] duration-150 data-[active=true]:size-9 data-[active=true]:border-accent/90 data-[active=true]:bg-accent/[0.06] data-[active=true]:shadow-[0_0_16px_rgba(60,255,158,0.3)]'
      >
        <span className='absolute top-1/2 left-1/2 size-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/80' />
      </div>
      <span
        ref={coordRef}
        style={{ opacity: 0 }}
        className='absolute top-3.5 left-4 font-mono text-[9px] tracking-wider text-accent/80 tabular-nums transition-opacity duration-300 select-none whitespace-nowrap'
      />
    </div>
  )
}
