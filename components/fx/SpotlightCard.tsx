'use client'

import { useRef, useState } from 'react'

export function SpotlightCard({
  children,
  className = ''
}: {
  children: React.ReactNode
  className?: string
}) {
  const cardRef = useRef<HTMLDivElement | null>(null)
  const [spot, setSpot] = useState({
    px: 0,
    py: 0,
    x: 50,
    y: 50,
    active: false
  })
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 })

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const el = cardRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const px = e.clientX - rect.left
    const py = e.clientY - rect.top
    const x = (px / rect.width) * 100
    const y = (py / rect.height) * 100
    setSpot({ px, py, x, y, active: true })

    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const ry = ((x - 50) / 50) * 4.2
      const rx = ((50 - y) / 50) * 4.2
      setTilt({ rx, ry })
    }
  }

  function onPointerLeave() {
    setSpot((s) => ({ ...s, active: false }))
    setTilt({ rx: 0, ry: 0 })
  }

  return (
    <div
      ref={cardRef}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      style={{
        transform: spot.active
          ? `perspective(900px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) translateY(-2px)`
          : 'perspective(900px) rotateX(0deg) rotateY(0deg) translateY(0px)'
      }}
      className={`corner-frame group relative rounded-lg border border-white/10 bg-surface transition-[transform,border-color,box-shadow] duration-200 ease-out will-change-transform hover:border-accent/45 hover:shadow-[0_18px_50px_rgba(60,255,158,0.09)] ${className}`}
    >
      {/* Sharp 1px cursor-tracking border beam */}
      <div
        aria-hidden='true'
        className='pointer-events-none absolute -inset-px rounded-lg opacity-0 transition-opacity duration-300 group-hover:opacity-100'
        style={{
          padding: '1px',
          background: `radial-gradient(240px circle at ${spot.px}px ${spot.py}px, rgba(60, 255, 158, 0.95), rgba(94, 231, 255, 0.55) 45%, transparent 75%)`,
          WebkitMask:
            'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
          WebkitMaskComposite: 'xor',
          maskComposite: 'exclude'
        }}
      />

      {/* Inner radial aura */}
      <div
        aria-hidden='true'
        className='pointer-events-none absolute inset-0 rounded-lg opacity-0 transition-opacity duration-300 group-hover:opacity-100'
        style={{
          background: `radial-gradient(380px circle at ${spot.x}% ${spot.y}%, rgba(60, 255, 158, 0.14), rgba(94, 231, 255, 0.05) 45%, transparent 70%)`
        }}
      />

      {/* Top laser sweep line */}
      <div
        aria-hidden='true'
        className='pointer-events-none absolute top-0 right-6 left-6 h-px bg-gradient-to-r from-transparent via-accent/70 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100'
      />

      <div className='relative z-10 h-full'>{children}</div>
    </div>
  )
}
