import RSS from 'rss'

import { getSiteData } from '@/lib/notion'
import { host, site } from '@/lib/site'

export const revalidate = 3600

export async function GET() {
  const { posts } = await getSiteData()
  const ttlMinutes = 60
  const ttlSeconds = ttlMinutes * 60

  const feed = new RSS({
    title: site.name,
    description: site.description,
    site_url: host,
    feed_url: `${host}/feed`,
    language: site.language,
    ttl: ttlMinutes
  })

  for (const post of posts) {
    feed.item({
      title: post.title,
      url: `${host}/${post.slug}`,
      guid: post.id,
      date: new Date(post.published ?? post.lastUpdated ?? Date.now()),
      description: post.description || site.description,
      categories: post.tags.map((t) => t.name),
      author: post.author ?? site.author
    })
  }

  return new Response(feed.xml({ indent: true }), {
    headers: {
      'Cache-Control': `public, max-age=${ttlSeconds}, stale-while-revalidate=${ttlSeconds}`,
      'Content-Type': 'application/rss+xml; charset=utf-8'
    }
  })
}
