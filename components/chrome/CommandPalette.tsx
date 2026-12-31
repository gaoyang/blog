'use client'

import { Command } from 'cmdk'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

import { formatDate } from '@/lib/format'
import { socialLinks } from '@/lib/site'
import { trackEvent } from '@/lib/umami'

import type { NavPageLink } from './Header'
import { useTerminal } from './TerminalProvider'

export interface PalettePostItem {
  slug: string
  title: string
  description: string
  tags: string[]
  published: number | null
  icon: string | null
}

export function CommandPalette({
  posts,
  pages
}: {
  posts: PalettePostItem[]
  pages: NavPageLink[]
}) {
  const router = useRouter()
  const { paletteOpen, setPaletteOpen, toggleCrt, crtEnabled, notify } =
    useTerminal()

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen(!paletteOpen)
        return
      }

      if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const target = e.target as HTMLElement | null
        const tag = target?.tagName
        if (
          tag === 'INPUT' ||
          tag === 'TEXTAREA' ||
          tag === 'SELECT' ||
          target?.isContentEditable
        ) {
          return
        }
        e.preventDefault()
        setPaletteOpen(true)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [paletteOpen, setPaletteOpen])

  function runAndClose(action: () => void) {
    setPaletteOpen(false)
    action()
  }

  function handleRandomPost() {
    if (posts.length === 0) return
    const pick = posts[Math.floor(Math.random() * posts.length)]!
    router.push(`/${pick.slug}`)
  }

  async function handleCopyUrl() {
    try {
      await navigator.clipboard.writeText(window.location.href)
      notify('URL copied to clipboard')
    } catch {
      notify('Clipboard unavailable')
    }
  }

  return (
    <Command.Dialog
      open={paletteOpen}
      onOpenChange={setPaletteOpen}
      label='Command palette'
      className='fixed inset-0 z-50 flex items-start justify-center bg-bg/75 px-4 pt-[12vh] backdrop-blur-sm'
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className='animate-palette-in w-full max-w-xl overflow-hidden rounded-xl border border-accent/35 bg-surface shadow-[0_24px_80px_rgba(0,0,0,0.75)]'
      >
        <div className='flex items-center gap-2.5 border-b border-white/10 bg-surface-2/80 px-4 py-3 font-mono'>
          <span className='text-accent font-semibold'>&gt;</span>
          <Command.Input
            placeholder='Type a command or search posts, tags…'
            className='w-full bg-transparent text-sm text-white placeholder:text-muted/70 focus:outline-none'
          />
          <kbd className='rounded border border-white/12 bg-bg px-1.5 py-0.5 text-[10px] text-muted'>
            ESC
          </kbd>
        </div>

        <Command.List className='max-h-[60vh] overflow-y-auto p-2 font-mono text-xs'>
          <Command.Empty className='py-10 text-center text-muted'>
            // no matching command or post
          </Command.Empty>

          <Command.Group
            heading='POSTS'
            className='[&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:tracking-widest [&_[cmdk-group-heading]]:text-muted'
          >
            {posts.map((post) => (
              <Command.Item
                key={post.slug}
                value={`${post.title} ${post.description} ${post.tags.join(' ')} ${post.slug}`}
                onSelect={() =>
                  runAndClose(() => {
                    void trackEvent('command_palette_post_select', {
                      slug: post.slug
                    })
                    router.push(`/${post.slug}`)
                  })
                }
                className='flex items-center justify-between gap-3 rounded-lg border border-transparent px-3 py-2.5 text-text/90 cursor-pointer transition-colors'
              >
                <div className='min-w-0 flex-1'>
                  <div className='flex items-center gap-2'>
                    {post.icon && <span className='shrink-0'>{post.icon}</span>}
                    <span className='truncate font-sans text-[13.5px] font-medium text-white'>
                      {post.title}
                    </span>
                  </div>
                  {post.tags.length > 0 && (
                    <div className='mt-1 flex flex-wrap gap-1.5 text-[10px] text-muted'>
                      {post.tags.slice(0, 3).map((tag) => (
                        <span key={tag} className='text-cyan/80'>
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <span className='shrink-0 text-[11px] text-muted tabular-nums'>
                  {formatDate(post.published)}
                </span>
              </Command.Item>
            ))}
          </Command.Group>

          <Command.Separator className='my-2 h-px bg-white/8' />

          <Command.Group
            heading='COMMANDS'
            className='[&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:tracking-widest [&_[cmdk-group-heading]]:text-muted'
          >
            <Command.Item
              value='home index root cd ~'
              onSelect={() => runAndClose(() => router.push('/'))}
              className='flex items-center justify-between rounded-lg border border-transparent px-3 py-2 text-text/90 cursor-pointer'
            >
              <span>
                <span className='text-accent mr-2'>$</span>cd ~ (Home)
              </span>
              <span className='text-muted'>/</span>
            </Command.Item>

            <Command.Item
              value='posts archive all articles ls'
              onSelect={() => runAndClose(() => router.push('/posts'))}
              className='flex items-center justify-between rounded-lg border border-transparent px-3 py-2 text-text/90 cursor-pointer'
            >
              <span>
                <span className='text-accent mr-2'>$</span>ls ./posts --all
              </span>
              <span className='text-muted'>/posts</span>
            </Command.Item>

            {pages.map((page) => (
              <Command.Item
                key={page.slug}
                value={`${page.slug} ${page.title} page`}
                onSelect={() => runAndClose(() => router.push(`/${page.slug}`))}
                className='flex items-center justify-between rounded-lg border border-transparent px-3 py-2 text-text/90 cursor-pointer'
              >
                <span>
                  <span className='text-accent mr-2'>$</span>cat ./{page.slug}
                  .md
                </span>
                <span className='text-muted'>/{page.slug}</span>
              </Command.Item>
            ))}

            <Command.Item
              value='random post lucky feeling'
              onSelect={() => runAndClose(handleRandomPost)}
              className='flex items-center justify-between rounded-lg border border-transparent px-3 py-2 text-text/90 cursor-pointer'
            >
              <span>
                <span className='text-amber mr-2'>$</span>open --random-post
              </span>
              <span className='text-muted'>shuffle</span>
            </Command.Item>

            <Command.Item
              value='toggle crt scanline retro filter'
              onSelect={() => runAndClose(toggleCrt)}
              className='flex items-center justify-between rounded-lg border border-transparent px-3 py-2 text-text/90 cursor-pointer'
            >
              <span>
                <span className='text-magenta mr-2'>$</span>toggle --crt-mode
              </span>
              <span className={crtEnabled ? 'text-accent' : 'text-muted'}>
                {crtEnabled ? 'ON → OFF' : 'OFF → ON'}
              </span>
            </Command.Item>

            <Command.Item
              value='copy url link clipboard share'
              onSelect={() => runAndClose(() => void handleCopyUrl())}
              className='flex items-center justify-between rounded-lg border border-transparent px-3 py-2 text-text/90 cursor-pointer'
            >
              <span>
                <span className='text-cyan mr-2'>$</span>pbcopy $CURRENT_URL
              </span>
              <span className='text-muted'>clipboard</span>
            </Command.Item>

            <Command.Item
              value='rss feed xml subscribe'
              onSelect={() =>
                runAndClose(() => {
                  void trackEvent('rss_click', { source: 'command_palette' })
                  window.open('/feed', '_blank')
                })
              }
              className='flex items-center justify-between rounded-lg border border-transparent px-3 py-2 text-text/90 cursor-pointer'
            >
              <span>
                <span className='text-amber mr-2'>$</span>curl /feed
              </span>
              <span className='text-muted'>RSS ↗</span>
            </Command.Item>

            <Command.Item
              value='github profile source repo'
              onSelect={() =>
                runAndClose(() =>
                  window.open(
                    socialLinks.github,
                    '_blank',
                    'noopener,noreferrer'
                  )
                )
              }
              className='flex items-center justify-between rounded-lg border border-transparent px-3 py-2 text-text/90 cursor-pointer'
            >
              <span>
                <span className='text-cyan mr-2'>$</span>open github.com/gaoyang
              </span>
              <span className='text-muted'>external ↗</span>
            </Command.Item>
          </Command.Group>
        </Command.List>

        <div className='flex items-center justify-between border-t border-white/8 bg-bg/70 px-4 py-2 font-mono text-[10px] text-muted'>
          <div className='flex items-center gap-3'>
            <span>↑↓ navigate</span>
            <span>↵ select</span>
            <span>/ quick open</span>
          </div>
          <span className='text-accent/80'>gaoyang@lgysh</span>
        </div>
      </div>
    </Command.Dialog>
  )
}
