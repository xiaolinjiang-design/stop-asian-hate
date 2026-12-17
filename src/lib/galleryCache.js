export function createGalleryCache(fetchPage, { ttl = 30000, now = Date.now } = {}) {
  const pages = new Map(), pending = new Map()
  let generation = 0
  const keyFor = (offset, kind) => `${kind}:${offset}`

  function peek(offset = 0, kind = 'all') {
    const page = pages.get(keyFor(offset, kind))
    return page && page.expires > now() ? page.value : null
  }

  function clear() {
    generation++
    pages.clear()
    pending.clear()
  }

  function load(offset = 0, kind = 'all') {
    const key = keyFor(offset, kind), cached = peek(offset, kind)
    if (cached) return Promise.resolve(cached)
    if (pending.has(key)) return pending.get(key)
    const started = generation
    const promise = Promise.resolve().then(() => fetchPage(offset, kind)).then(value => {
      if (generation === started) pages.set(key, { value, expires: now() + ttl })
      return value
    }).finally(() => {
      if (pending.get(key) === promise) pending.delete(key)
    })
    pending.set(key, promise)
    return promise
  }

  return { load, peek, clear }
}
