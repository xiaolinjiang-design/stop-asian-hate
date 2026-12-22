import React from 'react'
import {afterEach,beforeEach,describe,it,expect,vi} from 'vitest'
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {mapCategories,mapConsent,approximatePoint} from '../supabase/functions/_shared/mapStoryRules.js'

const api=vi.hoisted(()=>({load:vi.fn(),one:vi.fn(),publish:vi.fn(),report:vi.fn(),remove:vi.fn(),search:vi.fn(),events:{},fit:vi.fn(),camera:vi.fn(),tokens:new Map(),persist:true}))
vi.mock('maplibre-gl',()=>({default:{
 Map:class{
  constructor(){api.events={};this.canvas=document.createElement('canvas')}
  addControl(){} fitBounds(...args){api.fit(...args)} on(event,callback){api.events[event]=callback;return this} off(){} once(){}
  getZoom(){return 1} getCanvas(){return this.canvas} getCenter(){return{lng:13.40495,lat:52.520008}}
  project(){return{x:400,y:240}} easeTo(...args){api.camera(...args)} flyTo(...args){api.camera(...args)} jumpTo(){} resize(){} remove(){} zoomIn(){} zoomOut(){}
 },
 Marker:class{constructor({element}){this.element=element}setLngLat(){return this}addTo(){document.body.appendChild(this.element);return this}on(){return this}remove(){this.element.remove()}},
 AttributionControl:class{},
}}))
vi.mock('@/lib/mapStories',()=>({
 mapCategories,mapConsent,approximatePoint,
 loadMapStories:api.load,loadMapStory:api.one,publishMapStory:api.publish,reportMapStory:api.report,removeMapStory:api.remove,searchMapPlace:api.search,
 newMapSubmission:()=>({id:'117a6803-9afd-4fc4-a3a1-766ac9b3a1dd',removalToken:'a'.repeat(64)}),
 rememberRemoval:(id,token)=>{if(api.persist)api.tokens.set(id,token)},getRemovalToken:id=>api.tokens.get(id)||'',
}))
import LivingMap from '../src/components/LivingMap'
import {Header} from '../src/components/Layout'

beforeEach(()=>{
 Object.values(api).forEach(value=>{if(typeof value?.mockReset==='function')value.mockReset()})
 api.tokens.clear();api.persist=true;api.load.mockResolvedValue({stories:[],hasMore:false});api.publish.mockImplementation(async body=>({id:body.id}));api.one.mockResolvedValue(null)
 window.matchMedia.mockImplementation(query=>({matches:false,media:query,addEventListener:vi.fn(),removeEventListener:vi.fn()}))
 history.replaceState(null,'','#map')
})
afterEach(cleanup)

async function openDraft(user){
 await user.click(await screen.findByRole('button',{name:'Add your story'}))
 expect(screen.queryByLabelText('What happened?')).toBeNull()
 await user.click(screen.getByRole('button',{name:'Use map centre'}))
 await screen.findByLabelText('What happened?')
}
describe('Living map contribution',()=>{
 it('shows two category rows, updates the hidden count on resize and keeps collapsed selections',async()=>{
  let columns=2
  const original=HTMLElement.prototype.getBoundingClientRect
  const bounds=vi.spyOn(HTMLElement.prototype,'getBoundingClientRect').mockImplementation(function(){
   if(this.matches('[data-slot="toggle-group-item"]')){
    const index=mapCategories.indexOf(this.textContent)
    const top=100+Math.floor(index/columns)*42
    return {top,bottom:top+36,left:0,right:140,width:140,height:36,x:0,y:top,toJSON(){}}
   }
   if(this.matches('.map-category-chips'))return {top:100,bottom:352,left:0,right:350,width:350,height:252,x:0,y:100,toJSON(){}}
   return original.call(this)
  })
  try{
   const user=userEvent.setup();render(<LivingMap/>);await openDraft(user)
   expect(screen.getByRole('button',{name:'Show 7 more'}).getAttribute('aria-expanded')).toBe('false')
   expect(screen.queryByRole('button',{name:mapCategories[4]})).toBeNull()
   columns=3;fireEvent(window,new Event('resize'))
   await user.click(await screen.findByRole('button',{name:'Show 5 more'}))
   await user.click(screen.getByRole('button',{name:mapCategories[10]}))
   await user.click(screen.getByRole('button',{name:'Show less'}))
   expect(screen.queryByRole('button',{name:mapCategories[10]})).toBeNull()
   fireEvent.change(screen.getByLabelText('What happened?'),{target:{value:'My experience.'}})
   fireEvent.change(screen.getByLabelText('City or area'),{target:{value:'Berlin'}})
   await user.click(screen.getByRole('button',{name:'Publish story'}))
   await screen.findByText('Your story is now on the map.')
   expect(api.publish.mock.calls[0][0].categories).toEqual([mapCategories[10]])
  }finally{bounds.mockRestore()}
 })
 it('uses a smooth camera flight for a chosen location and disables it for reduced motion',async()=>{
  const user=userEvent.setup();render(<LivingMap/>);await openDraft(user)
  expect(api.camera.mock.lastCall[0]).toMatchObject({center:[13.4,52.52],zoom:10,duration:1100,essential:false})
  expect(screen.getByLabelText('Nickname or handle').required).toBe(false)
  expect(screen.queryByText('Move pin')).toBeNull()
  window.matchMedia.mockImplementation(query=>({matches:query==='(prefers-reduced-motion: reduce)',media:query,addEventListener:vi.fn(),removeEventListener:vi.fn()}))
  await user.click(screen.getByRole('button',{name:'Move pin'}))
  await user.click(screen.getByRole('button',{name:'Use map centre'}))
  expect(api.camera.mock.lastCall[0]).toMatchObject({duration:0,essential:false})
 })
 it('places desktop search inside the existing map header',async()=>{
  render(<><Header route="map" onNavigate={vi.fn()}/><LivingMap/></>)
  const input=await screen.findByRole('textbox',{name:'Search for a place'})
  expect(input.closest('#map-search-slot')).toBeTruthy()
  expect(input.closest('header')).toBeTruthy()
  expect(document.querySelector('.living-map').contains(input)).toBe(false)
 })
 it('opens mobile search from the header icon and uses the existing popover',async()=>{
  window.matchMedia.mockImplementation(query=>({matches:query==='(max-width:700px)',media:query,addEventListener:vi.fn(),removeEventListener:vi.fn()}))
  api.search.mockResolvedValue([{lng:13.4,lat:52.52,label:'Berlin, Germany'}])
  const user=userEvent.setup();render(<><Header route="map" onNavigate={vi.fn()}/><LivingMap/></>)
  expect(screen.queryByRole('textbox',{name:'Search for a place'})).toBeNull()
  const trigger=screen.getByRole('button',{name:'Search for a place'})
  expect(trigger.closest('header')).toBeTruthy()
  await user.click(trigger)
  await user.type(await screen.findByRole('textbox',{name:'Search for a place'}),'Berlin')
  await user.click(screen.getByRole('button',{name:'Search places'}))
  await user.click(await screen.findByRole('button',{name:'Berlin, Germany'}))
  await waitFor(()=>expect(screen.queryByRole('textbox',{name:'Search for a place'})).toBeNull())
 })
 it('offers the private removal link even when browser storage is unavailable',async()=>{
  api.persist=false
  const user=userEvent.setup();render(<LivingMap/>);await openDraft(user)
  fireEvent.change(screen.getByLabelText('What happened?'),{target:{value:'My experience.'}})
  fireEvent.change(screen.getByLabelText('City or area'),{target:{value:'Berlin'}})
  await user.click(screen.getByRole('button',{name:'Publish story'}))
  await screen.findByText('Your story is now on the map.')
  expect(api.tokens.size).toBe(0)
  expect(screen.getByRole('button',{name:'Copy private removal link'})).toBeTruthy()
 })
 it('uses the existing dialog bottom sheet for the mobile story form',async()=>{
  window.matchMedia.mockImplementation(query=>({matches:query==='(max-width:700px)',media:query,addEventListener:vi.fn(),removeEventListener:vi.fn()}))
  const user=userEvent.setup();render(<LivingMap/>);await openDraft(user)
  const dialog=screen.getByRole('dialog',{name:'Share your story'})
  expect(dialog.classList.contains('living-map-sheet')).toBe(true)
  expect(document.querySelector('.living-map-popover')).toBeNull()
 })
 it('starts at world view, asks for location only on demand and does not place a pin from device location',async()=>{
  const getCurrentPosition=vi.fn(callback=>callback({coords:{longitude:13.40495,latitude:52.520008}}))
  Object.defineProperty(navigator,'geolocation',{configurable:true,value:{getCurrentPosition}})
  const user=userEvent.setup();render(<LivingMap/>);await screen.findByRole('button',{name:'Add your story'})
  expect(api.fit).toHaveBeenCalledWith([[-175,-58],[180,78]],expect.any(Object))
  expect(getCurrentPosition).not.toHaveBeenCalled()
  await user.click(screen.getByRole('button',{name:'Show my location'}))
  expect(getCurrentPosition).toHaveBeenCalledTimes(1)
  expect(screen.queryByLabelText('What happened?')).toBeNull()
  expect(api.publish).not.toHaveBeenCalled()
 })
 it('keeps a draft through moving its pin, offers every report category, and publishes rounded coordinates without images',async()=>{
  const user=userEvent.setup();render(<LivingMap/>);await openDraft(user)
  await user.type(screen.getByLabelText('What happened?'),'An experience I want to share.')
  await user.type(screen.getByLabelText('City or area'),'Berlin')
  await user.type(screen.getByLabelText(/Nickname or handle/),'@myhandle')
  for(const category of mapCategories)expect(screen.getByRole('button',{name:category})).toBeTruthy()
  await user.click(screen.getByRole('button',{name:'Verbal harassment'}))
  await user.click(screen.getByRole('button',{name:'Move pin'}))
  await user.click(screen.getByRole('button',{name:'Use map centre'}))
  expect(screen.getByLabelText('What happened?').value).toBe('An experience I want to share.')
  expect(api.publish).not.toHaveBeenCalled()
  await user.click(screen.getByRole('button',{name:'Publish story'}))
  await screen.findByText('Your story is now on the map.')
  const submitted=api.publish.mock.calls[0][0]
  expect(submitted).toMatchObject({story:'An experience I want to share.',signature:'@myhandle',place:'Berlin',lng:13.4,lat:52.52,categories:['Verbal harassment'],consent:mapConsent})
  expect(submitted.files).toBeUndefined()
  expect(screen.getByRole('button',{name:'Copy private removal link'})).toBeTruthy()
 })
 it('retains text and the submission identity after a failed publication, then retries',async()=>{
  api.publish.mockRejectedValueOnce(new Error('Connection interrupted.')).mockImplementationOnce(async body=>({id:body.id}))
  const user=userEvent.setup();render(<LivingMap/>);await openDraft(user)
  fireEvent.change(screen.getByLabelText('What happened?'),{target:{value:'Keep my words.'}})
  fireEvent.change(screen.getByLabelText('City or area'),{target:{value:'Berlin'}})
  await user.click(screen.getByRole('button',{name:'Publish story'}))
  await screen.findByText('Connection interrupted.')
  expect(screen.queryByText('Your story is now on the map.')).toBeNull()
  expect(screen.getByLabelText('What happened?').value).toBe('Keep my words.')
  await user.click(screen.getByRole('button',{name:'Publish story'}))
  await screen.findByText('Your story is now on the map.')
  expect(api.publish.mock.calls[0][0].id).toBe(api.publish.mock.calls[1][0].id)
 })
 it('keeps place search separate from publishing and requests permission only through the location control',async()=>{
  api.search.mockResolvedValue([{lng:13.4,lat:52.52,label:'Berlin, Germany'}])
  const user=userEvent.setup();render(<LivingMap/>);await screen.findByRole('button',{name:'Add your story'})
  await user.type(screen.getByRole('textbox',{name:'Search for a place'}),'Berlin')
  expect(api.search).not.toHaveBeenCalled()
  await user.click(screen.getByRole('button',{name:'Search places'}))
  await user.click(await screen.findByRole('button',{name:'Berlin, Germany'}))
  expect(api.camera).toHaveBeenCalledWith(expect.objectContaining({center:[13.4,52.52],zoom:11}))
  expect(screen.queryByLabelText('What happened?')).toBeNull()
  expect(api.publish).not.toHaveBeenCalled()
 })
})
