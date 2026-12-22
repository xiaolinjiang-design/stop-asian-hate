import { validateMapStory } from './mapStoryRules.js'

const origins = new Set(['https://stop-asian-hate.vercel.app', 'https://xiaolinjiang-design.github.io', 'http://localhost:4173', 'http://127.0.0.1:4173', 'null'])
const hash = async value => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))), byte => byte.toString(16).padStart(2, '0')).join('')
export function createMapStoriesHandler({ admin, ipSalt }) {
  return async req => {
    const origin = req.headers.get('origin')
    const headers = { 'Access-Control-Allow-Origin': origins.has(origin) ? origin : 'https://stop-asian-hate.vercel.app', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-region', 'Access-Control-Allow-Methods': 'POST, OPTIONS', Vary: 'Origin', 'Cache-Control': 'no-store' }
    const respond = (body, status = 200) => Response.json(body, { status, headers })
    if (origin && !origins.has(origin)) return respond({ error: 'This request came from an unsupported website.' }, 403)
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers })
    if (req.method !== 'POST') return respond({ error: 'Use the map controls to submit a request.' }, 405)
    try {
      if (!req.headers.get('content-type')?.startsWith('application/json')) return respond({ error: 'Send a story using the map form.' }, 400)
      const reader = req.body?.getReader()
      if (!reader) return respond({ error: 'No story was received.' }, 400)
      const chunks = []; let size = 0
      try {
        while (true) {
          const { value, done } = await reader.read(); if (done) break
          size += value.byteLength
          if (size > 45000) { await reader.cancel(); return respond({ error: 'This request is too large.' }, 413) }
          chunks.push(value)
        }
      } finally { reader.releaseLock() }
      let body
      try { body = JSON.parse(await new Blob(chunks).text()) } catch { return respond({ error: 'The request was incomplete. Please try again.' }, 400) }
      if (!body || typeof body !== 'object' || Array.isArray(body)) return respond({ error: 'Invalid request.' }, 400)
      const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown'
      const visitor = await hash(`${ipSalt}:map:${ip}`)
      if (body.action === 'publish') {
        let fields
        try { fields = validateMapStory(body) } catch (error) { return respond({ error: error.message }, 400) }
        const { id, removalToken, story, signature, place, lng, lat, categories } = fields
        const tokenHash = await hash(removalToken)
        const fingerprint = await hash(JSON.stringify([story,signature,place,lng,lat,categories]))
        const { data: existing, error: lookupError } = await admin.from('map_story_ownership').select('removal_hash,fingerprint').eq('story_id', id).maybeSingle()
        if (lookupError) throw lookupError
        if (existing) return existing.removal_hash === tokenHash && existing.fingerprint === fingerprint ? respond({ id }) : respond({ error: 'This story was already submitted with different content. Start a new story to publish changes.' }, 409)
        const { data: allowed, error: rateError } = await admin.rpc('reserve_community_submission', { visitor_hash: visitor })
        if (rateError) throw rateError
        if (!allowed) return respond({ error: 'Several stories have been submitted recently. Please try again later.' }, 429)
        const { data, error } = await admin.rpc('publish_map_story', { story_id:id, story_text:story, story_signature:signature, place_name:place, longitude:lng, latitude:lat, story_categories:categories, token_hash:tokenHash, content_fingerprint:fingerprint })
        if (error) {
          if (error.message?.includes('submission_conflict')) return respond({ error: 'This story has already been submitted with different content.' }, 409)
          throw error
        }
        if (data !== id) throw new Error('publication_not_confirmed')
        return respond({ id }, 201)
      }
      if (!/^[0-9a-f-]{36}$/i.test(body.id || '')) return respond({ error: 'Choose a published story.' }, 400)
      if (body.action === 'remove') {
        if (!/^[0-9a-f]{64}$/.test(body.removalToken || '')) return respond({ error: 'Use the private removal link for this story.' }, 403)
        const { data, error } = await admin.from('map_story_ownership').select('removal_hash').eq('story_id', body.id).maybeSingle()
        if (error) throw error
        if (!data || data.removal_hash !== await hash(body.removalToken)) return respond({ error: 'The private removal link is not valid.' }, 403)
        const { error: updateError } = await admin.from('map_stories').update({ status:'removed', story:'Removed by contributor', signature:'', categories:[], place:'Removed' }).eq('id',body.id)
        if (updateError) throw updateError
        return respond({ removed:true })
      }
      if (body.action === 'report') {
        if (!['privacy','hate','spam','other'].includes(body.reason)) return respond({ error: 'Choose a reason for reporting this story.' }, 400)
        const { data: allowed, error: rateError } = await admin.rpc('reserve_community_submission', { visitor_hash: await hash(`${ipSalt}:map-report:${ip}`) })
        if (rateError) throw rateError
        if (!allowed) return respond({ error: 'Several reports have been submitted recently. Please try again later.' }, 429)
        const { data: story, error: storyError } = await admin.from('map_stories').select('id').eq('id',body.id).eq('status','published').maybeSingle()
        if (storyError) throw storyError
        if (!story) return respond({ error: 'This story is no longer available.' }, 404)
        const { error } = await admin.from('map_story_reports').upsert({ story_id:body.id, reporter_hash:visitor, reason:body.reason }, { onConflict:'story_id,reporter_hash', ignoreDuplicates:true })
        if (error) throw error
        return respond({ reported:true })
      }
      return respond({ error: 'Unknown map action.' }, 400)
    } catch (error) {
      console.error('map_request_failed', error?.code || 'unknown')
      return respond({ error: 'The map service could not complete your request. Your story is still in the form. Please try again.' }, 503)
    }
  }
}
