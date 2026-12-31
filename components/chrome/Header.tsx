'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { Scramble } from '@/components/fx/Scramble'
import { socialLinks } from '@/lib/site'

import { useTerminal } from './TerminalProvider'

export interface NavPageLink {
  slug: string
  title: string
}

export function Header({ pages }: { pages: NavPageLink[] }) {
  const pathname = usePathname()
  const { setPaletteOpen } = useTerminal()

  const isPosts = pathname === '/posts'

  return (
    <header className='sticky top-0 z-30 border-b border-white/8 bg-bg/85 backdrop-blur-md'>
      <div className='mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 sm:px-6 py-3 font-mono text-xs sm:text-[13px]'>
        <div className='flex flex-wrap items-center gap-x-2 gap-y-1.5 min-w-0'>
          <Link
            href='/'
            className='group inline-flex items-center gap-1 text-text hover:text-white transition-colors shrink-0 no-underline'
          >
            <span className='text-accent font-semibold'>gaoyang@lgysh</span>
            <span className='text-muted'>:</span>
            <span className='text-cyan'>~</span>
            <span className='text-muted'>$</span>
            <span className='ml-1 text-muted group-hover:text-accent transition-colors'>
              cd
            </span>
          </Link>

          <nav
            aria-label='Main navigation'
            className='flex flex-wrap items-center gap-1 sm:gap-1.5'
          >
            <Link
              href='/posts'
              className={`rounded px-1.5 py-0.5 transition-colors no-underline ${
                isPosts
                  ? 'bg-accent/15 text-accent border border-accent/40'
                  : 'text-muted hover:text-accent hover:bg-white/4 border border-transparent'
              }`}
            >
              [<Scramble text='posts' trigger='hover' duration={280} />]
            </Link>

            {pages.map((page) => {
              const href = `/${page.slug}`
              const active = pathname === href
              return (
                <Link
                  key={page.slug}
                  href={href}
                  className={`rounded px-1.5 py-0.5 transition-colors no-underline ${
                    active
                      ? 'bg-accent/15 text-accent border border-accent/40'
                      : 'text-muted hover:text-accent hover:bg-white/4 border border-transparent'
                  }`}
                >
                  [<Scramble text={page.slug} trigger='hover' duration={280} />]
                </Link>
              )
            })}

            <a
              href='/feed'
              data-umami-event='rss_click'
              data-umami-event-source='header'
              className='rounded px-1.5 py-0.5 text-muted hover:text-amber hover:bg-white/4 border border-transparent transition-colors no-underline'
            >
              [<Scramble text='rss' trigger='hover' duration={240} />]
            </a>

            <a
              href={socialLinks.github}
              target='_blank'
              rel='noopener noreferrer'
              className='hidden sm:inline-block rounded px-1.5 py-0.5 text-muted hover:text-cyan hover:bg-white/4 border border-transparent transition-colors no-underline'
            >
              [<Scramble text='github' trigger='hover' duration={280} />]
            </a>
          </nav>
        </div>

        <button
          type='button'
          onClick={() => setPaletteOpen(true)}
          aria-label='Open command palette'
          className='inline-flex items-center gap-2 rounded border border-white/12 bg-surface px-2.5 py-1 text-[11px] text-muted hover:border-accent/45 hover:text-accent transition-colors cursor-pointer shrink-0'
        >
          <span className='hidden sm:inline text-muted/80'>search</span>
          <kbd className='rounded border border-white/15 bg-surface-2 px-1.5 py-0.5 text-[10px] text-text'>
            ⌘K
          </kbd>
        </button>
      </div>
    </header>
  )
}
