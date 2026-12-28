'use client'

import { useEffect, useRef } from 'react'

const BASE_GLYPHS = ' .·:;-=+*#%@'
const RIDGE_GLYPHS = '·:+*#≡≈~'
const ACCENT_GLYPHS = '01/\\<>#*+~∆≡'

interface StreamPacket {
  col: number
  y: number
  speed: number
  len: number
  hue: 'green' | 'cyan'
}

interface Shockwave {
  x: number
  y: number
  born: number
}

interface TrailPoint {
  x: number
  y: number
  t: number
}

function waveNoise(x: number, y: number, t: number): number {
  const v1 = Math.sin(x * 0.12 + t * 0.85)
  const v2 = Math.cos(y * 0.14 - t * 0.62)
  const v3 = Math.sin((x - y) * 0.09 + t * 0.5)
  const v4 = Math.cos(Math.hypot(x * 0.1 - 14, y * 0.1 - 8) - t * 0.7)
  return (v1 + v2 + v3 + v4) * 0.25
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
    let cols = 1
    let rows = 1

    const mouse = { x: -9999, y: -9999, active: false }
    const trail: TrailPoint[] = []
    const shockwaves: Shockwave[] = []
    let packets: StreamPacket[] = []

    function initPackets() {
      const count = Math.max(8, Math.min(22, Math.floor(cols / 4)))
      packets = Array.from({ length: count }, (_, i) => ({
        col:
          Math.floor(((i + 0.5) / count) * cols + (Math.random() - 0.5) * 3) %
          Math.max(1, cols),
        y: Math.random() * rows,
        speed: 4.5 + Math.random() * 6.5,
        len: 4 + Math.floor(Math.random() * 5),
        hue: i % 3 === 0 ? 'cyan' : 'green'
      }))
    }

    function resize() {
      if (!canvas || !ctx) return
      const rect = canvas.getBoundingClientRect()
      width = rect.width
      height = rect.height
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      cellSize = window.innerWidth < 768 ? 22 : 17
      cols = Math.max(1, Math.ceil(width / cellSize))
      rows = Math.max(1, Math.ceil(height / cellSize))
      canvas.width = Math.max(1, Math.floor(width * dpr))
      canvas.height = Math.max(1, Math.floor(height * dpr))
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.font = `500 ${cellSize - 4}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      initPackets()
    }

    function drawFrame(timeSec: number, dtSec: number) {
      if (!ctx) return
      ctx.clearRect(0, 0, width, height)

      // Advance vertical data packets
      const packetLookup = new Map<
        number,
        { intensity: number; hue: 'green' | 'cyan'; head: boolean }
      >()
      if (!reducedMotion) {
        for (const pkt of packets) {
          pkt.y += pkt.speed * dtSec
          if (pkt.y - pkt.len > rows) {
            pkt.y = -Math.random() * 6
            pkt.col = Math.floor(Math.random() * cols)
          }
          const headRow = Math.floor(pkt.y)
          for (let k = 0; k < pkt.len; k++) {
            const r = headRow - k
            if (r >= 0 && r < rows) {
              const key = r * cols + pkt.col
              const intensity = 1 - k / pkt.len
              packetLookup.set(key, {
                intensity,
                hue: pkt.hue,
                head: k === 0
              })
            }
          }
        }
      }

      // Prune expired cursor trail & shockwaves
      while (trail.length > 0 && timeSec - trail[0]!.t > 0.55) {
        trail.shift()
      }
      while (shockwaves.length > 0 && timeSec - shockwaves[0]!.born > 0.9) {
        shockwaves.shift()
      }

      const cursorRadius = 195
      const cursorRadiusSq = cursorRadius * cursorRadius

      for (let r = 0; r < rows; r++) {
        const py = r * cellSize + cellSize * 0.5
        for (let c = 0; c < cols; c++) {
          const px = c * cellSize + cellSize * 0.5
          const n = waveNoise(c, r, timeSec)
          const normalized = (n + 1) * 0.5

          // Cursor + decaying wake energy
          let energy = 0
          if (mouse.active) {
            const dx = px - mouse.x
            const dy = py - mouse.y
            const dSq = dx * dx + dy * dy
            if (dSq < cursorRadiusSq) {
              energy = Math.max(energy, 1 - Math.sqrt(dSq) / cursorRadius)
            }
          }

          for (let ti = trail.length - 1; ti >= 0; ti -= 2) {
            const tp = trail[ti]!
            const age = timeSec - tp.t
            const rWake = 125 * (1 - age / 0.55)
            const dx = px - tp.x
            const dy = py - tp.y
            const dSq = dx * dx + dy * dy
            if (dSq < rWake * rWake) {
              const wakeVal =
                (1 - Math.sqrt(dSq) / rWake) * (1 - age / 0.55) * 0.72
              if (wakeVal > energy) energy = wakeVal
            }
          }

          // Expanding click shockwaves
          let waveBoost = 0
          for (const sw of shockwaves) {
            const age = timeSec - sw.born
            const ringRadius = age * 640
            const dist = Math.hypot(px - sw.x, py - sw.y)
            const band = Math.abs(dist - ringRadius)
            if (band < 42) {
              const strength = (1 - band / 42) * (1 - age / 0.9)
              if (strength > waveBoost) waveBoost = strength
            }
          }

          const pkt = packetLookup.get(r * cols + c)
          const totalEnergy = Math.min(1, Math.max(energy, waveBoost))

          if (totalEnergy > 0.08) {
            const glyphIdx = Math.floor(
              Math.abs(
                normalized * ACCENT_GLYPHS.length + timeSec * 7 + c * 3 + r
              ) % ACCENT_GLYPHS.length
            )
            const glyph = ACCENT_GLYPHS[glyphIdx] ?? '+'
            const alpha = Math.min(0.95, 0.24 + totalEnergy * 0.72)
            if (waveBoost > energy) {
              ctx.fillStyle = `rgba(94, 231, 255, ${alpha.toFixed(3)})`
            } else {
              ctx.fillStyle = `rgba(60, 255, 158, ${alpha.toFixed(3)})`
            }
            ctx.fillText(glyph, px, py)
          } else if (pkt) {
            const glyphIdx = Math.floor(
              (timeSec * 12 + r + c) % ACCENT_GLYPHS.length
            )
            const glyph = ACCENT_GLYPHS[glyphIdx] ?? '1'
            if (pkt.head) {
              ctx.fillStyle = 'rgba(210, 255, 235, 0.82)'
            } else if (pkt.hue === 'cyan') {
              ctx.fillStyle = `rgba(94, 231, 255, ${(pkt.intensity * 0.52).toFixed(3)})`
            } else {
              ctx.fillStyle = `rgba(60, 255, 158, ${(pkt.intensity * 0.55).toFixed(3)})`
            }
            ctx.fillText(glyph, px, py)
          } else {
            // Topographic contour ridge highlights
            const isGreenRidge = Math.abs(n - 0.36) < 0.055
            const isCyanRidge = Math.abs(n + 0.38) < 0.05

            if (isGreenRidge) {
              const glyph = RIDGE_GLYPHS[(c + r) % RIDGE_GLYPHS.length] ?? '+'
              ctx.fillStyle = 'rgba(60, 255, 158, 0.26)'
              ctx.fillText(glyph, px, py)
            } else if (isCyanRidge) {
              const glyph =
                RIDGE_GLYPHS[(c * 2 + r) % RIDGE_GLYPHS.length] ?? ':'
              ctx.fillStyle = 'rgba(94, 231, 255, 0.22)'
              ctx.fillText(glyph, px, py)
            } else {
              const glyphIdx = Math.floor(normalized * (BASE_GLYPHS.length - 1))
              const glyph = BASE_GLYPHS[glyphIdx] ?? ' '
              if (glyph === ' ') continue
              const alpha = 0.07 + normalized * 0.17
              ctx.fillStyle = `rgba(176, 196, 216, ${alpha.toFixed(3)})`
              ctx.fillText(glyph, px, py)
            }
          }
        }
      }
    }

    resize()
    drawFrame(0, 0.016)

    if (reducedMotion) {
      const onResizeStatic = () => {
        resize()
        drawFrame(0, 0)
      }
      window.addEventListener('resize', onResizeStatic)
      return () => window.removeEventListener('resize', onResizeStatic)
    }

    let prevTimeSec = performance.now() * 0.001

    function loop(now: number) {
      rafId = window.requestAnimationFrame(loop)
      if (!isVisible || !isDocumentVisible) return
      if (now - lastFrameTime < 33) return
      lastFrameTime = now
      const nowSec = now * 0.001
      const dt = Math.min(0.1, Math.max(0.001, nowSec - prevTimeSec))
      prevTimeSec = nowSec
      drawFrame(nowSec, dt)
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
        const nowSec = performance.now() * 0.001
        const last = trail[trail.length - 1]
        if (!last || Math.hypot(x - last.x, y - last.y) > 14) {
          trail.push({ x, y, t: nowSec })
          if (trail.length > 24) trail.shift()
        }
      } else {
        mouse.active = false
      }
    }

    function onPointerDown(e: PointerEvent) {
      if (!canvas) return
      const rect = canvas.getBoundingClientRect()
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top
      if (x >= 0 && x <= rect.width && y >= 0 && y <= rect.height) {
        shockwaves.push({ x, y, born: performance.now() * 0.001 })
        if (shockwaves.length > 4) shockwaves.shift()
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
    window.addEventListener('pointerdown', onPointerDown, { passive: true })
    window.addEventListener('pointerleave', onPointerLeave)
    document.addEventListener('visibilitychange', onVisibilityChange)

    rafId = window.requestAnimationFrame(loop)

    return () => {
      window.cancelAnimationFrame(rafId)
      observer.disconnect()
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerdown', onPointerDown)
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
