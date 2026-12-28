import type { ExtendedRecordMap } from 'notion-types'
import { idToUuid, parsePageId } from 'notion-utils'
import pMemoize from 'p-memoize'
import { cache } from 'react'

import { notion } from './client'
import { getSiteData } from './posts'
import { estimateReadTime } from './read-time'
import { extractToc } from './toc'
import type { ResolvedRoute } from './types'

const getNotionPageMemoized = pMemoize(
  async (pageId: string): Promise<ExtendedRecordMap> =>
    notion.getPage(idToUuid(pageId), {
      ofetchOptions: { timeout: 30_000 }
    }),
  {
    cacheKey: ([pageId]) => `${pageId}:${Math.floor(Date.now() / 60_000)}`
  }
)

export const getNotionPage = cache(async (pageId: string) =>
  getNotionPageMemoized(pageId)
)

export const resolveRoute = cache(
  async (rawSlug: string): Promise<ResolvedRoute | null> => {
    const decoded = decodeURIComponent(rawSlug).trim()
    const lower = decoded.toLowerCase()
    const siteData = await getSiteData()

    // 1. Direct match on post slug
    const postIndex = siteData.posts.findIndex(
      (p) => p.slug.toLowerCase() === lower
    )
    if (postIndex !== -1) {
      const post = siteData.posts[postIndex]!
      const recordMap = await getNotionPage(post.id)
      const toc = extractToc(recordMap, post.id)
      const readTime = estimateReadTime(recordMap, post.id)
      const nextPost = postIndex > 0 ? siteData.posts[postIndex - 1]! : null
      const prevPost =
        postIndex < siteData.posts.length - 1
          ? siteData.posts[postIndex + 1]!
          : null

      return {
        kind: 'post',
        post,
        recordMap,
        toc,
        readTime,
        prevPost,
        nextPost
      }
    }

    // 2. Direct match on standalone page slug (About, Contact, etc.)
    const page = siteData.pages.find((p) => p.slug.toLowerCase() === lower)
    if (page) {
      const recordMap = await getNotionPage(page.id)
      const toc = extractToc(recordMap, page.id)
      const readTime = estimateReadTime(recordMap, page.id)

      return {
        kind: 'page',
        page,
        recordMap,
        toc,
        readTime
      }
    }

    // 3. Legacy slug redirect (post or page)
    const legacyPost = siteData.posts.find(
      (p) =>
        p.legacySlug &&
        p.legacySlug.toLowerCase() === lower &&
        p.slug !== p.legacySlug
    )
    if (legacyPost) {
      return { kind: 'redirect', to: `/${legacyPost.slug}` }
    }

    const legacyPage = siteData.pages.find(
      (p) =>
        p.legacySlug &&
        p.legacySlug.toLowerCase() === lower &&
        p.slug !== p.legacySlug
    )
    if (legacyPage) {
      return { kind: 'redirect', to: `/${legacyPage.slug}` }
    }

    // 4. Notion page UUID match (handles /<uuid> and /<old-title>-<uuid>)
    const parsedId = parsePageId(decoded, { uuid: false })
    if (parsedId) {
      const targetSlug = siteData.slugById[parsedId]
      if (targetSlug) {
        return { kind: 'redirect', to: `/${targetSlug}` }
      }
    }

    return null
  }
)
