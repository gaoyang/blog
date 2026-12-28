import type { MetadataRoute } from 'next'

import { getSiteData } from '@/lib/notion'
import { host } from '@/lib/site'

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { posts, pages, latestPostAt } = await getSiteData()

  const routes: MetadataRoute.Sitemap = [
    {
      url: host,
      lastModified: latestPostAt ? new Date(latestPostAt) : new Date(),
      changeFrequency: 'daily',
      priority: 1
    },
    {
      url: `${host}/posts`,
      lastModified: latestPostAt ? new Date(latestPostAt) : new Date(),
      changeFrequency: 'daily',
      priority: 0.9
    },
    ...pages.map((page) => ({
      url: `${host}/${page.slug}`,
      changeFrequency: 'monthly' as const,
      priority: 0.6
    })),
    ...posts.map((post) => ({
      url: `${host}/${post.slug}`,
      lastModified: new Date(post.lastUpdated ?? post.published ?? Date.now()),
      changeFrequency: 'weekly' as const,
      priority: 0.8
    }))
  ]

  return routes
}
