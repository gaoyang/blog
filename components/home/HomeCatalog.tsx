'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'

import { Scramble } from '@/components/fx/Scramble'
import { SpotlightCard } from '@/components/fx/SpotlightCard'
import { tagToneClasses } from '@/lib/format'
import type { TagSummary } from '@/lib/notion/types'

import { type LatestPostRow, LatestPostsTable } from './LatestPostsTable'

interface DomainTrack {
  code: string
  title: string
  subtitle: string
  accentClass: string
  badgeClass: string
  keywords: string[]
  primaryTag: string
}

const DOMAIN_TRACKS: DomainTrack[] = [
  {
    code: 'MOD_01',
    title: 'AI Agent & Harness',
    subtitle:
      'MCP Server 工程边界、SKILL 渐进式披露、跨 Agent 记忆机制与 Coding Harness 架构拆解。',
    accentClass: 'text-accent',
    badgeClass: 'border-accent/35 bg-accent/10 text-accent',
    keywords: [
      'ai',
      'ai工具',
      'claude code',
      'research',
      'mcp',
      'skill',
      'harness'
    ],
    primaryTag: 'AI'
  },
  {
    code: 'MOD_02',
    title: 'Systems & Runtime',
    subtitle:
      '.NET 高性能内存管理（Span/Memory）、IL Emit 运行时动态类型、进程外 gRPC 隔离与跨语言桥接。',
    accentClass: 'text-cyan',
    badgeClass: 'border-cyan/35 bg-cyan/10 text-cyan',
    keywords: [
      '.net',
      'c#',
      '性能优化',
      '内存管理',
      'grpc',
      'python',
      'openssl'
    ],
    primaryTag: '.NET'
  },
  {
    code: 'MOD_03',
    title: 'Browser & UI Protocol',
    subtitle:
      'Chrome DevTools Protocol (CDP) 底层原理、Playwright 抽象层、Avalonia Headless 自动化与现代 SSR。',
    accentClass: 'text-amber',
    badgeClass: 'border-amber/35 bg-amber/10 text-amber',
    keywords: [
      'web dev',
      'node.js',
      'vite',
      'vue',
      'ssr',
      'grpc-web',
      'avalonia',
      'cdp'
    ],
    primaryTag: 'Software Development'
  }
]

function matchesTrack(post: LatestPostRow, track: DomainTrack): boolean {
  const haystack =
    `${post.title} ${post.tags.map((t) => t.name).join(' ')}`.toLowerCase()
  return track.keywords.some((kw) => haystack.includes(kw))
}

export function HomeCatalog({
  posts,
  tags
}: {
  posts: LatestPostRow[]
  tags: TagSummary[]
}) {
  const [activeTag, setActiveTag] = useState<string | null>(null)

  const maxTagCount = Math.max(1, tags[0]?.count ?? 1)

  const filteredPosts = useMemo(() => {
    if (!activeTag) return posts
    const lower = activeTag.toLowerCase()
    return posts.filter((p) =>
      p.tags.some((t) => t.name.toLowerCase() === lower)
    )
  }, [posts, activeTag])

  return (
    <>
      {/* 02 // Engineering Domains & Topic Spectrum */}
      <section className='mx-auto max-w-[1200px] px-4 sm:px-6 pt-8 pb-10'>
        <div className='mb-6 flex flex-wrap items-baseline justify-between gap-4'>
          <div className='flex items-center gap-2.5 font-mono'>
            <span className='text-accent text-sm'>02 //</span>
            <h2 className='text-lg sm:text-xl font-semibold text-white tracking-tight'>
              <Scramble
                text='engineering_domains --spectrum'
                trigger='inview'
                duration={480}
              />
            </h2>
          </div>
          <span className='font-mono text-xs text-muted'>
            3 core architecture tracks · {tags.length} indexed tags
          </span>
        </div>

        {/* 3 Core Engineering Pillar Cards */}
        <div className='grid grid-cols-1 md:grid-cols-3 gap-5 mb-6'>
          {DOMAIN_TRACKS.map((track) => {
            const trackPosts = posts
              .filter((p) => matchesTrack(p, track))
              .slice(0, 3)
            const isActive =
              activeTag?.toLowerCase() === track.primaryTag.toLowerCase()
            return (
              <SpotlightCard
                key={track.code}
                className='p-5 flex flex-col justify-between'
              >
                <div>
                  <div className='flex items-center justify-between gap-2 font-mono text-[11px]'>
                    <span
                      className={`rounded border px-2 py-0.5 ${track.badgeClass}`}
                    >
                      {track.code}
                    </span>
                    <button
                      type='button'
                      onClick={() =>
                        setActiveTag(isActive ? null : track.primaryTag)
                      }
                      className='text-muted hover:text-accent transition-colors cursor-pointer'
                    >
                      {isActive
                        ? '[filtering ✓]'
                        : `[filter:${track.primaryTag}]`}
                    </button>
                  </div>

                  <h3
                    className={`mt-3.5 font-mono text-lg font-semibold ${track.accentClass}`}
                  >
                    {track.title}
                  </h3>
                  <p className='mt-2 text-[13px] leading-relaxed text-muted'>
                    {track.subtitle}
                  </p>
                </div>

                <ul className='mt-4 space-y-1.5 border-t border-white/8 pt-3.5 font-mono text-xs'>
                  {trackPosts.map((p) => (
                    <li key={p.id} className='truncate'>
                      <Link
                        href={`/${p.slug}`}
                        className='inline-flex items-center gap-1.5 text-text/88 hover:text-accent transition-colors no-underline max-w-full'
                      >
                        <span className='text-accent/70 shrink-0'>›</span>
                        <span className='truncate font-sans text-[13px]'>
                          {p.title}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </SpotlightCard>
            )
          })}
        </div>

        {/* Interactive htop-style Topic Frequency Matrix */}
        <div className='corner-frame border border-white/10 bg-surface/85 p-5'>
          <div className='mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-white/8 pb-3 font-mono text-xs'>
            <div className='flex items-center gap-2'>
              <span className='text-accent'>$</span>
              <span className='text-white'>htop --sort=TAG_FREQUENCY</span>
            </div>
            <span className='text-[11px] text-muted'>
              click any topic bar to filter directory below
            </span>
          </div>

          <div className='grid grid-cols-1 sm:grid-cols-2 min-[920px]:grid-cols-3 gap-x-5 gap-y-2.5 font-mono text-xs'>
            {tags.slice(0, 12).map((tag) => {
              const ratio = tag.count / maxTagCount
              const filledBars = Math.max(1, Math.round(ratio * 10))
              const selected =
                activeTag?.toLowerCase() === tag.name.toLowerCase()

              return (
                <button
                  key={tag.name}
                  type='button'
                  onClick={() => setActiveTag(selected ? null : tag.name)}
                  className={`group flex items-center justify-between gap-2 rounded-[2px] border px-3 py-2 text-left transition-all cursor-pointer ${
                    selected
                      ? 'border-accent bg-accent/14 text-accent shadow-[0_0_16px_rgba(60,255,158,0.16)]'
                      : 'border-white/8 bg-surface-2/55 hover:border-accent/40 hover:bg-surface-2'
                  }`}
                >
                  <span className='flex items-center gap-2 min-w-0'>
                    <span
                      className={`rounded-[2px] border px-1.5 py-0.5 text-[10px] leading-none truncate ${tagToneClasses(tag.tone)}`}
                    >
                      {tag.name}
                    </span>
                  </span>
                  <span className='flex items-center gap-2.5 shrink-0 tabular-nums'>
                    <span
                      aria-hidden='true'
                      className='inline-flex items-center gap-[2px]'
                    >
                      {Array.from({ length: 10 }, (_, segIdx) => {
                        const lit = segIdx < filledBars
                        return (
                          <span
                            key={segIdx}
                            className={`inline-block h-2.5 w-[3px] rounded-[1px] transition-colors ${
                              lit
                                ? selected
                                  ? 'bg-accent shadow-[0_0_6px_rgba(60,255,158,0.75)]'
                                  : 'bg-accent/70 group-hover:bg-accent'
                                : 'bg-white/10'
                            }`}
                          />
                        )
                      })}
                    </span>
                    <span className='w-4 text-right text-text/90'>
                      {tag.count}
                    </span>
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      </section>

      {/* 03 // Full Interactive Directory Listing */}
      <section className='mx-auto max-w-[1200px] px-4 sm:px-6 pt-6 pb-14'>
        <div className='mb-5 flex flex-wrap items-baseline justify-between gap-4'>
          <div className='flex items-center gap-2.5 font-mono'>
            <span className='text-accent text-sm'>03 //</span>
            <h2 className='text-lg sm:text-xl font-semibold text-white tracking-tight'>
              <Scramble
                text={
                  activeTag
                    ? `ls -la ./posts --tag=${activeTag}`
                    : 'ls -la ./posts'
                }
                trigger='inview'
                duration={480}
              />
            </h2>
          </div>
          <span className='font-mono text-xs text-muted tabular-nums'>
            showing <span className='text-accent'>{filteredPosts.length}</span>{' '}
            of {posts.length} articles
          </span>
        </div>

        <LatestPostsTable
          posts={filteredPosts}
          activeTag={activeTag}
          onSelectTag={setActiveTag}
        />
      </section>
    </>
  )
}
