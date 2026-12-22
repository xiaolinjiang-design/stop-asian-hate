export function readRouteHash(hash) {
  try { return decodeURIComponent(hash.slice(1).split('?')[0]) || 'story' }
  catch { return 'story' }
}
