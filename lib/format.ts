import type { TagTone } from './notion/types'

export function formatDate(
  timestamp: number | null,
  style: 'iso' | 'short' = 'iso'
): string {
  if (!timestamp) return '----/--/--'
  const date = new Date(timestamp)
  const y = date.getUTCFullYear()
  const m = String(date.getUTCMonth() + 1).padStart(2, '0')
  const d = String(date.getUTCDate()).padStart(2, '0')
  if (style === 'short') {
    return `${m}-${d}`
  }
  return `${y}-${m}-${d}`
}

export function getYear(timestamp: number | null): string {
  if (!timestamp) return 'Undated'
  return String(new Date(timestamp).getUTCFullYear())
}

export function formatUptime(oldestTimestamp: number | null): string {
  if (!oldestTimestamp) return '0d'
  const now = Date.now()
  const diffDays = Math.max(1, Math.floor((now - oldestTimestamp) / 86_400_000))
  const years = Math.floor(diffDays / 365)
  const months = Math.floor((diffDays % 365) / 30)
  const days = diffDays % 30
  if (years > 0) {
    return `${years}y ${months}m ${days}d`
  }
  if (months > 0) {
    return `${months}m ${days}d`
  }
  return `${days}d`
}

export function optimizeNotionImage(
  rawUrl: string | null | undefined,
  width = 1200
): string | null {
  if (!rawUrl) return null
  try {
    const parsed = new URL(rawUrl)
    if (
      (parsed.hostname.endsWith('notion.so') &&
        parsed.pathname.startsWith('/image/')) ||
      parsed.hostname.endsWith('notionusercontent.com')
    ) {
      if (!parsed.searchParams.has('width')) {
        parsed.searchParams.set('width', String(width))
      }
      return parsed.toString()
    }
  } catch {
    // Relative or non-standard URL
  }
  return rawUrl
}

export function tagToneClasses(tone: TagTone): string {
  switch (tone) {
    case 'green':
      return 'border-accent/30 text-accent bg-accent/8'
    case 'cyan':
      return 'border-cyan/30 text-cyan bg-cyan/8'
    case 'amber':
      return 'border-amber/30 text-amber bg-amber/8'
    case 'magenta':
      return 'border-magenta/30 text-magenta bg-magenta/8'
    case 'violet':
      return 'border-violet-400/30 text-violet-300 bg-violet-400/8'
    case 'blue':
      return 'border-sky-400/30 text-sky-300 bg-sky-400/8'
    default:
      return 'border-white/15 text-muted bg-white/4'
  }
}
