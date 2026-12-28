'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState
} from 'react'

interface TerminalContextValue {
  crtEnabled: boolean
  toggleCrt: () => void
  paletteOpen: boolean
  setPaletteOpen: (open: boolean) => void
  togglePalette: () => void
  notify: (message: string) => void
}

const TerminalContext = createContext<TerminalContextValue | null>(null)

const CRT_STORAGE_KEY = 'gy_crt_mode'

export function TerminalProvider({ children }: { children: React.ReactNode }) {
  const [crtEnabled, setCrtEnabled] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(CRT_STORAGE_KEY)
      if (saved === '1') setCrtEnabled(true)
    } catch {
      // Storage unavailable
    }
  }, [])

  const notify = useCallback((message: string) => {
    setToast(message)
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 2200)
    return () => window.clearTimeout(timer)
  }, [toast])

  const toggleCrt = useCallback(() => {
    setCrtEnabled((prev) => {
      const next = !prev
      try {
        window.localStorage.setItem(CRT_STORAGE_KEY, next ? '1' : '0')
      } catch {
        // Storage unavailable
      }
      setToast(next ? 'CRT overlay: ON' : 'CRT overlay: OFF')
      return next
    })
  }, [])

  const togglePalette = useCallback(() => {
    setPaletteOpen((prev) => !prev)
  }, [])

  return (
    <TerminalContext.Provider
      value={{
        crtEnabled,
        toggleCrt,
        paletteOpen,
        setPaletteOpen,
        togglePalette,
        notify
      }}
    >
      {children}
      {toast && (
        <div
          role='status'
          aria-live='polite'
          className='fixed right-4 bottom-11 z-50 rounded border border-accent/45 bg-surface/95 px-3 py-1.5 font-mono text-xs text-accent shadow-lg backdrop-blur-md animate-palette-in'
        >
          <span className='mr-1.5 text-muted'>[sys]</span>
          {toast}
        </div>
      )}
    </TerminalContext.Provider>
  )
}

export function useTerminal() {
  const ctx = useContext(TerminalContext)
  if (!ctx) {
    throw new Error('useTerminal must be used inside TerminalProvider')
  }
  return ctx
}
