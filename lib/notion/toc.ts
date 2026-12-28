import type { Block, ExtendedRecordMap } from 'notion-types'
import { getBlockTitle, getBlockValue, idToUuid, uuidToId } from 'notion-utils'

import type { TocItem } from './types'

const HEADING_LEVEL = {
  header: 1,
  sub_header: 2,
  sub_sub_header: 3
} as const satisfies Record<string, 1 | 2 | 3>

function getHeadingLevel(type: string): 1 | 2 | 3 | undefined {
  if (type in HEADING_LEVEL) {
    return HEADING_LEVEL[type as keyof typeof HEADING_LEVEL]
  }
  return undefined
}

export function extractToc(
  recordMap: ExtendedRecordMap,
  rootPageId: string
): TocItem[] {
  const rootUuid = idToUuid(rootPageId)
  const rootBlock = getBlockValue<Block>(recordMap.block[rootUuid])
  if (!rootBlock) return []

  const items: TocItem[] = []
  const visited = new Set<string>()

  function walk(blockId: string) {
    if (visited.has(blockId)) return
    visited.add(blockId)

    const block = getBlockValue<Block>(recordMap.block[blockId])
    if (!block) return

    const level = getHeadingLevel(block.type)
    if (level) {
      const text = getBlockTitle(block, recordMap).trim()
      if (text) {
        items.push({
          id: uuidToId(block.id),
          text,
          level
        })
      }
    }

    // Do not descend into nested subpages or database views
    if (
      blockId !== rootUuid &&
      (block.type === 'page' ||
        block.type === 'collection_view' ||
        block.type === 'collection_view_page')
    ) {
      return
    }

    if (block.type === 'transclusion_reference') {
      const targetId = block.format?.transclusion_reference_pointer?.id
      if (targetId) walk(targetId)
      return
    }

    for (const childId of block.content ?? []) {
      walk(childId)
    }
  }

  walk(rootUuid)
  return items
}
