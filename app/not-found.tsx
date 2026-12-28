'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

export default function NotFound() {
  const pathname = usePathname()

  return (
    <div className='bg-dot-grid flex min-h-[calc(100dvh-6rem)] items-center justify-center px-4 py-16'>
      <div className='corner-frame w-full max-w-xl rounded-xl border border-white/12 bg-surface p-6 sm:p-8 font-mono shadow-2xl'>
        <div className='mb-4 flex items-center justify-between border-b border-white/8 pb-3 text-xs text-muted'>
          <span className='text-magenta'>exit 127 // NOT_FOUND</span>
          <span>gaoyang@lgysh</span>
        </div>

        <div className='space-y-3 text-sm'>
          <p className='text-white'>
            <span className='text-accent mr-2'>$</span>cd{' '}
            {pathname || '/unknown'}
          </p>
          <p className='text-magenta'>
            zsh: command not found: {pathname || '/unknown'}
          </p>
          <p className='text-xs text-muted leading-relaxed'>
            The requested route does not exist in this repository or has not
            been published in Notion yet.
          </p>
        </div>

        <div className='mt-6 border-t border-white/8 pt-5'>
          <div className='mb-3 text-[11px] uppercase tracking-wider text-muted'>
            suggested commands:
          </div>
          <div className='flex flex-wrap gap-2.5 text-xs'>
            <Link
              href='/'
              className='rounded border border-accent/50 bg-accent/12 px-3 py-1.5 text-accent hover:bg-accent/20 transition-colors no-underline'
            >
              $ cd ~
            </Link>
            <Link
              href='/posts'
              className='rounded border border-white/12 bg-surface-2 px-3 py-1.5 text-text hover:border-cyan/50 hover:text-cyan transition-colors no-underline'
            >
              $ ls ./posts
            </Link>
            <Link
              href='/about'
              className='rounded border border-white/12 bg-surface-2 px-3 py-1.5 text-muted hover:border-white/30 hover:text-text transition-colors no-underline'
            >
              $ cat ./about.md
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
