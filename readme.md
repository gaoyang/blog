# Gaoyang's Blog

Personal engineering blog at [lgysh.cn](https://lgysh.cn) — a dev-tool terminal-themed site built with **Next.js 16 (App Router)**, **React 19**, **Tailwind CSS v4**, **Shiki**, and a custom server-rendered **Notion block renderer** synced directly from a public Notion workspace.

## Highlights

- **Interactive Terminal Experience**:
  - Live hero shell REPL with Tab completion, arrow-key history, and built-in commands (`help`, `stack`, `ls`, `tags`, `cat <slug>`, `cd`, `random`, `whoami`, `ping`, `crt`, `clear`)
  - Neofetch-style telemetry panel displaying post/tag counts, site uptime, cache status, and annual publishing spark-bars
  - Curated engineering domain tracks paired with an `htop`-style interactive tag frequency matrix
  - `⌘K` / `/` Command Palette (`cmdk`) with fuzzy search across posts and tags, quick actions, random post jump, URL copy, and CRT toggle
  - Vim-inspired bottom `StatusLine`, `j`/`k`/`Enter` homepage table navigation, one-time session `BootSequence`, and toggleable CRT scanlines
  - Kinetic visual effects: interactive Canvas2D `AsciiField`, `Scramble` decode, `Typewriter`, `GlitchText`, `SpotlightCard`, desktop `CursorPreview`, and `CyberCursor`
- **Custom Server-Rendered Notion Engine**:
  - Direct Notion block rendering (`components/notion/`) with rich text (inline KaTeX math, internal page mentions/links, color highlights), grouped nested lists, checklists, tables, callouts, toggles, multi-column layouts, synced blocks, bookmarks, embeds (YouTube, Bilibili, Vimeo), files/PDFs, and lightbox images
  - Server-side syntax highlighting via **Shiki** (`github-dark-default`) with one-click copy and client-side dark-themed **Mermaid** diagram rendering
- **Fast Data Layer & Caching**:
  - Fetches the public root page (`site.config.ts`) via `notion-client`, parses the `Blog Posts` inline database and standalone child pages (`About`, `Contact`), maps Notion tag colors to terminal accent tones, and computes TOC and reading time
  - Combines Next.js ISR (`revalidate = 300` for pages, `3600` for feeds and sitemap) with an in-memory SWR cache (`lib/notion/swr-cache.ts`) and non-blocking background post warming
  - Permanently redirects legacy Notion UUID and canonical page URLs to clean `/<slug>` paths
- **SEO, Feeds & Brand Assets**:
  - Built-in `/feed` (RSS 2.0), `/sitemap.xml`, `/robots.txt`, dynamic OpenGraph image (`app/opengraph-image.tsx`), and custom Prompt G vector favicons

## Keyboard Shortcuts

| Shortcut          | Action                                     |
| ----------------- | ------------------------------------------ |
| `⌘K` / `Ctrl+K`   | Toggle the Command Palette                 |
| `/`               | Open the Command Palette (outside inputs)  |
| `j` / `k`         | Move selection down / up in homepage posts |
| `Enter`           | Open the selected post on the homepage     |
| `Tab` / `↑` / `↓` | Autocomplete & command history in REPL     |
| `Esc`             | Close Command Palette or image lightbox    |

## Tech Stack

- **Framework**: Next.js 16 (App Router), React 19, TypeScript (ESM)
- **Styling & Fonts**: Tailwind CSS v4, Geist Sans & Geist Mono
- **Content & Rendering**: `notion-client`, `notion-utils`, Shiki, KaTeX, Mermaid, `cmdk`, `rss`
- **Tooling**: `pnpm`, `oxfmt`, `oxlint` (`oxlint-tsgolint`), `simple-git-hooks` + `lint-staged`
- **Analytics**: Umami (optional)

## Project Structure

```text
.
├── app/
│   ├── [slug]/page.tsx         # Article & standalone Notion page route (+ legacy redirects)
│   ├── feed/route.ts           # RSS 2.0 feed (/feed)
│   ├── posts/page.tsx          # Yearly archive with tag filtering (/posts)
│   ├── layout.tsx              # Root layout, terminal chrome, metadata, Umami script
│   ├── opengraph-image.tsx     # Dynamic OG image with Prompt G badge
│   ├── page.tsx                # Terminal homepage (REPL, telemetry, featured, catalog)
│   ├── robots.ts               # robots.txt generator
│   └── sitemap.ts              # Dynamic sitemap.xml generator
├── components/
│   ├── chrome/                 # Header, StatusLine, CommandPalette, BootSequence, TOC, CRT
│   ├── fx/                     # AsciiField, Scramble, GlitchText, SpotlightCard, cursors
│   ├── home/                   # InteractiveShell, HomeCatalog, LatestPostsTable
│   ├── notion/                 # BlockRenderer, RichText, CodeBlock, Mermaid, ImageBlock
│   └── posts/                  # PostsArchive
├── lib/
│   ├── notion/                 # Notion client, posts/pages parser, SWR cache, TOC, read-time
│   ├── format.ts               # Date, uptime, tag tone, and Notion image URL helpers
│   ├── highlight.ts            # Shiki highlighter & language normalization
│   ├── site.ts                 # Derived host, prompt identity, and social links
│   └── umami.ts                # Safe client-side Umami event helper
├── public/                     # Prompt G SVG/PNG/ICO favicons and PWA manifest
├── styles/globals.css          # Tailwind v4 theme tokens and terminal visual effects
└── site.config.ts              # Site metadata and public Notion root page ID
```

## Configuration

### 1. Site Config (`site.config.ts`)

Update `site.config.ts` to point to your own public Notion root page and site metadata:

```ts
export const siteConfig = {
  rootNotionPageId: 'your-public-notion-root-page-id',
  name: `Gaoyang's Blog`,
  domain: 'lgysh.cn',
  terminalHost: 'lgysh',
  author: 'gaoyang',
  description: `gaoyang's engineering notes on systems, AI harnesses, and developer tools.`,
  twitter: 'gaoyang_cn',
  github: 'gaoyang',
  language: 'zh-CN'
} as const
```

### 2. Notion Database Schema

Under the public root page, place an inline database named `Blog Posts` with the following properties (any direct child pages under the root page, such as `About` or `Contact`, are automatically mounted into the navigation):

| Property       | Type         | Purpose                               |
| -------------- | ------------ | ------------------------------------- |
| `Name`         | Title        | Article title                         |
| `Slug`         | Text         | Canonical URL path (`/<slug>`)        |
| `Description`  | Text         | Summary shown on cards & metadata     |
| `Tags`         | Multi-select | Topic filters (`--tag=xxx`)           |
| `Published`    | Date         | Publication date & sort order         |
| `Last Updated` | Date         | Modified timestamp for metadata & SEO |
| `Public`       | Checkbox     | Unchecked posts are hidden            |
| `Featured`     | Checkbox     | Pinned in homepage featured cards     |
| `Author`       | Text         | Author attribution                    |

Page covers and emoji/image icons are read from Notion's native page cover and icon fields. The homepage Chinese/English bio is extracted from the intro text blocks above the database on the root page.

### 3. Environment Variables

Copy `.env.example` to `.env.local` if you need custom Notion API routing or Umami analytics:

| Variable | Required | Description |
| --- | --- | --- |
| `NOTION_API_BASE_URL` | No | Custom Notion API base URL (defaults to `https://www.notion.so/api/v3`) |
| `UMAMI_SCRIPT_URL` | No | Umami tracking script URL (e.g. `https://cloud.umami.is/script.js`) |
| `UMAMI_WEBSITE_ID` | No | Umami website ID (both Umami variables must be set to enable tracking) |

## Umami Analytics

Add the blog as a website in Umami, copy the script URL and website ID into `UMAMI_SCRIPT_URL` and `UMAMI_WEBSITE_ID` on your deployment (or `.env.local` for local testing), and rebuild.

Pageviews, visitors, and referrers — including client-side App Router navigations — are tracked automatically, along with these custom events:

| Event | When it fires | Event data |
| --- | --- | --- |
| `rss_click` | The RSS entry is used | `source` |
| `command_palette_post_select` | An article is selected from the command palette | `slug` |
| `copy_code` | A code block is successfully copied | — |

## Local Development

Requires **Node.js `>= 22`** and **pnpm** (`packageManager: pnpm@11.25.0`).

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

### Scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Start the Next.js development server |
| `pnpm build` | Production build & static pre-render of Notion routes |
| `pnpm start` | Start the production server |
| `pnpm deploy` | Deploy directly via `vercel deploy` |
| `pnpm test` | Run formatting, lint, and type checks in parallel |
| `pnpm test:format` | Check formatting with `oxfmt` |
| `pnpm test:lint` | Lint codebase with `oxlint` |
| `pnpm test:typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `pnpm fix` | Auto-fix formatting and lint issues |

A `pre-commit` hook (`simple-git-hooks` + `lint-staged`) formats and lints staged `.ts`/`.tsx` files, and GitHub Actions (`.github/workflows/build.yml`) runs `pnpm test` on every push.

## Deployment

Designed for one-click or Git-connected deployment on [Vercel](https://vercel.com):

1. Import the repository in Vercel (Next.js is auto-detected).
2. Optionally configure `NOTION_API_BASE_URL`, `UMAMI_SCRIPT_URL`, and `UMAMI_WEBSITE_ID` in Project Environment Variables.
3. Deploy, or run `pnpm deploy` from the CLI.

## License

MIT © [Gaoyang](https://github.com/gaoyang). Originally inspired by [nextjs-notion-starter-kit](https://github.com/transitive-bullshit/nextjs-notion-starter-kit) and powered by `notion-client`.
