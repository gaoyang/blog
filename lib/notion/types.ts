import type { ExtendedRecordMap } from 'notion-types'

export type TagTone =
  | 'green'
  | 'cyan'
  | 'amber'
  | 'magenta'
  | 'violet'
  | 'blue'
  | 'muted'

export interface TagItem {
  name: string
  notionColor: string
  tone: TagTone
}

export interface TagSummary extends TagItem {
  count: number
}

export interface Post {
  id: string
  slug: string
  legacySlug: string | null
  title: string
  description: string
  tags: TagItem[]
  published: number | null
  lastUpdated: number | null
  featured: boolean
  cover: string | null
  coverPosition: number
  icon: string | null
  author: string | null
}

export interface SitePage {
  id: string
  slug: string
  legacySlug: string | null
  title: string
  icon: string | null
  cover: string | null
  coverPosition: number
}

export interface SiteData {
  posts: Post[]
  pages: SitePage[]
  tags: TagSummary[]
  bio: {
    zh: string
    en: string
  }
  slugById: Record<string, string>
  oldestPostAt: number | null
  latestPostAt: number | null
}

export interface TocItem {
  id: string
  text: string
  level: 1 | 2 | 3
}

export interface ReadTime {
  minutes: number
  words: number
  cjkChars: number
  latinWords: number
}

export type ResolvedRoute =
  | {
      kind: 'post'
      post: Post
      recordMap: ExtendedRecordMap
      toc: TocItem[]
      readTime: ReadTime
      prevPost: Post | null
      nextPost: Post | null
    }
  | {
      kind: 'page'
      page: SitePage
      recordMap: ExtendedRecordMap
      toc: TocItem[]
      readTime: ReadTime
    }
  | {
      kind: 'redirect'
      to: string
    }
