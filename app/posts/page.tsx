import type { Metadata } from 'next'
import { Suspense } from 'react'

import { Scramble } from '@/components/fx/Scramble'
import { PostsArchive } from '@/components/posts/PostsArchive'
import { getSiteData } from '@/lib/notion'

export const revalidate = 300

export const metadata: Metadata = {
  title: 'Posts',
  description: 'All articles synced from Notion, organized by year and tag.'
}

export default async function PostsPage() {
  const { posts, tags } = await getSiteData()

  return (
    <div className='bg-dot-grid min-h-[calc(100dvh-5.5rem)]'>
      <div className='mx-auto max-w-[1000px] px-4 sm:px-6 py-12 sm:py-16'>
        <header className='mb-10 space-y-3'>
          <div className='font-mono text-xs text-muted'>
            <span className='text-accent mr-2'>$</span>tree -L 2 ./posts
          </div>
          <h1 className='font-mono text-3xl sm:text-4xl font-bold tracking-tight text-white'>
            <Scramble text='~/posts' trigger='mount' duration={420} />
          </h1>
          <p className='text-sm text-muted max-w-xl'>
            共 {posts.length} 篇文章，涵盖 {tags.length} 个技术主题，实时从
            Notion 同步。
          </p>
        </header>

        <Suspense
          fallback={
            <div className='rounded-lg border border-white/10 bg-surface p-6 font-mono text-xs text-muted'>
              loading archive index…
            </div>
          }
        >
          <PostsArchive posts={posts} tags={tags} />
        </Suspense>
      </div>
    </div>
  )
}
