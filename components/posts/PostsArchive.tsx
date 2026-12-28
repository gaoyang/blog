'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useMemo } from 'react'

import { formatDate, getYear, tagToneClasses } from '@/lib/format'
import type { Post, TagSummary } from '@/lib/notion/types'

export function PostsArchive({
  posts,
  tags
}: {
  posts: Post[]
  tags: TagSummary[]
}) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const activeTag = searchParams.get('tag')

  const filteredPosts = useMemo(() => {
    if (!activeTag) return posts
    const lower = activeTag.toLowerCase()
    return posts.filter((post) =>
      post.tags.some((t) => t.name.toLowerCase() === lower)
    )
  }, [posts, activeTag])

  const groupedByYear = useMemo(() => {
    const map = new Map<string, Post[]>()
    for (const post of filteredPosts) {
      const year = getYear(post.published)
      const list = map.get(year)
      if (list) list.push(post)
      else map.set(year, [post])
    }
    return [...map.entries()]
  }, [filteredPosts])

  function selectTag(tagName: string | null) {
    const params = new URLSearchParams(searchParams.toString())
    if (!tagName || tagName.toLowerCase() === activeTag?.toLowerCase()) {
      params.delete('tag')
    } else {
      params.set('tag', tagName)
    }
    const query = params.toString()
    router.replace(query ? `/posts?${query}` : '/posts', { scroll: false })
  }

  return (
    <div className='space-y-8'>
      {/* Tag filter bar */}
      <div className='rounded-lg border border-white/10 bg-surface/85 p-4'>
        <div className='mb-3 flex flex-wrap items-center justify-between gap-2 font-mono text-xs'>
          <span className='text-muted'>
            <span className='text-accent mr-1.5'>$</span>
            filter {activeTag ? `--tag="${activeTag}"` : '--all'}
          </span>
          <span className='text-muted tabular-nums'>
            showing <span className='text-accent'>{filteredPosts.length}</span>{' '}
            / {posts.length}
          </span>
        </div>

        <div className='flex flex-wrap gap-2'>
          <button
            type='button'
            onClick={() => selectTag(null)}
            className={`rounded border px-2.5 py-1 font-mono text-[11px] transition-all cursor-pointer ${
              !activeTag
                ? 'border-accent/60 bg-accent/15 text-accent shadow-[0_0_12px_rgba(60,255,158,0.18)]'
                : 'border-white/10 bg-surface-2/60 text-muted hover:text-text hover:border-white/25'
            }`}
          >
            --all ({posts.length})
          </button>

          {tags.map((tag) => {
            const isActive = activeTag?.toLowerCase() === tag.name.toLowerCase()
            return (
              <button
                key={tag.name}
                type='button'
                onClick={() => selectTag(tag.name)}
                className={`rounded border px-2.5 py-1 font-mono text-[11px] transition-all cursor-pointer ${
                  isActive
                    ? 'border-accent bg-accent/18 text-accent shadow-[0_0_14px_rgba(60,255,158,0.22)]'
                    : `${tagToneClasses(tag.tone)} opacity-80 hover:opacity-100`
                }`}
              >
                --tag={tag.name}{' '}
                <span className='opacity-65'>({tag.count})</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Tree grouped by year */}
      <div key={activeTag ?? '__all'} className='space-y-9 animate-palette-in'>
        {groupedByYear.length === 0 ? (
          <div className='rounded-lg border border-white/10 bg-surface p-8 text-center font-mono text-sm text-muted'>
            // no posts matched --tag=&quot;{activeTag}&quot;
          </div>
        ) : (
          groupedByYear.map(([year, yearPosts]) => (
            <section key={year} aria-label={`Posts from ${year}`}>
              <div className='mb-3 flex items-center gap-3 font-mono'>
                <span className='text-lg font-semibold text-accent'>
                  {year}/
                </span>
                <span className='rounded border border-white/10 bg-surface px-2 py-0.5 text-[11px] text-muted tabular-nums'>
                  {yearPosts.length} {yearPosts.length === 1 ? 'file' : 'files'}
                </span>
                <div className='h-px flex-1 bg-white/8' />
              </div>

              <ul className='space-y-1 font-mono'>
                {yearPosts.map((post, idx) => {
                  const isLast = idx === yearPosts.length - 1
                  return (
                    <li key={post.id} className='group relative'>
                      <Link
                        href={`/${post.slug}`}
                        className='flex flex-col sm:flex-row sm:items-baseline gap-1.5 sm:gap-3 rounded-lg border border-transparent px-3 py-3 hover:border-accent/30 hover:bg-surface/90 transition-all no-underline'
                      >
                        <div className='flex items-center gap-2 shrink-0 text-xs text-muted'>
                          <span className='text-white/25 group-hover:text-accent/70 select-none'>
                            {isLast ? '└──' : '├──'}
                          </span>
                          <span className='tabular-nums text-muted/90'>
                            {formatDate(post.published, 'short')}
                          </span>
                        </div>

                        <div className='min-w-0 flex-1 pl-6 sm:pl-0'>
                          <div className='flex items-baseline gap-2'>
                            {post.icon && (
                              <span className='text-sm shrink-0'>
                                {post.icon}
                              </span>
                            )}
                            <span className='font-sans text-[15.5px] font-medium text-text group-hover:text-accent transition-colors'>
                              {post.title}
                            </span>
                          </div>
                          {post.description && (
                            <p className='mt-1 font-sans text-xs text-muted line-clamp-2 leading-relaxed'>
                              {post.description}
                            </p>
                          )}
                        </div>

                        <div className='flex flex-wrap gap-1.5 pl-6 sm:pl-0 sm:justify-end shrink-0'>
                          {post.tags.slice(0, 3).map((tag) => (
                            <span
                              key={tag.name}
                              className={`rounded border px-1.5 py-0.5 text-[10px] leading-none ${tagToneClasses(tag.tone)}`}
                            >
                              {tag.name}
                            </span>
                          ))}
                        </div>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </section>
          ))
        )}
      </div>
    </div>
  )
}
