import { createGalleryCache } from './galleryCache'
import { createClient } from '@supabase/supabase-js'

// These are public connection details. Privileged keys belong only on the server.
const url = import.meta.env.VITE_SUPABASE_URL || 'https://gkubcvvsiumzykjiwxho.supabase.co'
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_Ae_HG-_j7weFxs8A02ySYA_G8296CH0'
export const communityClient = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } })

const client = communityClient

export const communityPageSize = 12
export { canOfferCommunityShare } from './communityRules'

export async function submitCommunityPoster({ id, files, story, signature, kind, quoteReference, design, light, location, hashtags }) {
  const body = new FormData()
  body.set('id', id)
  body.set('story', story)
  body.set('signature', signature)
  body.set('consent', 'public-gallery-v2')
  body.set('kind', kind)
  body.set('quoteReference', quoteReference || '')
  body.set('design', design)
  body.set('light', String(light))
  body.set('location', location || '')
  body.set('hashtags', hashtags || '')
  files.forEach(file => body.append('posters', file))
  const { data, error } = await client.functions.invoke('share-story', { body, timeout: 45000, region: 'eu-west-1' })
  if (error) {
    let message = 'Your poster could not be shared. Please try again. Your download is still yours.'
    if (error.context instanceof Response) {
      const result = await error.context.json().catch(() => null)
      if (typeof result?.error === 'string') message = result.error
    }
    throw new Error(message)
  }
  if (!data?.id) throw new Error('The upload was not confirmed. Please try again.')
  galleryCache.clear()
  window.dispatchEvent(new CustomEvent('community-posters-updated'))
  return data
}

async function fetchCommunityPosters(offset = 0, kind = 'all') {
  let query = client.from('community_posters')
    .select('id,kind,story,signature,quote_reference,image_paths,contribution_count,created_at')
  if (kind !== 'all') query = query.eq('kind', kind)
  const { data, error } = await query
    .order('created_at', { ascending: false }).order('id', { ascending: false })
    .range(offset, offset + communityPageSize)
    .abortSignal(AbortSignal.timeout(15000))
  if (error) throw new Error('We couldn’t load the community posters. Please try again.')
  return {
    hasMore: data.length > communityPageSize,
    posters: data.slice(0, communityPageSize).map(poster => ({
      ...poster,
      images: poster.image_paths.map(path => client.storage.from('community-posters').getPublicUrl(path).data.publicUrl),
    })),
  }
}

const galleryCache = createGalleryCache(fetchCommunityPosters)
export const loadCommunityPosters = galleryCache.load
export const getCachedCommunityPosters = galleryCache.peek

export function openCommunityGallery() {
  window.dispatchEvent(new CustomEvent('open-community-gallery'))
}
