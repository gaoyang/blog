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

function estimateFallbackMinutes(post: Post): number {
  const base = Math.max(
    4,
    Math.min(12, Math.round((post.title.length + post.description.length) / 14))
  )
  return base
}

export function LatestPostsTable({
  posts,
  activeTag,
  onSelectTag
}: {
  posts: LatestPostRow[]
  activeTag?: string | null
  onSelectTag?: (tag: string | null) => void
}) {
  const router = useRouter()
  const { paletteOpen } = useTerminal()
  const [selectedIndex, setSelectedIndex] = useState<number>(-1)
  const [hoveredTarget, setHoveredTarget] =
    useState<CursorPreviewTarget | null>(null)

  useEffect(() => {
    setSelectedIndex(-1)
  }, [activeTag])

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
      <div className='corner-frame border border-white/10 bg-surface/85'>
        <div className='overflow-hidden rounded-[2px]'>
          {/* Table header */}
          <div className='hidden md:grid md:grid-cols-[48px_104px_minmax(0,1fr)_196px_72px] items-center gap-4 border-b border-white/8 bg-surface-2/85 px-4 py-2.5 font-mono text-[11px] uppercase tracking-wider text-muted'>
            <span>idx</span>
            <span>date</span>
            <span>article // summary</span>
            <span>tags</span>
            <span className='text-right'>read</span>
          </div>

          <ul
            className='divide-y divide-white/6'
            onMouseLeave={() => setHoveredTarget(null)}
          >
            {posts.map((post, idx) => {
              const isSelected = idx === selectedIndex
              const displayMinutes =
                post.readMinutes ?? estimateFallbackMinutes(post)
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
                  className={`group relative transition-colors ${
                    isSelected ? 'bg-accent/[0.08]' : 'hover:bg-white/[0.028]'
                  }`}
                >
                  <div className='grid grid-cols-1 md:grid-cols-[48px_104px_minmax(0,1fr)_196px_72px] items-baseline md:items-center gap-y-2 gap-x-4 px-4 py-3.5'>
                    {/* Index */}
                    <div className='hidden md:flex items-center gap-1.5 font-mono text-xs text-muted/75 tabular-nums'>
                      <span
                        className={`text-accent transition-opacity ${
                          isSelected
                            ? 'opacity-100'
                            : 'opacity-0 group-hover:opacity-80'
                        }`}
                      >
                        ▸
                      </span>
                      <span>{String(idx + 1).padStart(2, '0')}</span>
                    </div>

                    {/* Date + mobile read time */}
                    <div className='flex items-center justify-between md:justify-start font-mono text-xs text-muted tabular-nums'>
                      <span>{formatDate(post.published)}</span>
                      <span className='md:hidden text-[11px] text-muted/80'>
                        ~{displayMinutes} min
                      </span>
                    </div>

                    {/* Title + Excerpt */}
                    <Link
                      href={`/${post.slug}`}
                      className='min-w-0 block no-underline'
                    >
                      <div className='flex items-center gap-2'>
                        {post.icon && (
                          <span className='shrink-0 text-sm opacity-95'>
                            {post.icon}
                          </span>
                        )}
                        <span
                          className={`truncate font-sans text-[15.5px] font-medium transition-colors ${
                            isSelected
                              ? 'text-accent'
                              : 'text-white group-hover:text-accent'
                          }`}
                        >
                          {post.title}
                        </span>
                      </div>
                      {post.description && (
                        <p className='mt-0.5 truncate font-sans text-xs text-muted/85'>
                          {post.description}
                        </p>
                      )}
                    </Link>

                    {/* Tags */}
                    <div className='flex flex-wrap items-center gap-1.5'>
                      {post.tags.slice(0, 3).map((tag) => {
                        const isTagActive =
                          activeTag?.toLowerCase() === tag.name.toLowerCase()
                        return onSelectTag ? (
                          <button
                            key={tag.name}
                            type='button'
                            onClick={() =>
                              onSelectTag(isTagActive ? null : tag.name)
                            }
                            className={`rounded border px-1.5 py-0.5 font-mono text-[10px] leading-none transition-colors cursor-pointer ${
                              isTagActive
                                ? 'border-accent bg-accent/20 text-accent'
                                : `${tagToneClasses(tag.tone)} hover:border-accent/60`
                            }`}
                          >
                            {tag.name}
                          </button>
                        ) : (
                          <span
                            key={tag.name}
                            className={`rounded border px-1.5 py-0.5 font-mono text-[10px] leading-none ${tagToneClasses(tag.tone)}`}
                          >
                            {tag.name}
                          </span>
                        )
                      })}
                    </div>

                    {/* Read minutes */}
                    <div className='hidden md:block text-right font-mono text-xs text-muted tabular-nums'>
                      {post.readMinutes
                        ? `${post.readMinutes} min`
                        : `~${displayMinutes} min`}
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      </div>

      <div className='mt-3.5 flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-muted'>
        <span className='hidden sm:inline text-[11px] text-muted/75'>
          vim keys:{' '}
          <kbd className='rounded border border-white/15 bg-surface px-1 py-0.5 text-text'>
            j
          </kbd>{' '}
          /{' '}
          <kbd className='rounded border border-white/15 bg-surface px-1 py-0.5 text-text'>
            k
          </kbd>{' '}
          move ·{' '}
          <kbd className='rounded border border-white/15 bg-surface px-1 py-0.5 text-text'>
            ↵
          </kbd>{' '}
          open · hover row for cover preview
        </span>
        <div className='ml-auto flex items-center gap-2'>
          {activeTag && onSelectTag && (
            <button
              type='button'
              onClick={() => onSelectTag(null)}
              className='rounded border border-amber/40 bg-amber/10 px-2.5 py-1.5 text-amber hover:bg-amber/18 transition-colors cursor-pointer'
            >
              reset --tag={activeTag}
            </button>
          )}
          <Link
            href={
              activeTag
                ? `/posts?tag=${encodeURIComponent(activeTag)}`
                : '/posts'
            }
            className='inline-flex items-center gap-1.5 rounded border border-white/12 bg-surface px-3 py-1.5 text-text hover:border-accent/50 hover:text-accent transition-colors no-underline'
          >
            <span className='text-accent'>$</span>
            <span>
              tree ./posts {activeTag ? `--tag=${activeTag}` : '--all'}
            </span>
            <span>→</span>
          </Link>
        </div>
      </div>

      <CursorPreview target={hoveredTarget} />
    </>
  )
}
