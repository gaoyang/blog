import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, permanentRedirect } from 'next/navigation'

import { ReadingProgress } from '@/components/chrome/ReadingProgress'
import { TableOfContents } from '@/components/chrome/TableOfContents'
import { Scramble } from '@/components/fx/Scramble'
import { NotionRenderer } from '@/components/notion/BlockRenderer'
import { formatDate, optimizeNotionImage, tagToneClasses } from '@/lib/format'
import { getSiteData, resolveRoute } from '@/lib/notion'
import { host, site } from '@/lib/site'

export const revalidate = 300
export const dynamicParams = true

interface SlugPageProps {
  params: Promise<{ slug: string }>
}

export async function generateStaticParams() {
  const { posts, pages } = await getSiteData()
  return [
    ...posts.map((post) => ({ slug: post.slug })),
    ...pages.map((page) => ({ slug: page.slug }))
  ]
}

export async function generateMetadata({
  params
}: SlugPageProps): Promise<Metadata> {
  const { slug } = await params
  const resolved = await resolveRoute(slug)

  if (!resolved) {
    return {}
  }

  if (resolved.kind === 'redirect') {
    permanentRedirect(resolved.to)
  }

  if (resolved.kind === 'post') {
    const { post } = resolved
    const canonical = `${host}/${post.slug}`
    const description = post.description || site.description

    return {
      title: post.title,
      description,
      alternates: { canonical },
      openGraph: {
        type: 'article',
        url: canonical,
        title: post.title,
        description,
        publishedTime: post.published
          ? new Date(post.published).toISOString()
          : undefined,
        modifiedTime: post.lastUpdated
          ? new Date(post.lastUpdated).toISOString()
          : undefined,
        tags: post.tags.map((t) => t.name),
        images: post.cover ? [{ url: post.cover, alt: post.title }] : undefined
      },
      twitter: {
        card: 'summary_large_image',
        title: post.title,
        description,
        images: post.cover ? [post.cover] : undefined
      }
    }
  }

  const { page } = resolved
  const canonical = `${host}/${page.slug}`
  return {
    title: page.title,
    description: `${page.title} — ${site.name}`,
    alternates: { canonical },
    openGraph: {
      type: 'website',
      url: canonical,
      title: page.title,
      description: `${page.title} — ${site.name}`,
      images: page.cover ? [{ url: page.cover, alt: page.title }] : undefined
    }
  }
}

export default async function SlugPage({ params }: SlugPageProps) {
  const { slug } = await params
  const [resolved, siteData] = await Promise.all([
    resolveRoute(slug),
    getSiteData()
  ])

  if (!resolved) {
    notFound()
  }

  if (resolved.kind === 'redirect') {
    permanentRedirect(resolved.to)
  }

  const isPost = resolved.kind === 'post'
  const title = isPost ? resolved.post.title : resolved.page.title
  const icon = isPost ? resolved.post.icon : resolved.page.icon
  const cover = isPost ? resolved.post.cover : resolved.page.cover
  const coverPosition = isPost
    ? resolved.post.coverPosition
    : resolved.page.coverPosition
  const currentSlug = isPost ? resolved.post.slug : resolved.page.slug
  const rootPageId = isPost ? resolved.post.id : resolved.page.id
  const breadcrumb = isPost
    ? `~/posts/${currentSlug}.md`
    : `~/${currentSlug}.md`
  const hasToc = resolved.toc.length > 0

  return (
    <div className='bg-dot-grid min-h-[calc(100dvh-5.5rem)]'>
      <ReadingProgress />

      <article className='mx-auto max-w-[1120px] px-4 sm:px-6 pt-10 pb-20 sm:pt-14'>
        {/* Header block constrained to article reading width on single col or aligned left */}
        <header className='mx-auto max-w-[740px] lg:mx-0 lg:max-w-[760px]'>
          {/* Breadcrumb */}
          <nav
            aria-label='Breadcrumb'
            className='mb-5 flex flex-wrap items-center gap-1.5 font-mono text-xs text-muted'
          >
            <Link
              href='/'
              className='hover:text-accent transition-colors no-underline'
            >
              ~
            </Link>
            {isPost && (
              <>
                <span className='text-white/25'>/</span>
                <Link
                  href='/posts'
                  className='hover:text-accent transition-colors no-underline'
                >
                  posts
                </Link>
              </>
            )}
            <span className='text-white/25'>/</span>
            <span className='text-accent truncate max-w-[260px] sm:max-w-md'>
              {currentSlug}.md
            </span>
          </nav>

          {/* Title */}
          <h1 className='font-mono text-2xl sm:text-3xl lg:text-[2.15rem] font-bold tracking-tight text-white leading-[1.3]'>
            {icon && !icon.startsWith('http') && (
              <span className='mr-2.5 inline-block align-baseline'>{icon}</span>
            )}
            <Scramble text={title} trigger='mount' duration={520} />
          </h1>

          {/* Description */}
          {isPost && resolved.post.description && (
            <p className='mt-4 text-[15.5px] leading-relaxed text-muted'>
              {resolved.post.description}
            </p>
          )}

          {/* Meta row */}
          <div className='mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 border-y border-white/10 py-3 font-mono text-xs text-muted'>
            {isPost && (
              <span className='tabular-nums'>
                <span className='text-accent/70 mr-1'>date:</span>
                {formatDate(resolved.post.published)}
              </span>
            )}
            <span className='tabular-nums'>
              <span className='text-accent/70 mr-1'>read:</span>
              {resolved.readTime.minutes} min
            </span>
            <span className='tabular-nums'>
              <span className='text-accent/70 mr-1'>size:</span>
              {resolved.readTime.words.toLocaleString()} words
            </span>
            <span className='hidden sm:inline text-white/20'>│</span>
            <span className='hidden sm:inline text-muted/80 truncate'>
              {breadcrumb}
            </span>
          </div>

          {/* Tags */}
          {isPost && resolved.post.tags.length > 0 && (
            <div className='mt-4 flex flex-wrap gap-2'>
              {resolved.post.tags.map((tag) => (
                <Link
                  key={tag.name}
                  href={`/posts?tag=${encodeURIComponent(tag.name)}`}
                  className={`rounded border px-2 py-0.5 font-mono text-[11px] hover:border-accent hover:text-accent transition-colors no-underline ${tagToneClasses(tag.tone)}`}
                >
                  --tag={tag.name}
                </Link>
              ))}
            </div>
          )}

          {/* Cover image */}
          {cover && (
            <div className='corner-frame relative mt-8 aspect-video w-full border border-white/12 bg-surface'>
              <div className='relative size-full overflow-hidden rounded-[2px]'>
                <img
                  src={optimizeNotionImage(cover, 1400) ?? cover}
                  alt={title}
                  decoding='async'
                  style={{
                    objectPosition: `center ${(1 - coverPosition) * 100}%`
                  }}
                  className='size-full object-cover'
                />
                <div className='scanline-overlay pointer-events-none absolute inset-0 opacity-35' />
              </div>
            </div>
          )}
        </header>

        {/* Body + Sticky TOC */}
        <div
          className={`mt-10 grid grid-cols-1 gap-12 ${
            hasToc
              ? 'lg:grid-cols-[minmax(0,740px)_240px] lg:justify-between'
              : ''
          }`}
        >
          <div className='min-w-0 mx-auto w-full max-w-[740px] lg:mx-0'>
            <NotionRenderer
              recordMap={resolved.recordMap}
              rootPageId={rootPageId}
              slugById={siteData.slugById}
            />

            {/* Prev / Next Navigation */}
            {isPost && (resolved.prevPost || resolved.nextPost) && (
              <nav
                aria-label='Post navigation'
                className='mt-16 grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-white/10 pt-8 font-mono'
              >
                {resolved.prevPost ? (
                  <Link
                    href={`/${resolved.prevPost.slug}`}
                    className='corner-frame group flex flex-col gap-1.5 border border-white/10 bg-surface p-4 hover:border-accent/45 transition-colors no-underline'
                  >
                    <span className='text-[11px] text-muted'>← prev_post</span>
                    <span className='font-sans text-sm font-medium text-text group-hover:text-accent transition-colors line-clamp-2'>
                      {resolved.prevPost.title}
                    </span>
                  </Link>
                ) : (
                  <div />
                )}

                {resolved.nextPost ? (
                  <Link
                    href={`/${resolved.nextPost.slug}`}
                    className='corner-frame group flex flex-col gap-1.5 border border-white/10 bg-surface p-4 text-right hover:border-accent/45 transition-colors no-underline'
                  >
                    <span className='text-[11px] text-muted'>next_post →</span>
                    <span className='font-sans text-sm font-medium text-text group-hover:text-accent transition-colors line-clamp-2'>
                      {resolved.nextPost.title}
                    </span>
                  </Link>
                ) : (
                  <div />
                )}
              </nav>
            )}

            <div className='mt-10 flex items-center justify-between font-mono text-xs text-muted'>
              <Link
                href='/posts'
                className='inline-flex items-center gap-1.5 hover:text-accent transition-colors no-underline'
              >
                <span>←</span>
                <span>cd ~/posts</span>
              </Link>
              <a
                href='#top'
                className='hover:text-accent transition-colors no-underline'
              >
                ↑ top
              </a>
            </div>
          </div>

          {hasToc && (
            <div className='hidden lg:block'>
              <TableOfContents items={resolved.toc} />
            </div>
          )}
        </div>
      </article>
    </div>
  )
}
