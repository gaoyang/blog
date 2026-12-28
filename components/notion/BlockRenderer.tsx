import katex from 'katex'
import Link from 'next/link'
import type {
  Block,
  CodeBlock as NotionCodeBlock,
  Decoration,
  ExtendedRecordMap
} from 'notion-types'
import {
  defaultMapImageUrl,
  getBlockTitle,
  getBlockValue,
  idToUuid,
  uuidToId
} from 'notion-utils'

import { extractToc } from '@/lib/notion/toc'
import { isDev } from '@/lib/site'

import { CodeBlock } from './CodeBlock'
import { ImageBlock } from './ImageBlock'
import { RichText } from './RichText'

interface RenderContext {
  recordMap: ExtendedRecordMap
  slugById: Record<string, string>
  rootPageId: string
}

const CALLOUT_BG = {
  gray_background: 'border-white/12 bg-surface-2/80',
  brown_background: 'border-amber-500/25 bg-amber-950/20',
  orange_background: 'border-amber/30 bg-amber/8',
  yellow_background: 'border-yellow-400/25 bg-yellow-500/8',
  teal_background: 'border-accent/30 bg-accent/8',
  green_background: 'border-accent/30 bg-accent/8',
  blue_background: 'border-cyan/30 bg-cyan/8',
  purple_background: 'border-violet-400/30 bg-violet-500/10',
  pink_background: 'border-magenta/30 bg-magenta/8',
  red_background: 'border-rose-400/30 bg-rose-500/10'
} as const satisfies Record<string, string>

function getCalloutTone(color: string): string {
  if (color in CALLOUT_BG) {
    return CALLOUT_BG[color as keyof typeof CALLOUT_BG]
  }
  return 'border-white/12 bg-surface'
}

function getPlainText(decorations?: Decoration[]): string {
  if (!decorations) return ''
  return decorations.map((d) => d[0]).join('')
}

function getEmbedUrl(rawUrl: string): string | null {
  try {
    const url = new URL(rawUrl)
    if (url.hostname.includes('youtube.com') && url.searchParams.get('v')) {
      return `https://www.youtube.com/embed/${url.searchParams.get('v')}`
    }
    if (url.hostname === 'youtu.be' && url.pathname.length > 1) {
      return `https://www.youtube.com/embed/${url.pathname.slice(1)}`
    }
    if (
      url.hostname.includes('bilibili.com') &&
      url.pathname.includes('/video/')
    ) {
      const bvid = url.pathname.split('/video/')[1]?.split('/')[0]
      if (bvid) {
        return `https://player.bilibili.com/player.html?bvid=${bvid}&high_quality=1&autoplay=0`
      }
    }
    if (url.hostname.includes('vimeo.com')) {
      const id = url.pathname.replaceAll('/', '')
      if (/^\d+$/.test(id)) return `https://player.vimeo.com/video/${id}`
    }
  } catch {
    return null
  }
  return null
}

function getHostname(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, '')
  } catch {
    return rawUrl
  }
}

async function RenderBlockList({
  blockIds,
  ctx
}: {
  blockIds?: string[]
  ctx: RenderContext
}) {
  if (!blockIds || blockIds.length === 0) return null

  const blocks: Block[] = []
  for (const id of blockIds) {
    const block = getBlockValue<Block>(ctx.recordMap.block[id])
    if (block) blocks.push(block)
  }

  const elements: React.ReactNode[] = []
  let i = 0

  while (i < blocks.length) {
    const current = blocks[i]!

    // Group consecutive bulleted_list items
    if (current.type === 'bulleted_list') {
      const items: Block[] = []
      while (i < blocks.length && blocks[i]!.type === 'bulleted_list') {
        items.push(blocks[i]!)
        i += 1
      }
      elements.push(
        <ul
          key={`ul-${items[0]!.id}`}
          className='my-4 space-y-2 pl-5 list-none'
        >
          {items.map((item) => (
            <li key={item.id} className='relative pl-2'>
              <span
                aria-hidden='true'
                className='absolute -left-4 top-[0.65em] size-1.5 rounded-xs bg-accent/70'
              />
              <div>
                <RichText
                  value={item.properties?.title}
                  recordMap={ctx.recordMap}
                  slugById={ctx.slugById}
                />
              </div>
              {item.content && item.content.length > 0 && (
                <div className='mt-1.5'>
                  <RenderBlockList blockIds={item.content} ctx={ctx} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )
      continue
    }

    // Group consecutive numbered_list items
    if (current.type === 'numbered_list') {
      const items: Block[] = []
      while (i < blocks.length && blocks[i]!.type === 'numbered_list') {
        items.push(blocks[i]!)
        i += 1
      }
      const startIndex =
        (items[0]!.format as { list_start_index?: number } | undefined)
          ?.list_start_index ?? 1
      elements.push(
        <ol
          key={`ol-${items[0]!.id}`}
          start={startIndex}
          className='my-4 space-y-2 pl-6 list-decimal marker:font-mono marker:text-xs marker:text-accent/80'
        >
          {items.map((item) => (
            <li key={item.id} className='pl-1'>
              <div>
                <RichText
                  value={item.properties?.title}
                  recordMap={ctx.recordMap}
                  slugById={ctx.slugById}
                />
              </div>
              {item.content && item.content.length > 0 && (
                <div className='mt-1.5'>
                  <RenderBlockList blockIds={item.content} ctx={ctx} />
                </div>
              )}
            </li>
          ))}
        </ol>
      )
      continue
    }

    elements.push(<RenderBlock key={current.id} block={current} ctx={ctx} />)
    i += 1
  }

  return <>{elements}</>
}

async function RenderBlock({
  block,
  ctx
}: {
  block: Block
  ctx: RenderContext
}) {
  const { recordMap, slugById } = ctx
  const id = uuidToId(block.id)

  switch (block.type) {
    case 'text': {
      const title = block.properties?.title
      const hasChildren = Boolean(block.content?.length)
      if (!title && !hasChildren) {
        return <div className='h-3' aria-hidden='true' />
      }
      return (
        <div className='my-4'>
          {title && (
            <p className='text-text/92 leading-[1.85] break-words'>
              <RichText
                value={title}
                recordMap={recordMap}
                slugById={slugById}
              />
            </p>
          )}
          {hasChildren && (
            <div className='pl-5 border-l border-white/8 mt-2'>
              <RenderBlockList blockIds={block.content} ctx={ctx} />
            </div>
          )}
        </div>
      )
    }

    case 'header':
    case 'sub_header':
    case 'sub_sub_header': {
      const isToggleable = Boolean(
        (block.format as { toggleable?: boolean } | undefined)?.toggleable
      )
      const Tag =
        block.type === 'header'
          ? 'h2'
          : block.type === 'sub_header'
            ? 'h3'
            : 'h4'
      const prefix =
        block.type === 'header'
          ? '##'
          : block.type === 'sub_header'
            ? '###'
            : '####'
      const headingClass =
        block.type === 'header'
          ? 'text-[1.45rem] sm:text-[1.6rem] mt-12 mb-4 pb-2 border-b border-white/8'
          : block.type === 'sub_header'
            ? 'text-[1.2rem] sm:text-[1.3rem] mt-9 mb-3'
            : 'text-[1.05rem] sm:text-[1.12rem] mt-7 mb-2.5'

      const headingEl = (
        <Tag
          id={id}
          data-prefix={prefix}
          className={`notion-heading group scroll-mt-24 font-mono font-semibold tracking-tight text-white flex items-baseline gap-2 ${headingClass}`}
        >
          <span className='min-w-0'>
            <RichText
              value={block.properties?.title}
              recordMap={recordMap}
              slugById={slugById}
            />
          </span>
          <a
            href={`#${id}`}
            aria-label='Copy section link'
            className='shrink-0 text-accent/0 group-hover:text-accent/80 focus:text-accent transition-colors text-sm no-underline'
          >
            #
          </a>
        </Tag>
      )

      if (isToggleable && block.content?.length) {
        return (
          <details className='my-4 group/toggle'>
            <summary className='cursor-pointer list-none flex items-center gap-2'>
              <span className='font-mono text-xs text-accent transition-transform group-open/toggle:rotate-90'>
                ▸
              </span>
              <div className='flex-1'>{headingEl}</div>
            </summary>
            <div className='pl-5 mt-2'>
              <RenderBlockList blockIds={block.content} ctx={ctx} />
            </div>
          </details>
        )
      }

      return headingEl
    }

    case 'to_do': {
      const checked = block.properties?.checked?.[0]?.[0] === 'Yes'
      return (
        <div className='my-2 flex items-start gap-2.5'>
          <span
            className={`mt-1 shrink-0 font-mono text-xs select-none ${
              checked ? 'text-accent' : 'text-muted'
            }`}
          >
            {checked ? '[x]' : '[ ]'}
          </span>
          <div
            className={`flex-1 ${checked ? 'line-through text-muted' : 'text-text/92'}`}
          >
            <RichText
              value={block.properties?.title}
              recordMap={recordMap}
              slugById={slugById}
            />
            {block.content && block.content.length > 0 && (
              <div className='mt-1.5'>
                <RenderBlockList blockIds={block.content} ctx={ctx} />
              </div>
            )}
          </div>
        </div>
      )
    }

    case 'toggle':
      return (
        <details className='my-4 rounded-lg border border-white/10 bg-surface/60 px-4 py-3 group/toggle'>
          <summary className='cursor-pointer list-none flex items-start gap-2.5 font-medium text-white select-none'>
            <span className='mt-1 font-mono text-xs text-accent transition-transform group-open/toggle:rotate-90'>
              ▸
            </span>
            <span className='flex-1'>
              <RichText
                value={block.properties?.title}
                recordMap={recordMap}
                slugById={slugById}
              />
            </span>
          </summary>
          {block.content && block.content.length > 0 && (
            <div className='mt-3 pl-5 border-l border-white/10'>
              <RenderBlockList blockIds={block.content} ctx={ctx} />
            </div>
          )}
        </details>
      )

    case 'quote':
      return (
        <blockquote className='my-6 border-l-2 border-accent/70 bg-surface/70 rounded-r-lg px-5 py-3.5 text-text/90'>
          <p className='leading-[1.85]'>
            <RichText
              value={block.properties?.title}
              recordMap={recordMap}
              slugById={slugById}
            />
          </p>
          {block.content && block.content.length > 0 && (
            <div className='mt-2'>
              <RenderBlockList blockIds={block.content} ctx={ctx} />
            </div>
          )}
        </blockquote>
      )

    case 'callout': {
      const color =
        (block.format as { block_color?: string } | undefined)?.block_color ??
        ''
      const rawIcon = (block.format as { page_icon?: string } | undefined)
        ?.page_icon
      const iconUrl =
        rawIcon &&
        (rawIcon.startsWith('http') ||
          rawIcon.startsWith('/') ||
          rawIcon.startsWith('attachment:'))
          ? defaultMapImageUrl(rawIcon, block)
          : null

      const toneClass = getCalloutTone(color)

      return (
        <aside
          className={`my-6 flex gap-3.5 rounded-lg border p-4 ${toneClass}`}
        >
          {rawIcon && (
            <div className='shrink-0 pt-0.5 text-lg leading-none select-none'>
              {iconUrl ? (
                <img
                  src={iconUrl}
                  alt=''
                  loading='lazy'
                  className='size-5 rounded object-cover'
                />
              ) : (
                <span>{rawIcon}</span>
              )}
            </div>
          )}
          <div className='min-w-0 flex-1 text-[15.5px] leading-[1.8]'>
            {block.properties?.title && (
              <div>
                <RichText
                  value={block.properties.title}
                  recordMap={recordMap}
                  slugById={slugById}
                />
              </div>
            )}
            {block.content && block.content.length > 0 && (
              <div className='mt-2'>
                <RenderBlockList blockIds={block.content} ctx={ctx} />
              </div>
            )}
          </div>
        </aside>
      )
    }

    case 'divider':
      return (
        <div className='my-9 flex items-center gap-3' role='separator'>
          <div className='h-px flex-1 bg-gradient-to-r from-transparent via-white/14 to-transparent' />
          <span className='font-mono text-[10px] tracking-[0.25em] text-muted/60 select-none'>
            ///
          </span>
          <div className='h-px flex-1 bg-gradient-to-r from-transparent via-white/14 to-transparent' />
        </div>
      )

    case 'code':
      return (
        <CodeBlock
          block={block as NotionCodeBlock}
          recordMap={recordMap}
          slugById={slugById}
        />
      )

    case 'equation': {
      const expr = getPlainText(block.properties?.title)
      if (!expr) return null
      const html = katex.renderToString(expr, {
        displayMode: true,
        throwOnError: false,
        strict: false
      })
      return (
        <div
          className='my-6 overflow-x-auto rounded-lg border border-white/8 bg-surface/60 px-4 py-4 text-center'
          dangerouslySetInnerHTML={{ __html: html }}
        />
      )
    }

    case 'image': {
      const format = block.format as
        | { display_source?: string; block_width?: number }
        | undefined
      const rawSrc =
        format?.display_source ?? block.properties?.source?.[0]?.[0]
      if (!rawSrc) return null
      const mappedSrc = defaultMapImageUrl(rawSrc, block)
      if (!mappedSrc) return null
      const captionDecorations = block.properties?.caption
      const altText = getPlainText(captionDecorations) || 'Article image'
      const captionNode =
        captionDecorations && captionDecorations.length > 0 ? (
          <RichText
            value={captionDecorations}
            recordMap={recordMap}
            slugById={slugById}
          />
        ) : undefined

      return (
        <ImageBlock
          src={mappedSrc}
          alt={altText}
          width={format?.block_width}
          caption={captionNode}
        />
      )
    }

    case 'video':
    case 'embed': {
      const format = block.format as { display_source?: string } | undefined
      const rawSrc =
        format?.display_source ?? block.properties?.source?.[0]?.[0]
      if (!rawSrc) return null
      const embedUrl = getEmbedUrl(rawSrc)
      const isDirectVideo = /\.(mp4|webm|ogg)(\?|$)/i.test(rawSrc)

      return (
        <figure className='my-6'>
          {isDirectVideo ? (
            <video
              src={rawSrc}
              controls
              className='w-full rounded-lg border border-white/10 bg-surface'
            />
          ) : embedUrl ? (
            <div className='relative aspect-video w-full overflow-hidden rounded-lg border border-white/10 bg-surface'>
              <iframe
                src={embedUrl}
                title={getHostname(rawSrc)}
                allowFullScreen
                loading='lazy'
                className='absolute inset-0 size-full border-0'
              />
            </div>
          ) : (
            <a
              href={rawSrc}
              target='_blank'
              rel='noopener noreferrer'
              className='flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-surface px-4 py-3 font-mono text-xs text-cyan hover:border-accent/40 hover:text-accent transition-colors'
            >
              <span className='truncate'>{rawSrc}</span>
              <span className='shrink-0'>↗</span>
            </a>
          )}
          {block.properties?.caption && (
            <figcaption className='mt-2 text-center font-mono text-xs text-muted'>
              <RichText
                value={block.properties.caption}
                recordMap={recordMap}
                slugById={slugById}
              />
            </figcaption>
          )}
        </figure>
      )
    }

    case 'bookmark': {
      const link = block.properties?.link?.[0]?.[0]
      if (!link) return null
      const title = getPlainText(block.properties?.title) || link
      const description = getPlainText(block.properties?.description)
      const format = block.format as
        | { bookmark_icon?: string; bookmark_cover?: string }
        | undefined

      return (
        <a
          href={link}
          target='_blank'
          rel='noopener noreferrer'
          className='group my-5 flex overflow-hidden rounded-lg border border-white/10 bg-surface hover:border-accent/45 transition-colors no-underline'
        >
          <div className='min-w-0 flex-1 p-4 flex flex-col justify-between gap-2'>
            <div>
              <div className='font-mono text-sm font-medium text-white group-hover:text-accent transition-colors line-clamp-1'>
                {title}
              </div>
              {description && (
                <p className='mt-1 text-xs text-muted line-clamp-2 leading-relaxed'>
                  {description}
                </p>
              )}
            </div>
            <div className='flex items-center gap-2 font-mono text-[11px] text-cyan/90'>
              {format?.bookmark_icon && (
                <img
                  src={format.bookmark_icon}
                  alt=''
                  loading='lazy'
                  className='size-3.5 rounded-xs shrink-0'
                />
              )}
              <span className='truncate'>{getHostname(link)}</span>
              <span className='shrink-0 text-muted group-hover:text-accent'>
                ↗
              </span>
            </div>
          </div>
          {format?.bookmark_cover && (
            <div className='hidden sm:block w-44 shrink-0 border-l border-white/8 bg-surface-2'>
              <img
                src={format.bookmark_cover}
                alt=''
                loading='lazy'
                className='size-full object-cover opacity-85 group-hover:opacity-100 transition-opacity'
              />
            </div>
          )}
        </a>
      )
    }

    case 'column_list': {
      const cols = (block.content ?? [])
        .map((cid) => getBlockValue<Block>(recordMap.block[cid]))
        .filter((b): b is Block => Boolean(b))

      if (cols.length === 0) return null

      const ratios = cols.map((col) => {
        const ratio = (col.format as { column_ratio?: number } | undefined)
          ?.column_ratio
        return typeof ratio === 'number' && ratio > 0 ? `${ratio}fr` : '1fr'
      })

      return (
        <div
          className='my-5 grid grid-cols-1 md:grid-cols-[var(--col-template)] gap-6'
          style={{ '--col-template': ratios.join(' ') } as React.CSSProperties}
        >
          {cols.map((col) => (
            <div key={col.id} className='min-w-0'>
              <RenderBlockList blockIds={col.content} ctx={ctx} />
            </div>
          ))}
        </div>
      )
    }

    case 'column':
      return (
        <div className='min-w-0'>
          <RenderBlockList blockIds={block.content} ctx={ctx} />
        </div>
      )

    case 'table': {
      const format = block.format as
        | {
            table_block_column_order?: string[]
            table_block_column_header?: boolean
            table_block_row_header?: boolean
          }
        | undefined
      const colOrder = format?.table_block_column_order ?? []
      const hasColHeader = Boolean(format?.table_block_column_header)
      const hasRowHeader = Boolean(format?.table_block_row_header)
      const rows = (block.content ?? [])
        .map((rid) => getBlockValue<Block>(recordMap.block[rid]))
        .filter((b): b is Block => Boolean(b && b.type === 'table_row'))

      if (rows.length === 0 || colOrder.length === 0) return null

      const headerRow = hasColHeader ? rows[0] : null
      const bodyRows = hasColHeader ? rows.slice(1) : rows

      return (
        <div className='my-6 overflow-x-auto rounded-lg border border-white/10 bg-surface'>
          <table className='w-full border-collapse text-left text-[14px]'>
            {headerRow && (
              <thead className='bg-surface-2/90 border-b border-white/10'>
                <tr>
                  {colOrder.map((colKey) => {
                    const cell = (
                      headerRow.properties as
                        | Record<string, Decoration[]>
                        | undefined
                    )?.[colKey]
                    return (
                      <th
                        key={colKey}
                        className='px-4 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-accent/90 border-r border-white/8 last:border-r-0'
                      >
                        <RichText
                          value={cell}
                          recordMap={recordMap}
                          slugById={slugById}
                        />
                      </th>
                    )
                  })}
                </tr>
              </thead>
            )}
            <tbody className='divide-y divide-white/8'>
              {bodyRows.map((row) => (
                <tr
                  key={row.id}
                  className='hover:bg-white/[0.025] transition-colors'
                >
                  {colOrder.map((colKey, colIndex) => {
                    const cell = (
                      row.properties as Record<string, Decoration[]> | undefined
                    )?.[colKey]
                    const isRowHead = hasRowHeader && colIndex === 0
                    const CellTag = isRowHead ? 'th' : 'td'
                    return (
                      <CellTag
                        key={colKey}
                        className={`px-4 py-2.5 align-top leading-relaxed border-r border-white/6 last:border-r-0 ${
                          isRowHead
                            ? 'font-mono text-xs font-medium text-white bg-surface-2/40'
                            : 'text-text/90'
                        }`}
                      >
                        <RichText
                          value={cell}
                          recordMap={recordMap}
                          slugById={slugById}
                        />
                      </CellTag>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
    }

    case 'page':
    case 'alias': {
      const targetId =
        block.type === 'alias'
          ? (block.format as { alias_pointer?: { id?: string } } | undefined)
              ?.alias_pointer?.id
          : block.id
      if (!targetId) return null
      const targetBlock =
        getBlockValue<Block>(recordMap.block[targetId]) ?? block
      const cleanId = uuidToId(targetId)
      const slug = slugById[cleanId] ?? slugById[targetId]
      const title = getBlockTitle(targetBlock, recordMap) || 'Untitled'

      if (!slug) {
        return (
          <div className='my-3 font-mono text-sm text-muted border border-white/8 rounded px-3 py-2 bg-surface'>
            ▸ {title}
          </div>
        )
      }

      return (
        <Link
          href={`/${slug}`}
          className='group my-4 flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-surface px-4 py-3 hover:border-accent/45 transition-colors no-underline'
        >
          <div className='flex items-center gap-2.5 min-w-0'>
            <span className='font-mono text-xs text-accent'>./</span>
            <span className='font-mono text-sm text-white group-hover:text-accent transition-colors truncate'>
              {title}
            </span>
          </div>
          <span className='font-mono text-xs text-muted group-hover:text-accent shrink-0'>
            →
          </span>
        </Link>
      )
    }

    case 'transclusion_container':
      return <RenderBlockList blockIds={block.content} ctx={ctx} />

    case 'transclusion_reference': {
      const targetId = (
        block.format as
          | { transclusion_reference_pointer?: { id?: string } }
          | undefined
      )?.transclusion_reference_pointer?.id
      if (!targetId) return null
      const targetBlock = getBlockValue<Block>(recordMap.block[targetId])
      if (!targetBlock) return null
      return <RenderBlockList blockIds={targetBlock.content} ctx={ctx} />
    }

    case 'table_of_contents': {
      const items = extractToc(recordMap, ctx.rootPageId)
      if (items.length === 0) return null
      return (
        <nav
          aria-label='Table of contents'
          className='my-6 rounded-lg border border-white/10 bg-surface p-4'
        >
          <div className='font-mono text-[11px] uppercase tracking-widest text-accent mb-2.5'>
            // table_of_contents
          </div>
          <ul className='space-y-1.5 font-mono text-xs'>
            {items.map((item) => (
              <li
                key={item.id}
                style={{ paddingLeft: `${(item.level - 1) * 12}px` }}
              >
                <a
                  href={`#${item.id}`}
                  className='text-muted hover:text-accent transition-colors no-underline'
                >
                  <span className='text-accent/50 mr-1.5'>›</span>
                  {item.text}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )
    }

    case 'file':
    case 'pdf': {
      const rawSrc = block.properties?.source?.[0]?.[0]
      if (!rawSrc) return null
      const mapped = defaultMapImageUrl(rawSrc, block) ?? rawSrc
      const label =
        getPlainText(
          block.type === 'file'
            ? block.properties?.title
            : block.properties?.caption
        ) || getHostname(rawSrc)
      return (
        <a
          href={mapped}
          target='_blank'
          rel='noopener noreferrer'
          className='group my-4 flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-surface px-4 py-3 font-mono text-xs hover:border-accent/45 transition-colors no-underline'
        >
          <span className='flex items-center gap-2 min-w-0'>
            <span className='text-amber'>[{block.type}]</span>
            <span className='text-white group-hover:text-accent truncate'>
              {label}
            </span>
          </span>
          <span className='text-muted group-hover:text-accent shrink-0'>
            download ↗
          </span>
        </a>
      )
    }

    case 'tweet': {
      const src = block.properties?.source?.[0]?.[0]
      if (!src) return null
      return (
        <a
          href={src}
          target='_blank'
          rel='noopener noreferrer'
          className='group my-5 flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-surface px-4 py-3.5 font-mono text-xs hover:border-cyan/45 transition-colors no-underline'
        >
          <div className='min-w-0'>
            <div className='text-cyan text-[11px] uppercase tracking-wider mb-1'>
              x / tweet
            </div>
            <div className='text-text/90 truncate'>{src}</div>
          </div>
          <span className='text-muted group-hover:text-cyan shrink-0'>↗</span>
        </a>
      )
    }

    case 'collection_view':
    case 'collection_view_page':
    case 'table_row':
      return null

    default:
      if (isDev) {
        console.warn(
          '[NotionRenderer] Unsupported block type:',
          block.type,
          block.id
        )
      }
      return null
  }
}

export async function NotionRenderer({
  recordMap,
  rootPageId,
  slugById
}: {
  recordMap: ExtendedRecordMap
  rootPageId: string
  slugById: Record<string, string>
}) {
  const rootUuid = idToUuid(rootPageId)
  const rootBlock = getBlockValue<Block>(recordMap.block[rootUuid])
  if (!rootBlock?.content?.length) {
    return (
      <p className='font-mono text-sm text-muted py-8'>// empty document</p>
    )
  }

  return (
    <div className='notion-prose text-[16.5px] sm:text-[17px] leading-[1.85] text-text'>
      <RenderBlockList
        blockIds={rootBlock.content}
        ctx={{ recordMap, slugById, rootPageId }}
      />
    </div>
  )
}
