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
  const [spot, setSpot] = useState({ x: 50, y: 50, active: false })
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 })

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const el = cardRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    setSpot({ x, y, active: true })

    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const ry = ((x - 50) / 50) * 3.5
      const rx = ((50 - y) / 50) * 3.5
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
          ? `perspective(900px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`
          : 'perspective(900px) rotateX(0deg) rotateY(0deg)'
      }}
      className={`corner-frame group relative rounded-lg border border-white/10 bg-surface transition-[transform,border-color] duration-200 ease-out will-change-transform hover:border-accent/40 ${className}`}
    >
      {/* Dynamic spotlight border glow */}
      <div
        aria-hidden='true'
        className='pointer-events-none absolute -inset-px rounded-lg opacity-0 transition-opacity duration-300 group-hover:opacity-100'
        style={{
          background: `radial-gradient(360px circle at ${spot.x}% ${spot.y}%, rgba(60, 255, 158, 0.16), transparent 65%)`
        }}
      />
      <div className='relative z-10 h-full'>{children}</div>
    </div>
  )
}
