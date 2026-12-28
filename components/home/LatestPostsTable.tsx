'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

import { useTerminal } from '@/components/chrome/TerminalProvider'
import {
  CursorPreview,
  type CursorPreviewTarget
} from '@/components/fx/CursorPreview'
import { formatDate, tagToneClasses } from '@/lib/format'
import type { Post } from '@/lib/notion/types'

export interface LatestPostRow extends Post {
  readMinutes: number | null
}

export function LatestPostsTable({ posts }: { posts: LatestPostRow[] }) {
  const router = useRouter()
  const { paletteOpen } = useTerminal()
  const [selectedIndex, setSelectedIndex] = useState<number>(-1)
  const [hoveredTarget, setHoveredTarget] =
    useState<CursorPreviewTarget | null>(null)

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (paletteOpen) return
      const target = e.target as HTMLElement | null
      const tag = target?.tagName
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        target?.isContentEditable ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey
      ) {
        return
      }

      if (e.key === 'j') {
        e.preventDefault()
        setSelectedIndex((prev) => (prev < posts.length - 1 ? prev + 1 : 0))
      } else if (e.key === 'k') {
        e.preventDefault()
        setSelectedIndex((prev) => (prev > 0 ? prev - 1 : posts.length - 1))
      } else if (
        e.key === 'Enter' &&
        selectedIndex >= 0 &&
        selectedIndex < posts.length
      ) {
        const current = posts[selectedIndex]
        if (current) {
          e.preventDefault()
          router.push(`/${current.slug}`)
        }
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [paletteOpen, posts, router, selectedIndex])

  return (
    <>
      <div className='rounded-lg border border-white/10 bg-surface/80 overflow-hidden'>
        {/* Table header */}
        <div className='hidden md:grid grid-cols-[112px_180px_1fr_84px] items-center gap-4 border-b border-white/8 bg-surface-2/75 px-4 py-2.5 font-mono text-[11px] uppercase tracking-wider text-muted'>
          <span>date</span>
          <span>tags</span>
          <span>name</span>
          <span className='text-right'>read</span>
        </div>

        <ul
          className='divide-y divide-white/6'
          onMouseLeave={() => setHoveredTarget(null)}
        >
          {posts.map((post, idx) => {
            const isSelected = idx === selectedIndex
            return (
              <li
                key={post.id}
                onMouseEnter={() => {
                  setSelectedIndex(idx)
                  if (post.cover) {
                    setHoveredTarget({
                      cover: post.cover,
                      title: post.title,
                      slug: post.slug
                    })
                  } else {
                    setHoveredTarget(null)
                  }
                }}
                className={`group transition-colors ${
                  isSelected ? 'bg-accent/[0.08]' : 'hover:bg-white/[0.025]'
                }`}
              >
                <Link
                  href={`/${post.slug}`}
                  className='grid grid-cols-1 md:grid-cols-[112px_180px_1fr_84px] items-baseline md:items-center gap-y-1.5 gap-x-4 px-4 py-3.5 no-underline'
                >
                  <div className='flex items-center justify-between md:justify-start gap-2 font-mono text-xs text-muted tabular-nums'>
                    <span className='flex items-center gap-1.5'>
                      <span
                        className={`text-accent transition-opacity ${
                          isSelected
                            ? 'opacity-100'
                            : 'opacity-0 group-hover:opacity-70'
                        }`}
                      >
                        ▸
                      </span>
                      {formatDate(post.published)}
                    </span>
                    <span className='md:hidden text-[11px] text-muted/80'>
                      {post.readMinutes ? `${post.readMinutes} min` : '--'}
                    </span>
                  </div>

                  <div className='flex flex-wrap items-center gap-1.5'>
                    {post.tags.slice(0, 2).map((tag) => (
                      <span
                        key={tag.name}
                        className={`rounded border px-1.5 py-0.5 font-mono text-[10px] leading-none ${tagToneClasses(tag.tone)}`}
                      >
                        {tag.name}
                      </span>
                    ))}
                  </div>

                  <div className='min-w-0 flex items-center gap-2'>
                    {post.icon && (
                      <span className='shrink-0 text-sm opacity-90'>
                        {post.icon}
                      </span>
                    )}
                    <span
                      className={`truncate font-sans text-[15px] font-medium transition-colors ${
                        isSelected
                          ? 'text-accent'
                          : 'text-text group-hover:text-white'
                      }`}
                    >
                      {post.title}
                    </span>
                  </div>

                  <div className='hidden md:block text-right font-mono text-xs text-muted tabular-nums'>
                    {post.readMinutes ? `${post.readMinutes} min` : '--'}
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      </div>

      <div className='mt-3 flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-muted'>
        <span className='hidden sm:inline text-[11px] text-muted/75'>
          hint: press{' '}
          <kbd className='rounded border border-white/15 bg-surface px-1 py-0.5 text-text'>
            j
          </kbd>{' '}
          /{' '}
          <kbd className='rounded border border-white/15 bg-surface px-1 py-0.5 text-text'>
            k
          </kbd>{' '}
          to select,{' '}
          <kbd className='rounded border border-white/15 bg-surface px-1 py-0.5 text-text'>
            ↵
          </kbd>{' '}
          to open
        </span>
        <Link
          href='/posts'
          className='ml-auto inline-flex items-center gap-1.5 rounded border border-white/12 bg-surface px-3 py-1.5 text-text hover:border-accent/50 hover:text-accent transition-colors no-underline'
        >
          <span className='text-accent'>$</span>
          <span>ls ./posts --all</span>
          <span>→</span>
        </Link>
      </div>

      <CursorPreview target={hoveredTarget} />
    </>
  )
}
