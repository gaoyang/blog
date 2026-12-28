'use client'

import { Scramble } from './Scramble'

export function GlitchText({
  text,
  scramble = true,
  trigger = 'mount',
  className = ''
}: {
  text: string
  scramble?: boolean
  trigger?: 'mount' | 'inview' | 'hover' | 'both'
  className?: string
}) {
  return (
    <span
      data-text={text}
      className={`cyber-glitch relative inline-block ${className}`}
    >
      {scramble ? (
        <Scramble text={text} trigger={trigger} duration={620} />
      ) : (
        text
      )}
    </span>
  )
}
