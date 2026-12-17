import { maxRequestBytes, SubmissionError, validatePng, validateStoryFields } from './communityValidation.js'

const origins = new Set(['https://xiaolinjiang-design.github.io', 'http://localhost:4173', 'http://127.0.0.1:4173', 'null'])

async function readForm(req) {
  if (!req.headers.get('content-type')?.startsWith('multipart/form-data;')) throw new SubmissionError('Please submit your poster using the sharing button.')
  if (Number(req.headers.get('content-length') || 0) > maxRequestBytes) throw new SubmissionError('These poster pages are too large to share together.', 413)
  const reader = req.body?.getReader()
  if (!reader) throw new SubmissionError('No poster was received.')
  const chunks = []
  let size = 0
  try {
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > maxRequestBytes) { await reader.cancel(); throw new SubmissionError('These poster pages are too large to share together.', 413) }
      chunks.push(value)
    }
  } finally { reader.releaseLock() }
  try { return await new Response(new Blob(chunks), { headers: { 'content-type': req.headers.get('content-type') } }).formData() }
  catch { throw new SubmissionError('The upload was incomplete. Please try again.') }
}

export function createShareStoryHandler({ admin, ipSalt }) {
  return async req => {
    const origin = req.headers.get('origin')
    const headers = { 'Access-Control-Allow-Origin': origins.has(origin) ? origin : 'https://xiaolinjiang-design.github.io', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Vary': 'Origin', 'Cache-Control': 'no-store' }
    const respond = (body, status = 200) => Response.json(body, { status, headers })
    if (origin && !origins.has(origin)) return respond({ error: 'This sharing request came from an unsupported website.' }, 403)
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers })
    if (req.method !== 'POST') return respond({ error: 'Use the sharing button to submit a poster.' }, 405)
    const uploaded = []
    let preserveUploads = false
    try {
      const form = await readForm(req)
      const fields = validateStoryFields(form)
      const { id, story, signature, files, kind, design, light, quoteReference, location, hashtags } = fields
      const images = await Promise.all(files.map(async file => {
        const bytes = new Uint8Array(await file.arrayBuffer())
        validatePng(bytes)
        return bytes
      }))
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode([kind, design, light, quoteReference, location, hashtags, story, signature, ...await Promise.all(images.map(async image => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', image)), b => b.toString(16).padStart(2, '0')).join('')))].join('\n')))
      const fingerprint = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('')
      const { data: existing, error: lookupError } = await admin.from('community_submissions').select('id,poster_id,submission_hash').eq('id', id).maybeSingle()
      if (lookupError) throw lookupError
      if (existing) {
        if (existing.submission_hash !== fingerprint) throw new SubmissionError('This download has already been shared. Download your edited poster to share it.', 409)
        return respond({ id: existing.poster_id })
      }
      const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown'
      const ipDigest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${ipSalt}:${ip}`))
      const ipHash = Array.from(new Uint8Array(ipDigest), b => b.toString(16).padStart(2, '0')).join('')
      const { data: allowed, error: rateError } = await admin.rpc('reserve_community_submission', { visitor_hash: ipHash })
      if (rateError) throw rateError
      if (!allowed) throw new SubmissionError('We’ve received several posters recently. Please try sharing again later; your download is ready to keep.', 429)
      // Unique attempt paths let a failed or concurrent request clean up only its own files.
      const attempt = crypto.randomUUID()
      for (const [index, image] of images.entries()) {
        const path = `${id}/${attempt}/${String(index + 1).padStart(2, '0')}.png`
        const { error } = await admin.storage.from('community-posters').upload(path, image, { contentType: 'image/png', upsert: false, cacheControl: '31536000' })
        if (error) throw error
        uploaded.push(path)
      }
      const normalize = value => value.normalize('NFKC').trim().replace(/\s+/g,' ').toLocaleLowerCase('en-US')
      const hash = async value => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),b=>b.toString(16).padStart(2,'0')).join('')
      const groupHash = await hash(JSON.stringify([kind, kind === 'quote' ? quoteReference : normalize(story), design, light, normalize(location), hashtags]))
      const contributorHash = await hash(`${ipSalt}:${groupHash}:${signature ? normalize(signature) : ipHash}`)
      preserveUploads = true
      const { data: publication, error: publishError } = await admin.rpc('publish_community_poster', {
        submission_id: id, fingerprint, group_key: groupHash, contributor_key: contributorHash,
        poster_kind: kind, poster_story: story, poster_signature: signature,
        quote_ref: quoteReference, paths: uploaded,
      })
      if (publishError) {
        // A database error confirms rollback; a connection error may hide a successful commit.
        preserveUploads = !/^[0-9A-Z]{5}$/.test(publishError.code || '')
        if (publishError.message?.includes('submission_conflict')) throw new SubmissionError('This download has already been shared. Download your edited poster to share it.',409)
        throw publishError
      }
      if (!publication?.id) throw new Error('publication_not_confirmed')
      if (!publication.kept_images) {
        const { error } = await admin.storage.from('community-posters').remove(uploaded)
        if (error) console.error('community_cleanup_failed', id)
      }
      return respond({ id: publication.id, grouped: !publication.kept_images }, 201)
    } catch (error) {
      if (uploaded.length && !preserveUploads) {
        const { error: cleanupError } = await admin.storage.from('community-posters').remove(uploaded)
        if (cleanupError) console.error('community_cleanup_failed')
      }
      if (error instanceof SubmissionError) return respond({ error: error.message }, error.status)
      console.error('community_submission_failed', error?.code || 'unknown')
      return respond({ error: 'Your poster could not be shared. Please try again. Your download is still yours.' }, 503)
    }
  }
}
