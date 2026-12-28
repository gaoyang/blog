import type { ExtendedRecordMap } from 'notion-types'
import { idToUuid, parsePageId, uuidToId } from 'notion-utils'
import pMap from 'p-map'
import { cache } from 'react'

import { notion } from './client'
import { getSiteData } from './posts'
import { estimateReadTime } from './read-time'
import { createSwrCache } from './swr-cache'
import { extractToc } from './toc'
import type { Post, ResolvedRoute } from './types'

const readMinutesStore = new Map<string, number>()
let warmingInProgress = false

const getNotionPageSwr = createSwrCache(
  async (cleanId: string): Promise<ExtendedRecordMap> => {
    const recordMap = await notion.getPage(idToUuid(cleanId), {
      ofetchOptions: { timeout: 25_000 }
    })
    try {
      const rt = estimateReadTime(recordMap, cleanId)
      readMinutesStore.set(cleanId, rt.minutes)
    } catch {
      // Ignore read-time cache errors
    }
    return recordMap
  },
  {
    freshMs: 120_000,
    maxAgeMs: 24 * 3_600_000
  }
)

export const getNotionPage = cache(async (pageId: string) =>
  getNotionPageSwr(uuidToId(pageId))
)

export function getQuickReadMinutes(post: Post): number | null {
  return readMinutesStore.get(uuidToId(post.id)) ?? null
}

export function warmPostsInBackground(posts: Post[]): void {
  if (warmingInProgress) return
  const uncached = posts.filter((p) => !readMinutesStore.has(uuidToId(p.id)))
  if (uncached.length === 0) return

  warmingInProgress = true
  void pMap(
    uncached,
    async (post) => {
      try {
        await getNotionPageSwr(uuidToId(post.id))
      } catch {
        // Ignore background warm failures
      }
    },
    { concurrency: 3 }
  ).finally(() => {
    warmingInProgress = false
  })
}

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
