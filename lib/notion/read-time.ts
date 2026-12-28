import type { Block, ExtendedRecordMap } from 'notion-types'
import { getBlockValue, idToUuid } from 'notion-utils'

import type { ReadTime } from './types'

const CJK_REGEX = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/g
const LATIN_WORD_REGEX = /[A-Za-z0-9_'-]+/g

function extractPlainTextFromDecorations(decorations: unknown): string {
  if (!Array.isArray(decorations)) return ''
  return decorations
    .map((item) =>
      Array.isArray(item) && typeof item[0] === 'string' ? item[0] : ''
    )
    .join('')
}

export function estimateReadTime(
  recordMap: ExtendedRecordMap,
  rootPageId: string
): ReadTime {
  const rootUuid = idToUuid(rootPageId)
  const visited = new Set<string>()
  const chunks: string[] = []

  function walk(blockId: string) {
    if (visited.has(blockId)) return
    visited.add(blockId)

    const block = getBlockValue<Block>(recordMap.block[blockId])
    if (!block) return

    if (
      blockId !== rootUuid &&
      (block.type === 'page' ||
        block.type === 'collection_view' ||
        block.type === 'collection_view_page')
    ) {
      return
    }

    const props = block.properties as Record<string, unknown> | undefined
    if (props?.title && blockId !== rootUuid) {
      const text = extractPlainTextFromDecorations(props.title)
      if (text) chunks.push(text)
    }
    if (block.type === 'table_row' && props) {
      for (const value of Object.values(props)) {
        const text = extractPlainTextFromDecorations(value)
        if (text) chunks.push(text)
      }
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

  const fullText = chunks.join(' ')
  const cjkChars = (fullText.match(CJK_REGEX) ?? []).length
  const latinWords = (
    fullText.replace(CJK_REGEX, ' ').match(LATIN_WORD_REGEX) ?? []
  ).length

  const minutes = Math.max(1, Math.round(cjkChars / 400 + latinWords / 200))
  const words = cjkChars + latinWords

  return {
    minutes,
    words,
    cjkChars,
    latinWords
  }
}
