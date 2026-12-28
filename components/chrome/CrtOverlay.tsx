'use client'

import { useTerminal } from './TerminalProvider'

export function CrtOverlay() {
  const { crtEnabled } = useTerminal()
  if (!crtEnabled) return null

  return (
    <div
      aria-hidden='true'
      className='crt-scanlines pointer-events-none fixed inset-0 z-45 opacity-80'
    />
  )
}
