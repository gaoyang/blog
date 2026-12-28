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
      const ry = ((x - 50) / 50) * 3.2
      const rx = ((50 - y) / 50) * 3.2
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
          ? `perspective(960px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) translateY(-2px)`
          : 'perspective(960px) rotateX(0deg) rotateY(0deg) translateY(0px)'
      }}
      className={`corner-frame group relative border border-white/10 bg-surface transition-[transform,border-color,box-shadow] duration-200 ease-out will-change-transform hover:border-accent/40 hover:shadow-[0_18px_50px_rgba(60,255,158,0.08)] ${className}`}
    >
      {/* Safari + Chrome compatible 1px cursor-tracking border beam */}
      <div
        aria-hidden='true'
        className='pointer-events-none absolute -inset-px rounded-[2px] opacity-0 transition-opacity duration-300 group-hover:opacity-100'
        style={{
          padding: '1px',
          background: `radial-gradient(240px circle at ${spot.px}px ${spot.py}px, rgba(60, 255, 158, 0.92), rgba(94, 231, 255, 0.5) 45%, transparent 75%)`,
          WebkitMaskImage:
            'linear-gradient(#fff 0 0), linear-gradient(#fff 0 0)',
          WebkitMaskOrigin: 'content-box, border-box',
          WebkitMaskClip: 'content-box, border-box',
          WebkitMaskComposite: 'xor',
          maskImage: 'linear-gradient(#fff 0 0), linear-gradient(#fff 0 0)',
          maskOrigin: 'content-box, border-box',
          maskClip: 'content-box, border-box',
          maskComposite: 'exclude'
        }}
      />

      {/* Inner clipped surface for aura + laser + content */}
      <div className='relative z-10 h-full w-full overflow-hidden rounded-[2px]'>
        <div
          aria-hidden='true'
          className='pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100'
          style={{
            background: `radial-gradient(360px circle at ${spot.x}% ${spot.y}%, rgba(60, 255, 158, 0.13), rgba(94, 231, 255, 0.04) 45%, transparent 70%)`
          }}
        />
        <div
          aria-hidden='true'
          style={{
            background:
              'linear-gradient(90deg, transparent, rgba(60, 255, 158, 0.7), transparent)'
          }}
          className='pointer-events-none absolute top-0 right-6 left-6 h-px opacity-0 transition-opacity duration-300 group-hover:opacity-100'
        />
        <div className='relative z-10 h-full'>{children}</div>
      </div>
    </div>
  )
}
