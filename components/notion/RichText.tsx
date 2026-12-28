import katex from 'katex'
import Link from 'next/link'
import type { Block, Decoration, ExtendedRecordMap } from 'notion-types'
import { getBlockTitle, getBlockValue, parsePageId } from 'notion-utils'
import { Fragment } from 'react'

const COLOR_MAP = {
  gray: 'text-muted',
  brown: 'text-amber-300/90',
  orange: 'text-amber',
  yellow: 'text-yellow-300',
  teal: 'text-accent',
  green: 'text-accent',
  blue: 'text-cyan',
  purple: 'text-violet-300',
  pink: 'text-magenta',
  red: 'text-rose-400',
  gray_background: 'bg-white/8 px-1 rounded',
  brown_background: 'bg-amber-900/35 px-1 rounded',
  orange_background: 'bg-amber/15 px-1 rounded',
  yellow_background: 'bg-yellow-500/15 px-1 rounded',
  teal_background: 'bg-accent/12 px-1 rounded',
  green_background: 'bg-accent/12 px-1 rounded',
  blue_background: 'bg-cyan/12 px-1 rounded',
  purple_background: 'bg-violet-500/18 px-1 rounded',
  pink_background: 'bg-magenta/15 px-1 rounded',
  red_background: 'bg-rose-500/18 px-1 rounded'
} as const satisfies Record<string, string>

interface ResolvedHref {
  href: string
  external: boolean
}

function getColorClass(color: string): string | undefined {
  if (color in COLOR_MAP) {
    return COLOR_MAP[color as keyof typeof COLOR_MAP]
  }
  return undefined
}

function resolveInternalHref(
  rawHref: string,
  slugById: Record<string, string>
): ResolvedHref {
  if (rawHref.startsWith('#')) {
    return { href: rawHref, external: false }
  }

  if (rawHref.startsWith('/')) {
    const id = parsePageId(rawHref, { uuid: false })
    if (id && slugById[id]) {
      return { href: `/${slugById[id]}`, external: false }
    }
    return { href: rawHref, external: false }
  }

  try {
    const parsed = new URL(rawHref)
    if (
      parsed.hostname.endsWith('notion.so') ||
      parsed.hostname.endsWith('notion.site')
    ) {
      const id = parsePageId(parsed.pathname, { uuid: false })
      if (id && slugById[id]) {
        return { href: `/${slugById[id]}`, external: false }
      }
    }
  } catch {
    // Keep as-is
  }

  return { href: rawHref, external: true }
}

export function RichText({
  value,
  recordMap,
  slugById
}: {
  value?: Decoration[]
  recordMap: ExtendedRecordMap
  slugById: Record<string, string>
}) {
  if (!value || value.length === 0) return null

  return (
    <>
      {value.map((decoration, index) => {
        const [text, modifiers] = decoration
        if (!modifiers || modifiers.length === 0) {
          return <Fragment key={index}>{text}</Fragment>
        }

        // Special token-only decorations
        for (const mod of modifiers) {
          const [type, arg] = mod as [string, unknown]

          if (type === 'e' && typeof arg === 'string') {
            const html = katex.renderToString(arg, {
              throwOnError: false,
              strict: false
            })
            return (
              <span
                key={index}
                className='notion-inline-math align-baseline'
                dangerouslySetInnerHTML={{ __html: html }}
              />
            )
          }

          if (type === 'p' && typeof arg === 'string') {
            const linkedBlock = getBlockValue<Block>(recordMap.block[arg])
            const cleanId = parsePageId(arg, { uuid: false })
            const targetSlug = (cleanId && slugById[cleanId]) || slugById[arg]
            const title = linkedBlock
              ? getBlockTitle(linkedBlock, recordMap)
              : text
            if (targetSlug) {
              return (
                <Link
                  key={index}
                  href={`/${targetSlug}`}
                  className='inline-flex items-center gap-1 rounded border border-white/10 bg-surface-2 px-1.5 py-0.5 font-mono text-[0.88em] text-cyan hover:border-accent/40 hover:text-accent transition-colors'
                >
                  <span className='text-accent/70'>↗</span>
                  <span>{title || targetSlug}</span>
                </Link>
              )
            }
            return (
              <span key={index} className='font-mono text-muted'>
                {title || text}
              </span>
            )
          }

          if (type === 'd' && arg && typeof arg === 'object') {
            const dateObj = arg as { start_date?: string; end_date?: string }
            const label = dateObj.end_date
              ? `${dateObj.start_date} → ${dateObj.end_date}`
              : (dateObj.start_date ?? text)
            return (
              <time
                key={index}
                className='font-mono text-[0.88em] text-amber bg-amber/10 border border-amber/20 rounded px-1.5 py-0.5'
              >
                @{label}
              </time>
            )
          }
        }

        let node: React.ReactNode = text
        let linkHref: string | null = null

        for (const mod of modifiers) {
          const [type, arg] = mod as [string, unknown]
          switch (type) {
            case 'b':
              node = (
                <strong className='font-semibold text-white'>{node}</strong>
              )
              break
            case 'i':
              node = <em className='italic text-text/95'>{node}</em>
              break
            case 's':
              node = <del className='line-through text-muted'>{node}</del>
              break
            case '_':
              node = (
                <span className='underline decoration-white/40 underline-offset-4'>
                  {node}
                </span>
              )
              break
            case 'c':
              node = (
                <code className='font-mono text-[0.86em] text-accent bg-surface-2 border border-white/10 rounded px-1.5 py-0.5 mx-0.5 break-words'>
                  {node}
                </code>
              )
              break
            case 'h':
              if (typeof arg === 'string') {
                const colorClass = getColorClass(arg)
                if (colorClass) {
                  node = <span className={colorClass}>{node}</span>
                }
              }
              break
            case 'a':
              if (typeof arg === 'string') {
                linkHref = arg
              }
              break
            case 'm':
              // Comment mark - keep content visible
              break
            default:
              break
          }
        }

        if (linkHref) {
          const resolved = resolveInternalHref(linkHref, slugById)
          if (resolved.external) {
            return (
              <a
                key={index}
                href={resolved.href}
                target='_blank'
                rel='noopener noreferrer'
                className='prose-link'
              >
                {node}
              </a>
            )
          }
          return (
            <Link key={index} href={resolved.href} className='prose-link'>
              {node}
            </Link>
          )
        }

        return <Fragment key={index}>{node}</Fragment>
      })}
    </>
  )
}
