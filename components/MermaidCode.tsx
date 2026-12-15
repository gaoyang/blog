'use client'

import cs from 'classnames'
import type { CodeBlock } from 'notion-types'
import { getBlockTitle } from 'notion-utils'
import * as React from 'react'
import { Text, useNotionContext } from 'react-notion-x'

import { useDarkMode } from '@/lib/use-dark-mode'

import styles from './MermaidCode.module.css'

export interface CodeComponentProps {
  block: CodeBlock
  defaultLanguage?: string
  className?: string
}

let renderQueue: Promise<void> = Promise.resolve()

function enqueueMermaidRender<T>(task: () => Promise<T>): Promise<T> {
  const result = renderQueue.then(task, task)
  renderQueue = result.then(
    () => undefined,
    () => undefined
  )
  return result
}

function MermaidDiagram({
  code,
  fallback,
  caption,
  block,
  className
}: {
  code: string
  fallback: React.ReactNode
  caption?: CodeBlock['properties']['caption']
  block: CodeBlock
  className?: string
}) {
  const { isDarkMode } = useDarkMode()
  const reactId = React.useId().replaceAll(/[^a-zA-Z0-9_-]/g, '')
  const renderCountRef = React.useRef(0)
  const [svg, setSvg] = React.useState<string | null>(null)
  const [hasError, setHasError] = React.useState(false)
  const [showSource, setShowSource] = React.useState(false)

  React.useEffect(() => {
    let cancelled = false
    const renderId = `mermaid-${reactId}-${++renderCountRef.current}`

    void enqueueMermaidRender(async () => {
      try {
        const { default: mermaid } = await import('mermaid')
        if (cancelled) return

        mermaid.initialize({
          startOnLoad: false,
          securityLevel: 'strict',
          theme: isDarkMode ? 'dark' : 'default'
        })

        const { svg: renderedSvg } = await mermaid.render(renderId, code)
        if (!cancelled) {
          setSvg(renderedSvg)
          setHasError(false)
        }
      } catch (err) {
        console.warn('mermaid render error', err)
        if (!cancelled) {
          setSvg(null)
          setHasError(true)
        }
      }
    })

    return () => {
      cancelled = true
    }
  }, [code, isDarkMode, reactId])

  if (hasError) {
    return <>{fallback}</>
  }

  if (showSource) {
    return (
      <div className={styles.codeWrapper}>
        <div className={styles.toolbar}>
          <button
            type='button'
            className={styles.toggleButton}
            onClick={() => setShowSource(false)}
          >
            Preview
          </button>
        </div>
        {fallback}
      </div>
    )
  }

  return (
    <>
      <div className={cs('notion-code-mermaid', styles.container, className)}>
        <div className={styles.toolbar}>
          <button
            type='button'
            className={styles.toggleButton}
            onClick={() => setShowSource(true)}
          >
            Code
          </button>
        </div>

        {svg ? (
          <div
            className={styles.diagram}
            // Rendered locally by mermaid with securityLevel: 'strict'
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        ) : (
          <div className={styles.placeholder}>Rendering diagram…</div>
        )}
      </div>

      {caption && (
        <figcaption className='notion-asset-caption'>
          <Text value={caption} block={block} />
        </figcaption>
      )}
    </>
  )
}

export function createCodeWithMermaid(
  CodeComponent: React.ComponentType<CodeComponentProps>
) {
  function CodeWithMermaid(props: CodeComponentProps) {
    const { block, defaultLanguage = 'typescript', className } = props
    const { recordMap } = useNotionContext()
    const language = (
      block.properties?.language?.[0]?.[0] || defaultLanguage
    ).toLowerCase()

    if (language !== 'mermaid') {
      return <CodeComponent {...props} />
    }

    const code = getBlockTitle(block, recordMap).trim()
    if (!code) {
      return <CodeComponent {...props} />
    }

    return (
      <MermaidDiagram
        code={code}
        fallback={<CodeComponent {...props} />}
        caption={block.properties?.caption}
        block={block}
        className={className}
      />
    )
  }

  CodeWithMermaid.displayName = 'CodeWithMermaid'
  return CodeWithMermaid
}
