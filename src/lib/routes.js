export function readRouteHash(hash) {
  try { return decodeURIComponent(hash.slice(1)) || 'story' }
  catch { return 'story' }
}
