'use client'

import { useEffect, useState } from 'react'

import type { TocItem } from '@/lib/notion/types'

export function TableOfContents({ items }: { items: TocItem[] }) {
  const [activeId, setActiveId] = useState<string>(items[0]?.id ?? '')

  useEffect(() => {
    if (items.length === 0) return

    const headings = items
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => Boolean(el))

    if (headings.length === 0) return

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id)
        }
      },
      {
        rootMargin: '-88px 0px -70% 0px',
        threshold: 0
      }
    )

    for (const h of headings) observer.observe(h)
    return () => observer.disconnect()
  }, [items])

  if (items.length === 0) return null

  return (
    <aside
      aria-label='On this page'
      className='sticky top-24 max-h-[calc(100vh-9rem)] overflow-y-auto pr-2'
    >
      <div className='mb-3 flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-muted'>
        <span className='size-1.5 rounded-full bg-accent' />
        <span>outline</span>
      </div>
      <ul className='space-y-1 border-l border-white/10 font-mono text-[12px]'>
        {items.map((item) => {
          const active = activeId === item.id
          return (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                style={{ paddingLeft: `${(item.level - 1) * 10 + 12}px` }}
                className={`-ml-px block border-l py-1 pr-2 leading-snug transition-colors no-underline ${
                  active
                    ? 'border-accent text-accent bg-accent/5'
                    : 'border-transparent text-muted hover:text-text hover:border-white/30'
                }`}
              >
                {item.text}
              </a>
            </li>
          )
        })}
      </ul>
    </aside>
  )
}
