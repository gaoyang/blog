import Link from 'next/link'

import { AsciiField } from '@/components/fx/AsciiField'
import { Scramble } from '@/components/fx/Scramble'
import { SpotlightCard } from '@/components/fx/SpotlightCard'
import { HomeCatalog } from '@/components/home/HomeCatalog'
import { InteractiveShell } from '@/components/home/InteractiveShell'
import type { LatestPostRow } from '@/components/home/LatestPostsTable'
import {
  formatDate,
  formatUptime,
  getYear,
  optimizeNotionImage,
  tagToneClasses
} from '@/lib/format'
import {
  getQuickReadMinutes,
  getSiteData,
  warmPostsInBackground
} from '@/lib/notion'
import { site, socialLinks, terminalHost } from '@/lib/site'

export const revalidate = 300

const ASCII_LOGO = [
  '  ██████╗ ██╗   ██╗',
  ' ██╔════╝ ╚██╗ ██╔╝',
  ' ██║  ███╗ ╚████╔╝ ',
  ' ██║   ██║  ╚██╔╝  ',
  ' ╚██████╔╝   ██║   ',
  '  ╚═════╝    ╚═╝   '
].join('\n')

export default async function HomePage() {
  const siteData = await getSiteData()
  const { posts, pages, tags, bio, oldestPostAt, latestPostAt } = siteData

  // Warm individual post caches asynchronously in the background without blocking SSR!
  warmPostsInBackground(posts)

  const explicitFeatured = posts.filter((p) => p.featured)
  const featuredPosts = (
    explicitFeatured.length > 0 ? explicitFeatured : posts
  ).slice(0, 3)

  const catalogPosts: LatestPostRow[] = posts.map((post) => ({
    ...post,
    readMinutes: getQuickReadMinutes(post)
  }))

  // Yearly publishing activity distribution for the Neofetch telemetry panel
  const yearCountsMap = new Map<string, number>()
  for (const post of posts) {
    const y = getYear(post.published)
    if (y !== 'Undated') {
      yearCountsMap.set(y, (yearCountsMap.get(y) ?? 0) + 1)
    }
  }
  const yearStats = [...yearCountsMap.entries()].slice(0, 5)
  const maxYearCount = Math.max(1, ...yearStats.map(([, c]) => c))

  return (
    <div className='relative'>
      {/* Hero Section with Kinetic Vector Field + Shockwaves + Laser Scanbeam */}
      <section className='relative overflow-hidden border-b border-white/10 bg-fine-grid'>
        <AsciiField className='absolute inset-0 size-full' />
        <div
          aria-hidden='true'
          className='hero-scanbeam pointer-events-none absolute inset-x-0 top-0 h-28'
        />
        <div
          aria-hidden='true'
          style={{
            background:
              'linear-gradient(180deg, rgba(7, 8, 10, 0.2) 0%, rgba(7, 8, 10, 0.55) 55%, #07080a 100%)'
          }}
          className='pointer-events-none absolute inset-0'
        />

        <div className='relative z-10 mx-auto max-w-[1200px] px-4 sm:px-6 pt-10 pb-14 sm:pt-14 sm:pb-18'>
          <div className='grid grid-cols-1 min-[880px]:grid-cols-[minmax(0,1.22fr)_minmax(0,0.78fr)] gap-6 lg:gap-7 items-stretch'>
            {/* Left: Interactive Shell REPL */}
            <InteractiveShell
              bio={bio}
              posts={posts.map((p) => ({
                slug: p.slug,
                title: p.title,
                tags: p.tags.map((t) => t.name)
              }))}
              topTags={tags.map((t) => ({ name: t.name, count: t.count }))}
            />

            {/* Right: Neofetch System & Activity Telemetry Panel */}
            <div className='corner-frame border border-white/12 bg-surface/90 p-6 backdrop-blur-md shadow-[0_24px_80px_rgba(0,0,0,0.65)] font-mono flex flex-col justify-between gap-5'>
              <div className='flex items-center justify-between border-b border-white/8 pb-3 text-[11px] text-muted'>
                <span>
                  <span className='text-accent'>$</span> neofetch --telemetry
                </span>
                <span className='text-cyan cyan-glow'>{terminalHost}</span>
              </div>

              <div className='flex flex-col sm:flex-row lg:flex-col xl:flex-row items-start gap-5'>
                <pre
                  aria-hidden='true'
                  className='shrink-0 text-[10px] sm:text-[11px] leading-[1.15] text-accent phosphor-glow select-none'
                >
                  {ASCII_LOGO}
                </pre>

                <dl className='min-w-0 flex-1 space-y-1.5 text-xs w-full'>
                  <div className='text-white font-semibold pb-1.5 border-b border-white/10'>
                    <span className='text-accent phosphor-glow'>
                      {site.author}
                    </span>
                    <span className='text-muted'>@</span>
                    <span className='text-cyan cyan-glow'>{terminalHost}</span>
                  </div>
                  <div className='flex gap-2'>
                    <dt className='w-20 shrink-0 text-accent'>posts</dt>
                    <dd className='text-text tabular-nums'>
                      {posts.length} published
                    </dd>
                  </div>
                  <div className='flex gap-2'>
                    <dt className='w-20 shrink-0 text-accent'>tags</dt>
                    <dd className='text-text tabular-nums'>
                      {tags.length} indexed
                    </dd>
                  </div>
                  <div className='flex gap-2'>
                    <dt className='w-20 shrink-0 text-accent'>updated</dt>
                    <dd className='text-text tabular-nums'>
                      {formatDate(latestPostAt)}
                    </dd>
                  </div>
                  <div className='flex gap-2'>
                    <dt className='w-20 shrink-0 text-accent'>uptime</dt>
                    <dd className='text-text tabular-nums'>
                      {formatUptime(oldestPostAt)}
                    </dd>
                  </div>
                  <div className='flex gap-2'>
                    <dt className='w-20 shrink-0 text-accent'>cache</dt>
                    <dd className='text-accent/90'>notion // swr &lt;1ms</dd>
                  </div>
                  <div className='flex gap-2'>
                    <dt className='w-20 shrink-0 text-accent'>engine</dt>
                    <dd className='text-muted'>next 16 · shiki · rsc</dd>
                  </div>
                </dl>
              </div>

              {/* Annual Publishing Activity Spark-bars */}
              {yearStats.length > 0 && (
                <div className='rounded-lg border border-white/8 bg-bg/70 p-3.5 space-y-2'>
                  <div className='flex items-center justify-between text-[10px] uppercase tracking-wider text-muted'>
                    <span>commit_activity // by_year</span>
                    <span className='text-accent'>click canvas for wave</span>
                  </div>
                  <div className='space-y-1.5 text-[11px]'>
                    {yearStats.map(([year, count]) => {
                      const pct = Math.max(
                        10,
                        Math.round((count / maxYearCount) * 100)
                      )
                      return (
                        <div key={year} className='flex items-center gap-2.5'>
                          <span className='w-10 text-muted tabular-nums'>
                            {year}
                          </span>
                          <div className='h-2 flex-1 overflow-hidden rounded-xs bg-surface-2'>
                            <div
                              style={{
                                width: `${pct}%`,
                                background:
                                  'linear-gradient(90deg, #3cff9e, #5ee7ff)'
                              }}
                              className='h-full rounded-xs shadow-[0_0_10px_rgba(60,255,158,0.35)]'
                            />
                          </div>
                          <span className='w-5 text-right text-text tabular-nums'>
                            {count}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Terminal color palette strip */}
              <div className='flex items-center justify-between border-t border-white/8 pt-3'>
                <div className='flex items-center gap-1.5' aria-hidden='true'>
                  <span className='h-3 w-4 sm:w-5 rounded-xs bg-surface-2 border border-white/15' />
                  <span className='h-3 w-4 sm:w-5 rounded-xs bg-rose-400/85' />
                  <span className='h-3 w-4 sm:w-5 rounded-xs bg-accent shadow-[0_0_8px_rgba(60,255,158,0.45)]' />
                  <span className='h-3 w-4 sm:w-5 rounded-xs bg-amber' />
                  <span className='h-3 w-4 sm:w-5 rounded-xs bg-cyan' />
                  <span className='h-3 w-4 sm:w-5 rounded-xs bg-magenta' />
                  <span className='h-3 w-4 sm:w-5 rounded-xs bg-violet-400' />
                  <span className='h-3 w-4 sm:w-5 rounded-xs bg-text' />
                </div>
                <span className='text-[10px] text-muted'>⌘K · / · j/k</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 01 // Featured Posts Section */}
      {featuredPosts.length > 0 && (
        <section className='mx-auto max-w-[1200px] px-4 sm:px-6 pt-14 pb-8'>
          <div className='mb-6 flex items-baseline justify-between gap-4'>
            <div className='flex items-center gap-2.5 font-mono'>
              <span className='text-accent text-sm'>01 //</span>
              <h2 className='text-lg sm:text-xl font-semibold text-white tracking-tight'>
                <Scramble
                  text='featured_dispatches'
                  trigger='inview'
                  duration={480}
                />
              </h2>
            </div>
            <span className='hidden sm:inline font-mono text-xs text-muted'>
              {explicitFeatured.length > 0
                ? 'pinned in notion'
                : 'latest deep dives'}
            </span>
          </div>

          <div className='grid grid-cols-1 md:grid-cols-3 gap-5'>
            {featuredPosts.map((post, idx) => {
              const cardCover = optimizeNotionImage(post.cover, 760)
              return (
                <SpotlightCard key={post.id} className='flex flex-col'>
                  <Link
                    href={`/${post.slug}`}
                    className='flex h-full flex-col no-underline'
                  >
                    <div className='relative aspect-video w-full overflow-hidden border-b border-white/8 bg-surface-2'>
                      {cardCover ? (
                        <>
                          <img
                            src={cardCover}
                            alt={post.title}
                            loading={idx === 0 ? 'eager' : 'lazy'}
                            decoding='async'
                            style={{
                              objectPosition: `center ${(1 - post.coverPosition) * 100}%`
                            }}
                            className='size-full object-cover saturate-[0.78] contrast-[1.08] brightness-[0.88] transition-all duration-500 group-hover:scale-[1.05] group-hover:saturate-100 group-hover:brightness-100'
                          />
                          <div className='pointer-events-none absolute inset-0 bg-accent/10 mix-blend-color transition-opacity duration-500 group-hover:opacity-0' />
                          <div className='scanline-overlay pointer-events-none absolute inset-0 opacity-45' />
                        </>
                      ) : (
                        <div className='flex size-full items-center justify-center bg-dot-grid font-mono text-xs text-muted'>
                          [{post.slug}]
                        </div>
                      )}
                      <span className='absolute top-2.5 left-2.5 rounded border border-white/15 bg-bg/85 px-2 py-0.5 font-mono text-[10px] text-text/90 backdrop-blur-xs tabular-nums'>
                        {formatDate(post.published)}
                      </span>
                      <span className='absolute top-2.5 right-2.5 rounded border border-accent/40 bg-bg/85 px-1.5 py-0.5 font-mono text-[10px] text-accent backdrop-blur-xs'>
                        #{String(idx + 1).padStart(2, '0')}
                      </span>
                    </div>

                    <div className='flex flex-1 flex-col justify-between gap-4 p-5'>
                      <div className='space-y-2'>
                        <h3 className='font-sans text-[16.5px] font-semibold leading-snug text-white group-hover:text-accent transition-colors line-clamp-2'>
                          {post.icon && (
                            <span className='mr-1.5'>{post.icon}</span>
                          )}
                          {post.title}
                        </h3>
                        {post.description && (
                          <p className='text-[13px] leading-relaxed text-muted line-clamp-3'>
                            {post.description}
                          </p>
                        )}
                      </div>

                      <div className='flex flex-wrap items-center gap-1.5 pt-2.5 border-t border-white/6'>
                        {post.tags.slice(0, 3).map((tag) => (
                          <span
                            key={tag.name}
                            className={`rounded border px-1.5 py-0.5 font-mono text-[10px] leading-none ${tagToneClasses(tag.tone)}`}
                          >
                            {tag.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  </Link>
                </SpotlightCard>
              )
            })}
          </div>
        </section>
      )}

      {/* 02 & 03 // Engineering Domains, Interactive Topic Spectrum & Full Posts Table */}
      <HomeCatalog posts={catalogPosts} tags={tags} />

      {/* 04 // Mount Points & System Endpoints */}
      <section className='mx-auto max-w-[1200px] px-4 sm:px-6 pt-2 pb-20'>
        <div className='mb-5 flex items-baseline justify-between gap-4'>
          <div className='flex items-center gap-2.5 font-mono'>
            <span className='text-accent text-sm'>04 //</span>
            <h2 className='text-lg sm:text-xl font-semibold text-white tracking-tight'>
              <Scramble
                text='mount_points & endpoints'
                trigger='inview'
                duration={450}
              />
            </h2>
          </div>
          <span className='hidden sm:inline font-mono text-xs text-muted'>
            notion synced nodes & feeds
          </span>
        </div>

        <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 font-mono'>
          {pages.map((p) => (
            <SpotlightCard key={p.id} className='p-4'>
              <Link
                href={`/${p.slug}`}
                className='flex flex-col gap-2 no-underline h-full justify-between'
              >
                <div className='flex items-center justify-between text-[11px] text-muted'>
                  <span className='text-cyan'>node://page</span>
                  <span>→</span>
                </div>
                <div className='text-sm font-semibold text-white group-hover:text-accent transition-colors'>
                  ~/{p.slug}.md
                </div>
                <div className='text-xs text-muted'>
                  {p.title} — synced from Notion workspace
                </div>
              </Link>
            </SpotlightCard>
          ))}

          <SpotlightCard className='p-4'>
            <a
              href='/feed'
              data-umami-event='rss_click'
              data-umami-event-source='home'
              className='flex flex-col gap-2 no-underline h-full justify-between'
            >
              <div className='flex items-center justify-between text-[11px] text-muted'>
                <span className='text-amber'>application/rss+xml</span>
                <span>↗</span>
              </div>
              <div className='text-sm font-semibold text-white group-hover:text-amber transition-colors'>
                ~/feed.xml
              </div>
              <div className='text-xs text-muted'>
                Subscribe via RSS reader for instant updates
              </div>
            </a>
          </SpotlightCard>

          <SpotlightCard className='p-4'>
            <a
              href={socialLinks.github}
              target='_blank'
              rel='noopener noreferrer'
              className='flex flex-col gap-2 no-underline h-full justify-between'
            >
              <div className='flex items-center justify-between text-[11px] text-muted'>
                <span className='text-accent'>git://remote</span>
                <span>↗</span>
              </div>
              <div className='text-sm font-semibold text-white group-hover:text-accent transition-colors'>
                github.com/{site.github}
              </div>
              <div className='text-xs text-muted'>
                Open-source projects, experiments & code
              </div>
            </a>
          </SpotlightCard>
        </div>
      </section>
    </div>
  )
}
