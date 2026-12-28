'use client'

import Link from 'next/link'

export default function ErrorPage({
  error,
  reset
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <div className='bg-dot-grid flex min-h-[calc(100dvh-6rem)] items-center justify-center px-4 py-16'>
      <div className='corner-frame w-full max-w-xl rounded-xl border border-rose-500/30 bg-surface p-6 sm:p-8 font-mono shadow-2xl'>
        <div className='mb-4 flex items-center justify-between border-b border-white/8 pb-3 text-xs'>
          <span className='text-rose-400'>SIGSEGV // RUNTIME_ERROR</span>
          {error.digest && <span className='text-muted'>#{error.digest}</span>}
        </div>

        <p className='text-sm text-white leading-relaxed'>
          Failed to render this route. Notion upstream may be temporarily
          unavailable.
        </p>
        {error.message && (
          <pre className='mt-3 overflow-x-auto rounded border border-white/8 bg-bg p-3 text-xs text-rose-300/90'>
            {error.message}
          </pre>
        )}

        <div className='mt-6 flex flex-wrap gap-3 text-xs'>
          <button
            type='button'
            onClick={reset}
            className='rounded border border-accent/55 bg-accent/14 px-3.5 py-1.5 text-accent hover:bg-accent/22 transition-colors cursor-pointer'
          >
            $ retry --reload
          </button>
          <Link
            href='/'
            className='rounded border border-white/12 bg-surface-2 px-3.5 py-1.5 text-text hover:border-cyan/50 hover:text-cyan transition-colors no-underline'
          >
            $ cd ~
          </Link>
        </div>
      </div>
    </div>
  )
}
