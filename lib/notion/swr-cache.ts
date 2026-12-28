interface CacheEntry<T> {
  value: T
  updatedAt: number
  refreshing?: Promise<T>
}

export function createSwrCache<K extends string, V>(
  fetcher: (key: K) => Promise<V>,
  {
    freshMs = 60_000,
    maxAgeMs = 3_600_000
  }: {
    freshMs?: number
    maxAgeMs?: number
  } = {}
) {
  const store = new Map<K, CacheEntry<V>>()
  const inflight = new Map<K, Promise<V>>()

  async function loadAndStore(key: K): Promise<V> {
    const existingInflight = inflight.get(key)
    if (existingInflight) return existingInflight

    const promise = fetcher(key)
      .then((value) => {
        store.set(key, { value, updatedAt: Date.now() })
        inflight.delete(key)
        return value
      })
      .catch((err) => {
        inflight.delete(key)
        throw err
      })

    inflight.set(key, promise)
    return promise
  }

  return async function get(key: K): Promise<V> {
    const now = Date.now()
    const entry = store.get(key)

    if (entry) {
      const age = now - entry.updatedAt
      if (age <= freshMs) {
        return entry.value
      }

      if (age <= maxAgeMs) {
        if (!entry.refreshing) {
          const refreshPromise = loadAndStore(key)
            .catch((err) => {
              console.warn(
                `[swr-cache] background refresh failed for ${key}:`,
                err
              )
              return entry.value
            })
            .finally(() => {
              const current = store.get(key)
              if (current) current.refreshing = undefined
            })
          entry.refreshing = refreshPromise
        }
        return entry.value
      }
    }

    return loadAndStore(key)
  }
}
