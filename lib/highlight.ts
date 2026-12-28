import {
  type BundledLanguage,
  createHighlighter,
  type Highlighter
} from 'shiki'

const PRELOADED_LANGS: BundledLanguage[] = [
  'typescript',
  'tsx',
  'javascript',
  'jsx',
  'json',
  'bash',
  'python',
  'csharp',
  'go',
  'rust',
  'cpp',
  'c',
  'yaml',
  'toml',
  'html',
  'css',
  'sql',
  'markdown',
  'diff',
  'dockerfile',
  'xml',
  'proto',
  'vue',
  'powershell',
  'java',
  'ini'
]

const LANGUAGE_MAP = {
  'plain text': 'text',
  plaintext: 'text',
  text: 'text',
  txt: 'text',
  shell: 'bash',
  sh: 'bash',
  zsh: 'bash',
  bash: 'bash',
  console: 'bash',
  typescript: 'typescript',
  ts: 'typescript',
  tsx: 'tsx',
  javascript: 'javascript',
  js: 'javascript',
  jsx: 'jsx',
  json: 'json',
  jsonc: 'json',
  yaml: 'yaml',
  yml: 'yaml',
  toml: 'toml',
  python: 'python',
  py: 'python',
  'c#': 'csharp',
  csharp: 'csharp',
  cs: 'csharp',
  'c++': 'cpp',
  cpp: 'cpp',
  c: 'c',
  go: 'go',
  golang: 'go',
  rust: 'rust',
  rs: 'rust',
  html: 'html',
  css: 'css',
  scss: 'css',
  sql: 'sql',
  markdown: 'markdown',
  md: 'markdown',
  diff: 'diff',
  docker: 'dockerfile',
  dockerfile: 'dockerfile',
  xml: 'xml',
  xaml: 'xml',
  protobuf: 'proto',
  proto: 'proto',
  vue: 'vue',
  powershell: 'powershell',
  ps1: 'powershell',
  java: 'java',
  ini: 'ini',
  mermaid: 'mermaid'
} as const satisfies Record<string, string>

export interface NormalizedLanguage {
  id: string
  label: string
}

export function normalizeLanguage(raw?: string): NormalizedLanguage {
  const trimmed = (raw ?? '').trim()
  if (!trimmed) {
    return { id: 'text', label: 'text' }
  }
  const key = trimmed.toLowerCase()
  const mapped =
    key in LANGUAGE_MAP ? LANGUAGE_MAP[key as keyof typeof LANGUAGE_MAP] : key
  return {
    id: mapped,
    label: trimmed.toLowerCase() === 'plain text' ? 'text' : trimmed
  }
}

let highlighterPromise: Promise<Highlighter> | null = null

function getHighlighter(): Promise<Highlighter> {
  if (!highlighterPromise) {
    highlighterPromise = createHighlighter({
      themes: ['github-dark-default'],
      langs: PRELOADED_LANGS
    })
  }
  return highlighterPromise
}

export async function highlightCode(
  code: string,
  rawLanguage?: string
): Promise<string> {
  const { id } = normalizeLanguage(rawLanguage)
  const highlighter = await getHighlighter()

  let lang = id
  if (lang !== 'text' && !highlighter.getLoadedLanguages().includes(lang)) {
    try {
      await highlighter.loadLanguage(lang as BundledLanguage)
    } catch {
      lang = 'text'
    }
  }

  return highlighter.codeToHtml(code, {
    lang,
    theme: 'github-dark-default',
    transformers: [
      {
        pre(node) {
          node.properties.style = 'background-color:transparent'
        }
      }
    ]
  })
}
