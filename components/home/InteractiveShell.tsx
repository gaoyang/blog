'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'

import { useTerminal } from '@/components/chrome/TerminalProvider'
import { GlitchText } from '@/components/fx/GlitchText'
import { Typewriter } from '@/components/fx/Typewriter'
import { promptIdentity, site, socialLinks } from '@/lib/site'

export interface ShellPostSummary {
  slug: string
  title: string
  tags: string[]
}

interface HistoryEntry {
  id: number
  cmd: string
  output: React.ReactNode
}

const COMMAND_NAMES = [
  'help',
  'stack',
  'ls',
  'tags',
  'random',
  'whoami',
  'ping',
  'crt',
  'cd posts',
  'cd about',
  'cd contact',
  'clear'
]

export function InteractiveShell({
  bio,
  posts,
  topTags
}: {
  bio: { zh: string; en: string }
  posts: ShellPostSummary[]
  topTags: { name: string; count: number }[]
}) {
  const router = useRouter()
  const { toggleCrt, crtEnabled, setPaletteOpen } = useTerminal()
  const [input, setInput] = useState('')
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [cmdHistory, setCmdHistory] = useState<string[]>([])
  const [historyCursor, setHistoryCursor] = useState(-1)
  const seqRef = useRef(0)
  const logRef = useRef<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)

  function appendOutput(cmd: string, output: React.ReactNode) {
    seqRef.current += 1
    const nextId = seqRef.current
    setHistory((prev) => [...prev.slice(-5), { id: nextId, cmd, output }])
    window.requestAnimationFrame(() => {
      if (logRef.current) {
        logRef.current.scrollTop = logRef.current.scrollHeight
      }
    })
  }

  function executeCommand(rawCmd: string) {
    const trimmed = rawCmd.trim()
    if (!trimmed) return

    setCmdHistory((prev) => [...prev, trimmed])
    setHistoryCursor(-1)

    const lower = trimmed.toLowerCase()
    const parts = trimmed.split(/\s+/)
    const verb = (parts[0] ?? '').toLowerCase()
    const arg = parts.slice(1).join(' ').trim()

    if (lower === 'clear' || lower === 'cls') {
      setHistory([])
      return
    }

    if (verb === 'help' || verb === '?') {
      appendOutput(
        trimmed,
        <div className='grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-muted'>
          <div>
            <span className='text-accent'>stack</span> — engineering focus tree
          </div>
          <div>
            <span className='text-accent'>ls</span> — list latest articles
          </div>
          <div>
            <span className='text-accent'>tags</span> — top Notion topic stats
          </div>
          <div>
            <span className='text-accent'>cat &lt;slug&gt;</span> — open article
          </div>
          <div>
            <span className='text-accent'>cd posts|about</span> — navigate
          </div>
          <div>
            <span className='text-accent'>random</span> — open random post
          </div>
          <div>
            <span className='text-accent'>crt</span> — toggle CRT scanlines
          </div>
          <div>
            <span className='text-accent'>clear</span> — clear console output
          </div>
        </div>
      )
      return
    }

    if (verb === 'stack' || verb === 'arch') {
      appendOutput(
        trimmed,
        <pre className='text-[11px] leading-relaxed text-cyan/90 overflow-x-auto'>
          {[
            '┌─ AI Agent Harness   :: MCP Server · SKILL · Cross-Agent Memory · Claude Code',
            '├─ Systems & Runtime  :: .NET Span<T> · IL Emit Dynamic ORM · gRPC Isolation · CSnakes',
            '└─ Browser & UI Auto  :: Chrome CDP · Playwright Internals · Avalonia Headless · Vite SSR'
          ].join('\n')}
        </pre>
      )
      return
    }

    if (verb === 'ls' || lower === 'ls -la') {
      appendOutput(
        trimmed,
        <div className='space-y-1'>
          {posts.slice(0, 5).map((p) => (
            <div key={p.slug} className='flex items-center gap-2'>
              <span className='text-accent'>-rw-r--r--</span>
              <Link
                href={`/${p.slug}`}
                className='text-cyan hover:text-accent underline decoration-cyan/30 truncate'
              >
                {p.slug}.md
              </Link>
              <span className='hidden sm:inline text-muted truncate'>
                // {p.title}
              </span>
            </div>
          ))}
          <div className='text-muted pt-0.5'>
            … {posts.length} files total. Run{' '}
            <span className='text-accent'>cd posts</span> for full tree.
          </div>
        </div>
      )
      return
    }

    if (verb === 'tags') {
      appendOutput(
        trimmed,
        <div className='flex flex-wrap gap-2'>
          {topTags.slice(0, 10).map((t) => (
            <Link
              key={t.name}
              href={`/posts?tag=${encodeURIComponent(t.name)}`}
              className='rounded border border-accent/30 bg-accent/8 px-1.5 py-0.5 text-[11px] text-accent hover:bg-accent/18 no-underline'
            >
              #{t.name}({t.count})
            </Link>
          ))}
        </div>
      )
      return
    }

    if (verb === 'random') {
      if (posts.length > 0) {
        const pick = posts[Math.floor(Math.random() * posts.length)]!
        appendOutput(
          trimmed,
          <span className='text-accent'>→ opening /{pick.slug}…</span>
        )
        router.push(`/${pick.slug}`)
      }
      return
    }

    if (verb === 'crt') {
      toggleCrt()
      appendOutput(
        trimmed,
        <span className='text-amber'>
          CRT scanline filter toggled {crtEnabled ? 'OFF' : 'ON'}
        </span>
      )
      return
    }

    if (verb === 'ping') {
      appendOutput(
        trimmed,
        <span className='text-accent'>
          64 bytes from {promptIdentity} (swr_cache=HIT): icmp_seq=1 ttl=64
          time=0.42 ms
        </span>
      )
      return
    }

    if (verb === 'whoami') {
      appendOutput(
        trimmed,
        <span className='text-text/90'>
          {promptIdentity} — {bio.zh}
        </span>
      )
      return
    }

    if (verb === 'cd') {
      const target = arg
        .replace(/^\.?\//, '')
        .replace(/\/$/, '')
        .toLowerCase()
      if (!target || target === '~') {
        appendOutput(trimmed, <span className='text-muted'>already at ~</span>)
        return
      }
      if (target === 'posts' || target === 'about' || target === 'contact') {
        appendOutput(
          trimmed,
          <span className='text-accent'>→ cd /{target}</span>
        )
        router.push(`/${target}`)
        return
      }
      const matched = posts.find((p) => p.slug.toLowerCase().includes(target))
      if (matched) {
        appendOutput(
          trimmed,
          <span className='text-accent'>→ opening /{matched.slug}</span>
        )
        router.push(`/${matched.slug}`)
        return
      }
    }

    if (verb === 'cat' || verb === 'open') {
      const needle = arg
        .replace(/\.md$/i, '')
        .replace(/^\.?\//, '')
        .toLowerCase()
      if (!needle) {
        appendOutput(
          trimmed,
          <span className='text-magenta'>
            usage: cat &lt;slug-or-keyword&gt;
          </span>
        )
        return
      }
      const matched = posts.find(
        (p) =>
          p.slug.toLowerCase().includes(needle) ||
          p.title.toLowerCase().includes(needle)
      )
      if (matched) {
        appendOutput(
          trimmed,
          <span className='text-accent'>→ opening /{matched.slug}…</span>
        )
        router.push(`/${matched.slug}`)
        return
      }
      appendOutput(
        trimmed,
        <span className='text-magenta'>cat: {arg}: No matching post found</span>
      )
      return
    }

    // Fallback: search matching posts by keyword!
    const keywordMatches = posts.filter(
      (p) =>
        p.title.toLowerCase().includes(lower) ||
        p.slug.toLowerCase().includes(lower) ||
        p.tags.some((t) => t.toLowerCase().includes(lower))
    )
    if (keywordMatches.length > 0) {
      appendOutput(
        trimmed,
        <div className='space-y-1'>
          <div className='text-muted'>
            matched {keywordMatches.length} post(s) for &quot;{trimmed}&quot;:
          </div>
          {keywordMatches.slice(0, 4).map((m) => (
            <div key={m.slug}>
              <Link
                href={`/${m.slug}`}
                className='text-cyan hover:text-accent underline decoration-cyan/30'
              >
                → {m.title}
              </Link>
            </div>
          ))}
        </div>
      )
      return
    }

    appendOutput(
      trimmed,
      <span className='text-magenta'>
        zsh: command not found: {verb} (type{' '}
        <span className='text-accent'>help</span>)
      </span>
    )
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault()
      const current = input
      setInput('')
      executeCommand(current)
    } else if (e.key === 'Tab') {
      e.preventDefault()
      const lower = input.trim().toLowerCase()
      if (!lower) return
      const cmdMatch = COMMAND_NAMES.find((c) => c.startsWith(lower))
      if (cmdMatch) {
        setInput(cmdMatch)
        return
      }
      if (lower.startsWith('cat ')) {
        const partial = lower.slice(4).trim()
        const postMatch = posts.find((p) => p.slug.startsWith(partial))
        if (postMatch) setInput(`cat ${postMatch.slug}`)
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      if (cmdHistory.length === 0) return
      const nextIdx =
        historyCursor === -1
          ? cmdHistory.length - 1
          : Math.max(0, historyCursor - 1)
      setHistoryCursor(nextIdx)
      setInput(cmdHistory[nextIdx] ?? '')
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (historyCursor === -1) return
      const nextIdx = historyCursor + 1
      if (nextIdx >= cmdHistory.length) {
        setHistoryCursor(-1)
        setInput('')
      } else {
        setHistoryCursor(nextIdx)
        setInput(cmdHistory[nextIdx] ?? '')
      }
    }
  }

  return (
    <div className='corner-frame border border-white/12 bg-surface/90 backdrop-blur-md shadow-[0_24px_80px_rgba(0,0,0,0.65)]'>
      <div className='flex h-full flex-col justify-between overflow-hidden rounded-[2px]'>
        {/* Window Titlebar */}
        <div className='flex items-center justify-between border-b border-white/8 bg-surface-2/85 px-4 py-2.5 font-mono text-[11px] text-muted'>
          <div className='flex items-center gap-2'>
            <span className='inline-flex items-center gap-1.5'>
              <span
                style={{ backgroundColor: 'rgba(255, 95, 86, 0.85)' }}
                className='inline-block h-2.5 w-2.5 rounded-full'
              />
              <span
                style={{ backgroundColor: 'rgba(255, 189, 46, 0.85)' }}
                className='inline-block h-2.5 w-2.5 rounded-full'
              />
              <span
                style={{ backgroundColor: 'rgba(60, 255, 158, 0.9)' }}
                className='inline-block h-2.5 w-2.5 rounded-full'
              />
            </span>
            <span className='ml-1 text-text/85'>zsh — {promptIdentity}:~</span>
          </div>
          <span className='inline-flex items-center gap-1.5 text-accent'>
            <span className='inline-block h-1.5 w-1.5 rounded-full bg-accent animate-led' />
            <span>interactive</span>
          </span>
        </div>

        {/* Main Content + Interactive REPL */}
        <div className='p-6 sm:p-7 flex-1 flex flex-col justify-between gap-5'>
          <div className='space-y-3.5'>
            <div className='font-mono text-xs sm:text-sm text-muted'>
              <span className='text-accent mr-2'>$</span>
              <Typewriter
                text='whoami --verbose'
                speed={45}
                delay={80}
                showCursor={false}
              />
            </div>

            <h1 className='font-mono text-3xl sm:text-4xl lg:text-[2.65rem] font-bold tracking-tight text-white leading-[1.12]'>
              <GlitchText text={site.name} trigger='mount' />
            </h1>

            <p className='text-[15px] sm:text-[15.5px] leading-[1.78] text-text/90 max-w-2xl'>
              {bio.zh}
            </p>
            <p className='font-mono text-xs leading-relaxed text-muted max-w-2xl'>
              {bio.en}
            </p>
          </div>

          {/* Live REPL Output + Input Box */}
          <div
            onClick={() => inputRef.current?.focus()}
            className='rounded-lg border border-white/10 bg-bg/85 p-3.5 font-mono text-xs transition-colors focus-within:border-accent/55 focus-within:shadow-[0_0_24px_rgba(60,255,158,0.1)]'
          >
            {history.length > 0 && (
              <div
                ref={logRef}
                className='mb-3 max-h-40 space-y-2.5 overflow-y-auto border-b border-white/8 pb-3 pr-1'
              >
                {history.map((entry) => (
                  <div key={entry.id} className='space-y-1'>
                    <div className='text-muted'>
                      <span className='text-accent'>{promptIdentity}</span>
                      <span className='text-muted'>:</span>
                      <span className='text-cyan'>~</span>
                      <span className='text-muted'>$ </span>
                      <span className='text-white'>{entry.cmd}</span>
                    </div>
                    <div className='pl-2'>{entry.output}</div>
                  </div>
                ))}
              </div>
            )}

            <div className='flex items-center gap-1.5'>
              <span className='shrink-0 text-accent font-semibold'>
                {promptIdentity}
              </span>
              <span className='shrink-0 text-muted'>:</span>
              <span className='shrink-0 text-cyan'>~</span>
              <span className='shrink-0 text-muted'>$</span>
              <input
                ref={inputRef}
                type='text'
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                aria-label='Interactive terminal command input'
                placeholder='type `help`, `stack`, `ls`, `random` or keyword…'
                className='min-w-0 flex-1 bg-transparent text-xs text-white placeholder:text-muted/55 focus:outline-none'
              />
            </div>

            {/* Quick-fire shell pills */}
            <div className='mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-white/6 pt-2.5 text-[11px]'>
              <span className='text-muted/70 mr-0.5 select-none'>exec:</span>
              {(
                [
                  'stack',
                  'ls',
                  'tags',
                  'random',
                  'ping',
                  'crt',
                  'help'
                ] as const
              ).map((cmd) => (
                <button
                  key={cmd}
                  type='button'
                  onClick={(e) => {
                    e.stopPropagation()
                    executeCommand(cmd)
                  }}
                  className='rounded border border-white/10 bg-surface-2/80 px-2 py-0.5 text-muted hover:border-accent/50 hover:text-accent transition-colors cursor-pointer'
                >
                  {cmd}
                </button>
              ))}
              {history.length > 0 && (
                <button
                  type='button'
                  onClick={(e) => {
                    e.stopPropagation()
                    setHistory([])
                  }}
                  className='ml-auto rounded border border-white/10 bg-surface-2/60 px-2 py-0.5 text-muted hover:text-magenta hover:border-magenta/40 transition-colors cursor-pointer'
                >
                  clear
                </button>
              )}
            </div>
          </div>

          {/* Action Bar */}
          <div className='flex flex-wrap items-center gap-2.5 font-mono text-xs'>
            <Link
              href='/posts'
              className='inline-flex items-center gap-2 rounded-md border border-accent/60 bg-accent/15 px-3.5 py-2 text-accent shadow-[0_0_20px_rgba(60,255,158,0.14)] hover:bg-accent/24 transition-all no-underline'
            >
              <span>$ ls ./posts --all</span>
              <span>→</span>
            </Link>
            <button
              type='button'
              onClick={() => setPaletteOpen(true)}
              className='inline-flex items-center gap-2 rounded-md border border-cyan/35 bg-cyan/8 px-3.5 py-2 text-cyan hover:border-cyan/65 hover:bg-cyan/14 transition-colors cursor-pointer'
            >
              <span>⌘K command</span>
            </button>
            <a
              href={socialLinks.github}
              target='_blank'
              rel='noopener noreferrer'
              className='inline-flex items-center gap-1.5 rounded-md border border-white/12 bg-surface-2/80 px-3 py-2 text-text/90 hover:border-white/30 hover:text-white transition-colors no-underline'
            >
              <span>github/{site.github}</span>
              <span>↗</span>
            </a>
            <a
              href={socialLinks.twitter}
              target='_blank'
              rel='noopener noreferrer'
              className='inline-flex items-center gap-1.5 rounded-md border border-white/12 bg-surface-2/80 px-3 py-2 text-muted hover:border-white/30 hover:text-text transition-colors no-underline'
            >
              <span>@{site.twitter}</span>
              <span>↗</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}
