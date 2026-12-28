import type { Block, Collection, ExtendedRecordMap } from 'notion-types'
import {
  defaultMapImageUrl,
  getAllPagesInSpace,
  getBlockTitle,
  getBlockValue,
  getCanonicalPageId,
  getPageProperty,
  idToUuid,
  uuidToId
} from 'notion-utils'
import { cache } from 'react'

import { site } from '@/lib/site'

import { notion } from './client'
import { createSwrCache } from './swr-cache'
import type {
  Post,
  SiteData,
  SitePage,
  TagItem,
  TagSummary,
  TagTone
} from './types'

const NOTION_COLOR_TO_TONE = {
  green: 'green',
  teal: 'green',
  blue: 'cyan',
  yellow: 'amber',
  orange: 'amber',
  pink: 'magenta',
  red: 'magenta',
  purple: 'violet',
  brown: 'amber',
  gray: 'muted',
  default: 'muted'
} as const satisfies Record<string, TagTone>

function mapNotionColor(color?: string): TagTone {
  if (!color || !(color in NOTION_COLOR_TO_TONE)) return 'muted'
  return NOTION_COLOR_TO_TONE[color as keyof typeof NOTION_COLOR_TO_TONE]
}

function normalizeSlug(raw: string | null | undefined): string | null {
  if (!raw) return null
  const cleaned = raw.trim().replace(/^\/+|\/+$/g, '')
  return cleaned || null
}

function mapIcon(rawIcon: string | undefined, block: Block): string | null {
  if (!rawIcon) return null
  if (
    rawIcon.startsWith('http') ||
    rawIcon.startsWith('/') ||
    rawIcon.startsWith('attachment:')
  ) {
    return defaultMapImageUrl(rawIcon, block) ?? null
  }
  return rawIcon
}

function mapCover(rawCover: string | undefined, block: Block): string | null {
  if (!rawCover) return null
  return defaultMapImageUrl(rawCover, block) ?? null
}

interface CollectionPostIds {
  collectionId: string | null
  blockIds: string[]
}

function extractCollectionPostIds(
  recordMap: ExtendedRecordMap
): CollectionPostIds {
  const collectionEntries = Object.entries(recordMap.collection ?? {})
  let targetCollectionId: string | null = null

  for (const [cid, entry] of collectionEntries) {
    const col = getBlockValue<Collection>(entry)
    const name = col?.name
      ?.map((part) => part[0])
      .join('')
      .trim()
    if (name === 'Blog Posts') {
      targetCollectionId = cid
      break
    }
  }

  if (!targetCollectionId && collectionEntries.length > 0) {
    targetCollectionId = collectionEntries[0]![0]
  }

  if (!targetCollectionId) {
    return { collectionId: null, blockIds: [] }
  }

  const queries = recordMap.collection_query?.[targetCollectionId] ?? {}
  const idSet = new Set<string>()
  for (const viewQuery of Object.values(queries)) {
    const q = viewQuery as
      | {
          collection_group_results?: { blockIds?: string[] }
          blockIds?: string[]
        }
      | undefined
    const ids = q?.collection_group_results?.blockIds ?? q?.blockIds ?? []
    for (const id of ids) {
      idSet.add(id)
    }
  }

  return {
    collectionId: targetCollectionId,
    blockIds: [...idSet]
  }
}

function extractTagColorMap(
  recordMap: ExtendedRecordMap,
  collectionId: string | null
): Map<string, string> {
  const map = new Map<string, string>()
  if (!collectionId) return map

  const col = getBlockValue<Collection>(recordMap.collection?.[collectionId])
  if (!col?.schema) return map

  for (const prop of Object.values(col.schema)) {
    if (prop.name === 'Tags' && Array.isArray(prop.options)) {
      for (const opt of prop.options) {
        if (opt.value) {
          map.set(opt.value, opt.color ?? 'default')
        }
      }
    }
  }

  return map
}

function extractRootBio(
  recordMap: ExtendedRecordMap,
  rootBlock: Block | undefined
) {
  const fallback = {
    zh: '全栈开发者与架构实践者，专注把复杂系统拆解得清晰、可靠、优雅。',
    en: site.description
  }

  if (!rootBlock?.content) return fallback

  const texts: string[] = []
  for (const childId of rootBlock.content) {
    const b = getBlockValue<Block>(recordMap.block[childId])
    if (!b) continue
    if (b.type === 'collection_view' || b.type === 'collection_view_page') break
    if (b.type === 'text') {
      const text = getBlockTitle(b, recordMap).trim()
      if (text) texts.push(text)
    }
  }

  const zh = texts.find((t) => /[\u4e00-\u9fff]/.test(t)) ?? fallback.zh
  const en =
    texts.find((t) => !/[\u4e00-\u9fff]/.test(t) && t.length > 30) ??
    fallback.en
  return { zh, en }
}

function collectChildPages(
  recordMap: ExtendedRecordMap,
  rootBlock: Block | undefined
): SitePage[] {
  if (!rootBlock) return []
  const pages: SitePage[] = []
  const seen = new Set<string>()

  function walk(blockId: string, depth: number) {
    if (depth > 4) return
    const block = getBlockValue<Block>(recordMap.block[blockId])
    if (!block) return

    if (depth > 0 && block.type === 'page') {
      const cleanId = uuidToId(block.id)
      if (seen.has(cleanId)) return
      seen.add(cleanId)

      const title = getBlockTitle(block, recordMap).trim() || 'Untitled'
      const legacySlug = normalizeSlug(
        getCanonicalPageId(block.id, recordMap, { uuid: false })
      )
      const explicitSlug = normalizeSlug(
        getPageProperty<string>('Slug', block, recordMap)
      )
      const slug = (
        explicitSlug ??
        legacySlug ??
        title.toLowerCase().replaceAll(/\s+/g, '-')
      ).toLowerCase()

      pages.push({
        id: cleanId,
        slug,
        legacySlug,
        title,
        icon: mapIcon(block.format?.page_icon, block),
        cover: mapCover(block.format?.page_cover, block),
        coverPosition: block.format?.page_cover_position ?? 0.5
      })
      return
    }

    if (
      block.type === 'collection_view' ||
      block.type === 'collection_view_page'
    ) {
      return
    }

    for (const childId of block.content ?? []) {
      walk(childId, depth + 1)
    }
  }

  walk(rootBlock.id, 0)
  return pages
}

function parsePostFromBlock(
  block: Block,
  recordMap: ExtendedRecordMap,
  tagColorMap: Map<string, string>
): Post | null {
  const isPublic = getPageProperty<boolean | null>('Public', block, recordMap)
  if (isPublic === false) return null

  const cleanId = uuidToId(block.id)
  const title = getBlockTitle(block, recordMap).trim() || 'Untitled'
  const explicitSlug = normalizeSlug(
    getPageProperty<string>('Slug', block, recordMap)
  )
  const legacySlug = normalizeSlug(
    getCanonicalPageId(block.id, recordMap, { uuid: false })
  )
  const slug = explicitSlug ?? legacySlug ?? cleanId

  const rawDescription = getPageProperty<string>(
    'Description',
    block,
    recordMap
  )
  const description =
    typeof rawDescription === 'string' ? rawDescription.trim() : ''

  const rawTags = getPageProperty<string[] | string>('Tags', block, recordMap)
  const tagNames = Array.isArray(rawTags)
    ? rawTags.filter(
        (t): t is string => typeof t === 'string' && t.trim().length > 0
      )
    : typeof rawTags === 'string' && rawTags.trim()
      ? [rawTags.trim()]
      : []

  const tags: TagItem[] = tagNames.map((name) => {
    const notionColor = tagColorMap.get(name) ?? 'default'
    return {
      name,
      notionColor,
      tone: mapNotionColor(notionColor)
    }
  })

  const rawPublished = getPageProperty<number>('Published', block, recordMap)
  const published =
    typeof rawPublished === 'number' && Number.isFinite(rawPublished)
      ? rawPublished
      : null

  const rawUpdated = getPageProperty<number>('Last Updated', block, recordMap)
  const lastUpdated =
    typeof rawUpdated === 'number' && Number.isFinite(rawUpdated)
      ? rawUpdated
      : null

  const featured = Boolean(
    getPageProperty<boolean>('Featured', block, recordMap)
  )
  const rawAuthor = getPageProperty<string>('Author', block, recordMap)
  const author =
    typeof rawAuthor === 'string' && rawAuthor.trim()
      ? rawAuthor.trim()
      : site.author

  return {
    id: cleanId,
    slug,
    legacySlug,
    title,
    description,
    tags,
    published,
    lastUpdated,
    featured,
    cover: mapCover(block.format?.page_cover, block),
    coverPosition: block.format?.page_cover_position ?? 0.5,
    icon: mapIcon(block.format?.page_icon, block),
    author
  }
}

async function fetchSiteDataImpl(): Promise<SiteData> {
  const rootUuid = idToUuid(site.rootNotionPageId)
  const recordMap = await notion.getPage(rootUuid, {
    ofetchOptions: { timeout: 30_000 }
  })

  const rootBlock = getBlockValue<Block>(recordMap.block[rootUuid])
  const { collectionId, blockIds } = extractCollectionPostIds(recordMap)
  const tagColorMap = extractTagColorMap(recordMap, collectionId)

  const posts: Post[] = []

  if (blockIds.length > 0) {
    for (const bid of blockIds) {
      const block = getBlockValue<Block>(recordMap.block[bid])
      if (!block || block.type !== 'page') continue
      const post = parsePostFromBlock(block, recordMap, tagColorMap)
      if (post) posts.push(post)
    }
  } else {
    // Fallback to getAllPagesInSpace if collection_query is empty
    const pageMap = await getAllPagesInSpace(
      rootUuid,
      undefined,
      (pageId) =>
        notion.getPage(pageId, { ofetchOptions: { timeout: 30_000 } }),
      { maxDepth: 1 }
    )
    for (const [pid, pageRecordMap] of Object.entries(pageMap)) {
      if (!pageRecordMap || uuidToId(pid) === uuidToId(rootUuid)) continue
      const block = getBlockValue<Block>(pageRecordMap.block[pid])
      if (
        !block ||
        block.type !== 'page' ||
        block.parent_table !== 'collection'
      )
        continue
      const post = parsePostFromBlock(block, pageRecordMap, tagColorMap)
      if (post) posts.push(post)
    }
  }

  posts.sort((a, b) => (b.published ?? 0) - (a.published ?? 0))

  const pages = collectChildPages(recordMap, rootBlock)
  const bio = extractRootBio(recordMap, rootBlock)

  const tagCounts = new Map<string, TagSummary>()
  for (const post of posts) {
    for (const tag of post.tags) {
      const existing = tagCounts.get(tag.name)
      if (existing) {
        existing.count += 1
      } else {
        tagCounts.set(tag.name, { ...tag, count: 1 })
      }
    }
  }

  const tags = [...tagCounts.values()].sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name)
  )

  const slugById: Record<string, string> = {}
  for (const post of posts) {
    slugById[post.id] = post.slug
    slugById[idToUuid(post.id)] = post.slug
  }
  for (const page of pages) {
    slugById[page.id] = page.slug
    slugById[idToUuid(page.id)] = page.slug
  }

  const datedPosts = posts
    .map((p) => p.published)
    .filter((ts): ts is number => ts !== null)

  const oldestPostAt = datedPosts.length > 0 ? Math.min(...datedPosts) : null
  const latestPostAt = datedPosts.length > 0 ? Math.max(...datedPosts) : null

  return {
    posts,
    pages,
    tags,
    bio,
    slugById,
    oldestPostAt,
    latestPostAt
  }
}

const getSiteDataSwr = createSwrCache(() => fetchSiteDataImpl(), {
  freshMs: 60_000,
  maxAgeMs: 24 * 3_600_000
})

export const getSiteData = cache(async (): Promise<SiteData> =>
  getSiteDataSwr('site')
)
