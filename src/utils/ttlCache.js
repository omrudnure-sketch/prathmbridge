const DEFAULT_TTL_MS = 60 * 1000

/**
 * Create an in-memory client-side TTL and in-flight request deduplication cache.
 * No-ops during SSR (window undefined) so static renders stay isolated.
 */
export function createTtlCache({ ttlMs = DEFAULT_TTL_MS } = {}) {
  const entries = new Map()
  const inflight = new Map()

  function isBrowser() {
    return typeof window !== 'undefined'
  }

  function getFresh(key) {
    if (!isBrowser()) return undefined
    const entry = entries.get(key)
    if (!entry) return undefined
    if (Date.now() >= entry.expiresAt) {
      entries.delete(key)
      return undefined
    }
    return entry.value
  }

  function seed(key, value) {
    if (!isBrowser() || value === undefined) return
    entries.set(key, {
      value,
      expiresAt: Date.now() + ttlMs,
    })
  }

  function invalidate(key) {
    if (key === undefined) {
      entries.clear()
      inflight.clear()
      return
    }
    entries.delete(key)
    inflight.delete(key)
  }

  async function getOrFetch(key, fetcher, { force = false } = {}) {
    if (!isBrowser()) {
      return fetcher()
    }

    if (!force) {
      const cached = getFresh(key)
      if (cached !== undefined) {
        return cached
      }

      const pending = inflight.get(key)
      if (pending) {
        return pending
      }
    }

    const promise = Promise.resolve()
      .then(() => fetcher())
      .then((data) => {
        seed(key, data)
        return data
      })
      .finally(() => {
        if (inflight.get(key) === promise) {
          inflight.delete(key)
        }
      })

    inflight.set(key, promise)
    return promise
  }

  return {
    getFresh,
    seed,
    invalidate,
    getOrFetch,
  }
}
