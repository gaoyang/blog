import type {
  CodeBlock as NotionCodeBlock,
  ExtendedRecordMap
} from 'notion-types'

import { highlightCode, normalizeLanguage } from '@/lib/highlight'

import { CopyButton } from './CopyButton'
import { Mermaid } from './Mermaid'
import { RichText } from './RichText'

export async function CodeBlock({
  block,
  recordMap,
  slugById
}: {
  block: NotionCodeBlock
  recordMap: ExtendedRecordMap
  slugById: Record<string, string>
}) {
  const code = (block.properties?.title ?? []).map((item) => item[0]).join('')
  const rawLang = block.properties?.language?.[0]?.[0]
  const { id, label } = normalizeLanguage(rawLang)
  const captionDecorations = block.properties?.caption
  const captionNode =
    captionDecorations && captionDecorations.length > 0 ? (
      <RichText
        value={captionDecorations}
        recordMap={recordMap}
        slugById={slugById}
      />
    ) : undefined

  if (id === 'mermaid' && code.trim()) {
    const fallbackHtml = await highlightCode(code, 'text')
    return (
      <Mermaid
        code={code.trim()}
        fallbackHtml={fallbackHtml}
        caption={captionNode}
      />
    )
  }

  const html = await highlightCode(code, rawLang)

  return (
    <figure className='my-6'>
      <div className='rounded-lg border border-white/10 bg-surface overflow-hidden shadow-[0_12px_32px_rgba(0,0,0,0.35)]'>
        <div className='flex items-center justify-between gap-2 px-3.5 py-2 border-b border-white/8 bg-surface-2/85'>
          <div className='flex items-center gap-2.5 min-w-0'>
            <span
              className='inline-flex items-center gap-1.5 shrink-0'
              aria-hidden='true'
            >
              <span className='size-2.5 rounded-full bg-white/15' />
              <span className='size-2.5 rounded-full bg-white/15' />
              <span className='size-2.5 rounded-full bg-accent/55' />
            </span>
            <span className='font-mono text-[11px] uppercase tracking-wider text-muted truncate'>
              {label}
            </span>
          </div>
          <CopyButton text={code} />
        </div>
        <div
          className='notion-shiki overflow-x-auto px-4 py-3.5 text-[13.5px] leading-[1.7] font-mono'
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </div>
      {captionNode && (
        <figcaption className='mt-2 text-center font-mono text-xs text-muted'>
          {captionNode}
        </figcaption>
      )}
    </figure>
  )
}
