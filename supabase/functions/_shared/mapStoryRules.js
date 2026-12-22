import { researchQuotes } from './researchQuotes.js'

export const mapCategories = [...new Set(researchQuotes.map(item => item.category))]
export const mapConsent = 'public-map-v1'
export function approximatePoint(point) {
  if (!point || typeof point.lng !== 'number' || typeof point.lat !== 'number' || !Number.isFinite(point.lng) || !Number.isFinite(point.lat) || Math.abs(point.lng) > 180 || Math.abs(point.lat) > 85) throw new Error('Choose a location on the map.')
  return { lng: Number(point.lng.toFixed(2)), lat: Number(point.lat.toFixed(2)) }
}
export function validateMapStory(value) {
  if (!value || typeof value !== 'object') throw new Error('Please complete your story.')
  const { id, removalToken, consent } = value
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id || '') || !/^[0-9a-f]{64}$/.test(removalToken || '')) throw new Error('Please reopen the story form and try again.')
  if (consent !== mapConsent) throw new Error('Review the public sharing notice before publishing.')
  const text = typeof value.story === 'string' ? value.story.trim() : ''
  const signature = typeof value.signature === 'string' ? value.signature.trim() : ''
  const place = typeof value.place === 'string' ? value.place.trim() : ''
  if (!text || text.length > 8000) throw new Error('Write a story of up to 8,000 characters.')
  if (signature.length > 40) throw new Error('Use a nickname or handle of up to 40 characters.')
  if (!place || place.length > 120) throw new Error('Add a city or approximate area of up to 120 characters.')
  if (!Array.isArray(value.categories) || value.categories.length > mapCategories.length || value.categories.some(item => !mapCategories.includes(item))) throw new Error('Choose categories from the provided list.')
  if (value.website) throw new Error('This submission could not be accepted.')
  return { id, removalToken, story: text, signature, place, categories: [...new Set(value.categories)], ...approximatePoint(value) }
}
