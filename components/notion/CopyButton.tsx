'use client'

import { useState } from 'react'

import { trackEvent } from '@/lib/umami'

export function CopyButton({
  text,
  className = ''
}: {
  text: string
  className?: string
}) {
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text)
      void trackEvent('copy_code')
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // Clipboard API unavailable
    }
  }

  return (
    <button
      type='button'
      onClick={() => void handleCopy()}
      aria-label='Copy code'
      className={`font-mono text-[11px] px-2 py-0.5 rounded border transition-colors cursor-pointer ${
        copied
          ? 'border-accent/60 bg-accent/15 text-accent'
          : 'border-white/10 bg-white/4 text-muted hover:text-text hover:border-white/25'
      } ${className}`}
    >
      {copied ? 'copied ✓' : 'copy'}
    </button>
  )
}
