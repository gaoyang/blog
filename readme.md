# Gaoyang's Blog

Dev-tool terminal themed personal blog built with **Next.js 16 (App Router)**, **Tailwind CSS v4**, **Shiki**, and a custom **Notion block renderer** synced directly from a public Notion workspace with ISR (`revalidate = 60`).

## Architecture

- **Data Layer (`lib/notion/`)**: Fetches the public root page (`site.config.ts`) via `notion-client`, parses the `Blog Posts` inline database and child pages (`About`, `Contact`), maps Notion tags to terminal accent tones, computes TOC & reading time, and permanently redirects legacy UUID/canonical URLs to clean slugs.
- **Custom Notion Renderer (`components/notion/`)**: Server-rendered block components supporting rich text (inline KaTeX, page mentions, internal links, highlights), grouped nested lists, tables, callouts, toggles, columns, synced blocks, lightbox images, Shiki syntax highlighting (`github-dark-default`), and dark-themed Mermaid diagrams.
- **Terminal Chrome & FX (`components/chrome/`, `components/fx/`)**:
  - Interactive Canvas2D `AsciiField` hero background
  - `Scramble` text decode, `Typewriter`, `SpotlightCard` with 3D tilt, and desktop `CursorPreview`
  - `⌘K` / `/` Command Palette (`cmdk`) with fuzzy search, random post, URL copy, and CRT toggle
  - Vim-inspired bottom `StatusLine`, `j`/`k`/`Enter` homepage table navigation, one-time session `BootSequence`, and optional CRT scanline mode
- **Metadata & Feeds**: `/feed` (RSS), `/sitemap.xml`, `/robots.txt`, and dynamic OpenGraph image (`app/opengraph-image.tsx`).

## Notion Database Properties

The `Blog Posts` database under the root page uses these properties:

| Property      | Type         | Purpose                           |
| ------------- | ------------ | --------------------------------- |
| `Name`        | Title        | Article title                     |
| `Slug`        | Text         | Canonical URL path (`/<slug>`)    |
| `Description` | Text         | Summary shown on cards & metadata |
| `Tags`        | Multi-select | Topic filters (`--tag=xxx`)       |
| `Published`   | Date         | Publication date & sort order     |
| `Public`      | Checkbox     | Unchecked posts are hidden        |
| `Featured`    | Checkbox     | Pinned in homepage featured cards |
| `Author`      | Text         | Author attribution                |

Page covers and emoji/image icons are read from Notion's native page cover and icon fields.

## Local Development

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

## Umami Analytics

Add the blog as a website in Umami. Copy the script URL and website ID from its tracking code into `UMAMI_SCRIPT_URL` and `UMAMI_WEBSITE_ID` on the deployment, then rebuild. For local testing, set both in `.env.local`.

The script tracks visitors, referrers, and pageviews, including client-side article navigation. The Umami dashboard shows article views by page path.

| Event | When it fires | Event data |
| --- | --- | --- |
| `rss_click` | The RSS entry is used | `source` |
| `command_palette_post_select` | An article is selected from the command palette | `slug` |
| `copy_code` | A code block is successfully copied |  |

## Quality Checks

```bash
pnpm fix:format   # oxfmt
pnpm fix:lint     # oxlint
pnpm test         # format + lint + tsc --noEmit
pnpm build        # production build & static pre-render
```

## License

MIT © [Gaoyang](https://github.com/gaoyang). Originally inspired by [nextjs-notion-starter-kit](https://github.com/transitive-bullshit/nextjs-notion-starter-kit) and powered by `notion-client`.
