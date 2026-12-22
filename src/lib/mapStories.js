import { communityClient } from './community'
export { mapCategories, approximatePoint, mapConsent } from '../../supabase/functions/_shared/mapStoryRules.js'

const columns = 'id,story,signature,place,lng,lat,categories,created_at'
export function newMapSubmission() {
  return { id:crypto.randomUUID(), removalToken:Array.from(crypto.getRandomValues(new Uint8Array(32)), byte=>byte.toString(16).padStart(2,'0')).join('') }
}
export async function loadMapStories(bounds, signal) {
  let query = communityClient.from('map_stories').select(columns).order('created_at',{ascending:false}).order('id',{ascending:false}).limit(501)
  if (bounds) {
    query = query.gte('lat',bounds.south).lte('lat',bounds.north)
    if (bounds.west <= bounds.east) query = query.gte('lng',bounds.west).lte('lng',bounds.east)
    else query = query.or(`lng.gte.${bounds.west},lng.lte.${bounds.east}`)
  }
  if (signal) query=query.abortSignal(signal)
  const {data,error}=await query
  if(error) throw new Error('Stories could not load. Please try again.')
  return { stories:data.slice(0,500), hasMore:data.length>500 }
}
export async function loadMapStory(id) {
  const {data,error}=await communityClient.from('map_stories').select(columns).eq('id',id).maybeSingle()
  if(error) throw new Error('This story could not load. Please try again.')
  return data
}
async function request(body) {
  const {data,error}=await communityClient.functions.invoke('map-stories',{body,region:'eu-west-1',timeout:20000})
  if(error) {
    let message='Your request could not be completed. Please try again.'
    if(error.context instanceof Response) {
      const result=await error.context.json().catch(()=>null)
      if(typeof result?.error==='string') message=result.error
    }
    throw new Error(message)
  }
  return data
}
export async function publishMapStory(body) {
  const data=await request({...body,action:'publish'})
  if(data?.id!==body.id) throw new Error('Publication was not confirmed. Please try again with the same form.')
  return data
}
export async function reportMapStory(id,reason) {
  const data=await request({action:'report',id,reason})
  if(!data?.reported) throw new Error('Your report was not confirmed. Please try again.')
}
export async function removeMapStory(id,removalToken) {
  const data=await request({action:'remove',id,removalToken})
  if(!data?.removed) throw new Error('Removal was not confirmed. Please try again.')
}
export function rememberRemoval(id,token) { try {localStorage.setItem(`map-story-removal:${id}`,token)} catch { /* The private removal link remains available if storage is disabled. */ } }
export function getRemovalToken(id) { try{return localStorage.getItem(`map-story-removal:${id}`)||''}catch{return ''} }

export async function searchMapPlace(query,signal) {
  const url=new URL('https://photon.komoot.io/api/')
  url.searchParams.set('q',query);url.searchParams.set('limit','5');url.searchParams.set('lang','en')
  const response=await fetch(url,{signal})
  if(!response.ok) throw new Error('Place search is unavailable. You can still zoom in and choose a location on the map.')
  const data=await response.json()
  return (data.features||[]).map(feature=>({
    lng:feature.geometry.coordinates[0],lat:feature.geometry.coordinates[1],
    label:[feature.properties.name,feature.properties.city,feature.properties.state,feature.properties.country].filter((value,index,array)=>value&&array.indexOf(value)===index).join(', '),
  }))
}

export async function detectMapCity(point,signal) {
  const url=new URL('https://photon.komoot.io/reverse')
  url.searchParams.set('lon',point.lng);url.searchParams.set('lat',point.lat)
  url.searchParams.set('limit','1');url.searchParams.set('lang','en')
  const response=await fetch(url,{signal})
  if(!response.ok) throw new Error('City detection is unavailable.')
  const data=await response.json()
  const place=data.features?.[0]?.properties
  if(!place)return ''
  const city=place.city||place.town||place.village||place.municipality||(['city','town','village','hamlet'].includes(place.osm_value)?place.name:'')
  return typeof city==='string'?city.slice(0,120):''
}
