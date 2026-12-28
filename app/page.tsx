import Link from 'next/link'
import pMap from 'p-map'

import { AsciiField } from '@/components/fx/AsciiField'
import { Scramble } from '@/components/fx/Scramble'
import { SpotlightCard } from '@/components/fx/SpotlightCard'
import { Typewriter } from '@/components/fx/Typewriter'
import {
  LatestPostsTable,
  type LatestPostRow
} from '@/components/home/LatestPostsTable'
import { formatDate, formatUptime, tagToneClasses } from '@/lib/format'
import { estimateReadTime, getNotionPage, getSiteData } from '@/lib/notion'
import { site, socialLinks } from '@/lib/site'

export const revalidate = 60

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
  const { posts, tags, bio, oldestPostAt, latestPostAt } = siteData

  const explicitFeatured = posts.filter((p) => p.featured)
  const featuredPosts = (
    explicitFeatured.length > 0 ? explicitFeatured : posts
  ).slice(0, 3)

  const latestRaw = posts.slice(0, 10)
  const latestPosts: LatestPostRow[] = await pMap(
    latestRaw,
    async (post) => {
      try {
        const recordMap = await getNotionPage(post.id)
        const { minutes } = estimateReadTime(recordMap, post.id)
        return { ...post, readMinutes: minutes }
      } catch {
        return { ...post, readMinutes: null }
      }
    },
    { concurrency: 4 }
  )

  return (
    <div className='relative'>
      {/* Hero Section with Interactive ASCII Field */}
      <section className='relative overflow-hidden border-b border-white/8 bg-fine-grid'>
        <AsciiField className='absolute inset-0 size-full' />
        <div
          aria-hidden='true'
          className='pointer-events-none absolute inset-0 bg-gradient-to-b from-bg/35 via-bg/55 to-bg'
        />

        <div className='relative z-10 mx-auto max-w-[1200px] px-4 sm:px-6 pt-12 pb-16 sm:pt-16 sm:pb-20'>
          <div className='grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-6 lg:gap-8 items-stretch'>
            {/* Left: Terminal Window */}
            <div className='corner-frame flex flex-col justify-between rounded-xl border border-white/12 bg-surface/88 backdrop-blur-md shadow-[0_24px_70px_rgba(0,0,0,0.55)] overflow-hidden'>
              <div className='flex items-center justify-between border-b border-white/8 bg-surface-2/80 px-4 py-2.5 font-mono text-[11px] text-muted'>
                <div className='flex items-center gap-2'>
                  <span className='inline-flex items-center gap-1.5'>
                    <span className='size-2.5 rounded-full bg-rose-400/70' />
                    <span className='size-2.5 rounded-full bg-amber/70' />
                    <span className='size-2.5 rounded-full bg-accent/80' />
                  </span>
                  <span className='ml-1 text-text/80'>
                    zsh — gaoyang@lgysh:~
                  </span>
                </div>
                <span className='text-accent/80'>● online</span>
              </div>

              <div className='p-6 sm:p-8 flex-1 flex flex-col justify-between gap-6'>
                <div className='space-y-4'>
                  <div className='font-mono text-sm text-muted'>
                    <span className='text-accent mr-2'>$</span>
                    <Typewriter
                      text='whoami --verbose'
                      speed={55}
                      delay={150}
                    />
                  </div>

                  <h1 className='font-mono text-3xl sm:text-4xl lg:text-[2.6rem] font-bold tracking-tight text-white leading-[1.15]'>
                    <Scramble
                      text={site.name}
                      trigger='mount'
                      duration={650}
                      delay={250}
                    />
                  </h1>

                  <p className='text-[15.5px] sm:text-base leading-[1.8] text-text/88 max-w-2xl'>
                    {bio.zh}
                  </p>
                  <p className='font-mono text-xs sm:text-[13px] leading-relaxed text-muted max-w-2xl'>
                    {bio.en}
                  </p>
                </div>

                <div className='flex flex-wrap items-center gap-3 pt-2 font-mono text-xs'>
                  <Link
                    href='/posts'
                    className='inline-flex items-center gap-2 rounded-md border border-accent/55 bg-accent/14 px-3.5 py-2 text-accent hover:bg-accent/22 transition-colors no-underline'
                  >
                    <span>$ ls ./posts</span>
                    <span>→</span>
                  </Link>
                  <a
                    href={socialLinks.github}
                    target='_blank'
                    rel='noopener noreferrer'
                    className='inline-flex items-center gap-1.5 rounded-md border border-white/12 bg-surface-2/80 px-3.5 py-2 text-text/90 hover:border-cyan/50 hover:text-cyan transition-colors no-underline'
                  >
                    <span>github/{site.github}</span>
                    <span>↗</span>
                  </a>
                  <a
                    href={socialLinks.twitter}
                    target='_blank'
                    rel='noopener noreferrer'
                    className='inline-flex items-center gap-1.5 rounded-md border border-white/12 bg-surface-2/80 px-3.5 py-2 text-muted hover:border-white/30 hover:text-text transition-colors no-underline'
                  >
                    <span>@{site.twitter}</span>
                    <span>↗</span>
                  </a>
                </div>
              </div>
            </div>

            {/* Right: Neofetch System Panel */}
            <div className='corner-frame rounded-xl border border-white/12 bg-surface/88 p-6 backdrop-blur-md shadow-[0_24px_70px_rgba(0,0,0,0.55)] font-mono flex flex-col justify-between gap-5'>
              <div className='flex items-center justify-between border-b border-white/8 pb-3 text-[11px] text-muted'>
                <span>
                  <span className='text-accent'>$</span> neofetch --blog
                </span>
                <span className='text-cyan'>{site.domain}</span>
              </div>

              <div className='flex flex-col sm:flex-row lg:flex-col xl:flex-row items-start gap-5'>
                <pre
                  aria-hidden='true'
                  className='shrink-0 text-[10px] sm:text-[11px] leading-[1.15] text-accent drop-shadow-[0_0_12px_rgba(60,255,158,0.28)] select-none'
                >
                  {ASCII_LOGO}
                </pre>

                <dl className='min-w-0 flex-1 space-y-1.5 text-xs'>
                  <div className='text-white font-semibold pb-1 border-b border-white/10'>
                    <span className='text-accent'>{site.author}</span>
                    <span className='text-muted'>@</span>
                    <span className='text-cyan'>{site.domain}</span>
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
                      {tags.length} topics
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
                    <dt className='w-20 shrink-0 text-accent'>source</dt>
                    <dd className='text-muted'>notion // isr 60s</dd>
                  </div>
                  <div className='flex gap-2'>
                    <dt className='w-20 shrink-0 text-accent'>shell</dt>
                    <dd className='text-muted'>next 16 + shiki</dd>
                  </div>
                </dl>
              </div>

              {/* Terminal color palette strip */}
              <div className='flex items-center justify-between border-t border-white/8 pt-3'>
                <div className='flex items-center gap-1.5' aria-hidden='true'>
                  <span className='h-3 w-5 rounded-xs bg-surface-2 border border-white/15' />
                  <span className='h-3 w-5 rounded-xs bg-rose-400/80' />
                  <span className='h-3 w-5 rounded-xs bg-accent' />
                  <span className='h-3 w-5 rounded-xs bg-amber' />
                  <span className='h-3 w-5 rounded-xs bg-cyan' />
                  <span className='h-3 w-5 rounded-xs bg-magenta' />
                  <span className='h-3 w-5 rounded-xs bg-violet-400' />
                  <span className='h-3 w-5 rounded-xs bg-text' />
                </div>
                <span className='text-[10px] text-muted'>press ⌘K / /</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Posts Section */}
      {featuredPosts.length > 0 && (
        <section className='mx-auto max-w-[1200px] px-4 sm:px-6 pt-14 pb-10'>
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
                : 'latest highlights'}
            </span>
          </div>

          <div className='grid grid-cols-1 md:grid-cols-3 gap-5'>
            {featuredPosts.map((post) => (
              <SpotlightCard
                key={post.id}
                className='flex flex-col overflow-hidden'
              >
                <Link
                  href={`/${post.slug}`}
                  className='flex h-full flex-col no-underline'
                >
                  <div className='relative aspect-video w-full overflow-hidden border-b border-white/8 bg-surface-2'>
                    {post.cover ? (
                      <>
                        <img
                          src={post.cover}
                          alt={post.title}
                          loading='lazy'
                          style={{
                            objectPosition: `center ${(1 - post.coverPosition) * 100}%`
                          }}
                          className='size-full object-cover saturate-[0.72] contrast-[1.08] brightness-[0.86] transition-all duration-500 group-hover:scale-[1.04] group-hover:saturate-100 group-hover:brightness-100'
                        />
                        <div className='pointer-events-none absolute inset-0 bg-accent/10 mix-blend-color transition-opacity duration-500 group-hover:opacity-0' />
                        <div className='scanline-overlay pointer-events-none absolute inset-0 opacity-45' />
                      </>
                    ) : (
                      <div className='flex size-full items-center justify-center bg-dot-grid font-mono text-xs text-muted'>
                        [{post.slug}]
                      </div>
                    )}
                    <span className='absolute top-2.5 left-2.5 rounded border border-white/15 bg-bg/80 px-2 py-0.5 font-mono text-[10px] text-text/90 backdrop-blur-xs tabular-nums'>
                      {formatDate(post.published)}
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

                    <div className='flex flex-wrap items-center gap-1.5 pt-2 border-t border-white/6'>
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
            ))}
          </div>
        </section>
      )}

      {/* Latest Posts ls -la Table */}
      <section className='mx-auto max-w-[1200px] px-4 sm:px-6 pt-8 pb-20'>
        <div className='mb-6 flex items-baseline justify-between gap-4'>
          <div className='flex items-center gap-2.5 font-mono'>
            <span className='text-accent text-sm'>02 //</span>
            <h2 className='text-lg sm:text-xl font-semibold text-white tracking-tight'>
              <Scramble text='ls -la ./posts' trigger='inview' duration={480} />
            </h2>
          </div>
          <span className='font-mono text-xs text-muted tabular-nums'>
            total {latestPosts.length} of {posts.length}
          </span>
        </div>

        <LatestPostsTable posts={latestPosts} />
      </section>
    </div>
  )
}
