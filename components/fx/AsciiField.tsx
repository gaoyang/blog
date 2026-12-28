'use client'

import { useEffect, useRef } from 'react'

const BASE_GLYPHS = ' .·:;=+*#%@'
const ACCENT_GLYPHS = '01/\\_+#*<>~'

function waveNoise(x: number, y: number, t: number): number {
  const v1 = Math.sin(x * 0.11 + t * 0.65)
  const v2 = Math.cos(y * 0.13 - t * 0.48)
  const v3 = Math.sin((x + y) * 0.08 + t * 0.35)
  const v4 = Math.cos(Math.hypot(x * 0.09, y * 0.09) - t * 0.42)
  return (v1 + v2 + v3 + v4) * 0.25 // -1..1
}

export function AsciiField({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches
    let isVisible = true
    let isDocumentVisible = !document.hidden
    let rafId = 0
    let lastFrameTime = 0
    let width = 0
    let height = 0
    let cellSize = 18

    const mouse = { x: -9999, y: -9999, active: false }

    function resize() {
      if (!canvas || !ctx) return
      const rect = canvas.getBoundingClientRect()
      width = rect.width
      height = rect.height
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      cellSize = window.innerWidth < 768 ? 24 : 18
      canvas.width = Math.max(1, Math.floor(width * dpr))
      canvas.height = Math.max(1, Math.floor(height * dpr))
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.font = `500 ${cellSize - 4}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
    }

    function drawFrame(timeSec: number) {
      if (!ctx) return
      ctx.clearRect(0, 0, width, height)

      const cols = Math.ceil(width / cellSize)
      const rows = Math.ceil(height / cellSize)
      const radius = 155

      for (let r = 0; r < rows; r++) {
        const py = r * cellSize + cellSize * 0.5
        for (let c = 0; c < cols; c++) {
          const px = c * cellSize + cellSize * 0.5
          const n = waveNoise(c, r, timeSec)
          const normalized = (n + 1) * 0.5 // 0..1

          let distFactor = 0
          if (mouse.active) {
            const dx = px - mouse.x
            const dy = py - mouse.y
            const distSq = dx * dx + dy * dy
            if (distSq < radius * radius) {
              distFactor = 1 - Math.sqrt(distSq) / radius
            }
          }

          if (distFactor > 0.08) {
            const glyphIdx = Math.floor(
              (normalized * ACCENT_GLYPHS.length + timeSec * 4 + c + r) %
                ACCENT_GLYPHS.length
            )
            const glyph = ACCENT_GLYPHS[glyphIdx] ?? '+'
            const alpha = 0.22 + distFactor * 0.65
            ctx.fillStyle = `rgba(60, 255, 158, ${alpha.toFixed(3)})`
            ctx.fillText(glyph, px, py)
          } else {
            const glyphIdx = Math.floor(normalized * (BASE_GLYPHS.length - 1))
            const glyph = BASE_GLYPHS[glyphIdx] ?? ' '
            if (glyph === ' ') continue
            const alpha = 0.05 + normalized * 0.14
            ctx.fillStyle = `rgba(180, 198, 214, ${alpha.toFixed(3)})`
            ctx.fillText(glyph, px, py)
          }
        }
      }
    }

    resize()
    drawFrame(0)

    if (reducedMotion) {
      window.addEventListener('resize', () => {
        resize()
        drawFrame(0)
      })
      return
    }

    function loop(now: number) {
      rafId = window.requestAnimationFrame(loop)
      if (!isVisible || !isDocumentVisible) return
      if (now - lastFrameTime < 33) return // Cap at ~30fps
      lastFrameTime = now
      drawFrame(now * 0.001)
    }

    function onPointerMove(e: PointerEvent) {
      if (!canvas) return
      const rect = canvas.getBoundingClientRect()
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top
      if (x >= 0 && x <= rect.width && y >= 0 && y <= rect.height) {
        mouse.x = x
        mouse.y = y
        mouse.active = true
      } else {
        mouse.active = false
      }
    }

    function onPointerLeave() {
      mouse.active = false
    }

    function onVisibilityChange() {
      isDocumentVisible = !document.hidden
    }

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true
      },
      { threshold: 0.05 }
    )
    observer.observe(canvas)

    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerleave', onPointerLeave)
    document.addEventListener('visibilitychange', onVisibilityChange)

    rafId = window.requestAnimationFrame(loop)

    return () => {
      window.cancelAnimationFrame(rafId)
      observer.disconnect()
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerleave', onPointerLeave)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden='true'
      className={`pointer-events-none select-none ${className}`}
    />
  )
}
