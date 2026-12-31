import 'katex/dist/katex.min.css'
import '@/styles/globals.css'

import { GeistMono } from 'geist/font/mono'
import { GeistSans } from 'geist/font/sans'
import type { Metadata, Viewport } from 'next'
import Script from 'next/script'
import type { ReactNode } from 'react'

import { BootSequence } from '@/components/chrome/BootSequence'
import {
  CommandPalette,
  type PalettePostItem
} from '@/components/chrome/CommandPalette'
import { CrtOverlay } from '@/components/chrome/CrtOverlay'
import { Header, type NavPageLink } from '@/components/chrome/Header'
import { StatusLine } from '@/components/chrome/StatusLine'
import { TerminalProvider } from '@/components/chrome/TerminalProvider'
import { CyberCursor } from '@/components/fx/CyberCursor'
import { getSiteData } from '@/lib/notion'
import { host, site } from '@/lib/site'

const umamiScriptUrl = process.env.UMAMI_SCRIPT_URL
const umamiWebsiteId = process.env.UMAMI_WEBSITE_ID

export const metadata: Metadata = {
  metadataBase: new URL(host),
  title: {
    default: site.name,
    template: `%s | ${site.name}`
  },
  description: site.description,
  manifest: '/manifest.json',
  icons: {
    shortcut: '/favicon.ico',
    icon: [
      {
        url: '/favicon.svg',
        type: 'image/svg+xml'
      },
      {
        url: '/favicon.png',
        type: 'image/png',
        sizes: '32x32'
      },
      {
        url: '/favicon-192x192.png',
        type: 'image/png',
        sizes: '192x192'
      }
    ],
    apple: [
      {
        url: '/favicon-192x192.png',
        type: 'image/png',
        sizes: '192x192'
      }
    ],
    other: [
      {
        rel: 'mask-icon',
        url: '/safari-pinned-tab.svg',
        color: '#3cff9e'
      }
    ]
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black'
  },
  alternates: {
    types: {
      'application/rss+xml': [
        {
          url: '/feed',
          title: site.name
        }
      ]
    }
  },
  openGraph: {
    type: 'website',
    siteName: site.name,
    title: site.name,
    description: site.description
  },
  twitter: {
    card: 'summary_large_image',
    creator: site.twitter ? `@${site.twitter}` : undefined,
    title: site.name,
    description: site.description
  },
  other: {
    'mobile-web-app-capable': 'yes'
  }
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#07080a'
}

export default async function RootLayout({
  children
}: {
  children: ReactNode
}) {
  let palettePosts: PalettePostItem[] = []
  let navPages: NavPageLink[] = []

  try {
    const siteData = await getSiteData()
    palettePosts = siteData.posts.map((post) => ({
      slug: post.slug,
      title: post.title,
      description: post.description,
      tags: post.tags.map((t) => t.name),
      published: post.published,
      icon: post.icon
    }))
    navPages = siteData.pages.map((p) => ({
      slug: p.slug,
      title: p.title
    }))
  } catch (err) {
    console.warn('Failed to preload site data in layout:', err)
  }

  return (
    <html
      lang={site.language}
      data-scroll-behavior='smooth'
      className={`${GeistSans.variable} ${GeistMono.variable} dark`}
      suppressHydrationWarning
    >
      <body
        id='top'
        className='bg-bg text-text antialiased selection:bg-accent selection:text-bg'
      >
        <div className='noise-overlay' aria-hidden='true' />
        <TerminalProvider>
          <Header pages={navPages} />
          <main className='relative min-h-[calc(100dvh-5.5rem)]'>
            {children}
          </main>
          <StatusLine postCount={palettePosts.length} />
          <CommandPalette posts={palettePosts} pages={navPages} />
          <BootSequence />
          <CrtOverlay />
          <CyberCursor />
        </TerminalProvider>
        {umamiScriptUrl && umamiWebsiteId && (
          <Script
            src={umamiScriptUrl}
            data-website-id={umamiWebsiteId}
            strategy='afterInteractive'
          />
        )}
      </body>
    </html>
  )
}
