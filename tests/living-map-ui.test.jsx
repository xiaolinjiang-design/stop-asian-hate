import React from 'react'
import {afterEach,beforeEach,describe,it,expect,vi} from 'vitest'
import {act,cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {mapCategories,mapConsent,approximatePoint} from '../supabase/functions/_shared/mapStoryRules.js'

const api=vi.hoisted(()=>({load:vi.fn(),one:vi.fn(),publish:vi.fn(),report:vi.fn(),remove:vi.fn(),search:vi.fn(),city:vi.fn(),events:{},fit:vi.fn(),camera:vi.fn(),markers:[],tokens:new Map(),persist:true,failMap:false,poster:vi.fn()}))
vi.mock('maplibre-gl',()=>({default:{
 Map:class{
  constructor(){if(api.failMap)throw new Error('WebGL unavailable');api.events={};this.canvas=document.createElement('canvas')}
  addControl(){} fitBounds(...args){api.fit(...args)} on(event,callback){api.events[event]=callback;return this} off(){} once(){}
  getZoom(){return 1} getCanvas(){return this.canvas} getCenter(){return{lng:13.40495,lat:52.520008}}
  project(){return{x:400,y:240}} easeTo(...args){api.camera(...args)} flyTo(...args){api.camera(...args)} jumpTo(){} resize(){} remove(){} zoomIn(){} zoomOut(){}
 },
 Marker:class{constructor({element,draggable}){this.element=element;this.draggable=draggable;this.events={};api.markers.push(this)}setLngLat(point){this.point={lng:point[0],lat:point[1]};return this}getLngLat(){return this.point}addTo(){document.body.appendChild(this.element);return this}on(event,callback){this.events[event]=callback;return this}remove(){this.element.remove()}},
 AttributionControl:class{},
}}))
vi.mock('@/lib/mapStories',()=>({
 mapCategories,mapConsent,approximatePoint,
 loadMapStories:api.load,loadMapStory:api.one,publishMapStory:api.publish,reportMapStory:api.report,removeMapStory:api.remove,searchMapPlace:api.search,detectMapCity:api.city,
 newMapSubmission:()=>({id:'117a6803-9afd-4fc4-a3a1-766ac9b3a1dd',removalToken:'a'.repeat(64)}),
 rememberRemoval:(id,token)=>{if(api.persist)api.tokens.set(id,token)},getRemovalToken:id=>api.tokens.get(id)||'',
}))
import LivingMap from '../src/components/LivingMap'
import {Header} from '../src/components/Layout'

beforeEach(()=>{
 Object.values(api).forEach(value=>{if(typeof value?.mockReset==='function')value.mockReset()})
 api.markers=[];api.tokens.clear();api.persist=true;api.failMap=false;api.city.mockResolvedValue('');api.load.mockResolvedValue({stories:[],hasMore:false});api.publish.mockImplementation(async body=>({id:body.id}));api.one.mockResolvedValue(null)
 window.matchMedia.mockImplementation(query=>({matches:false,media:query,addEventListener:vi.fn(),removeEventListener:vi.fn()}))
 history.replaceState(null,'','#map')
 window.addEventListener('create-story-poster',api.poster)
})
afterEach(()=>{window.removeEventListener('create-story-poster',api.poster);cleanup()})

async function openDraft(user){
 fireEvent(window,new Event('start-map-story'))
 expect(screen.queryByLabelText('What happened?')).toBeNull()
 await user.click(screen.getByRole('button',{name:'Use map centre'}))
 await screen.findByLabelText('What happened?')
}
describe('Living map contribution',()=>{
 it('provides a readable story list when the map cannot initialize',async()=>{
  api.failMap=true
  api.load.mockResolvedValue({stories:[{id:'visitor-story',story:'A shared experience.',signature:'',place:'Berlin',lng:13.4,lat:52.52,categories:[]}],hasMore:false})
  const user=userEvent.setup();render(<LivingMap/>)
  await user.click(await screen.findByRole('button',{name:'Read stories'}))
  await user.click(await screen.findByText('A shared experience.'))
  expect(await screen.findByText('A shared experience.')).toBeTruthy()
  expect(screen.getByRole('button',{name:'Copy link'})).toBeTruthy()
 })
 it('shows a public link for manual copying when the clipboard is unavailable',async()=>{
  const id='117a6803-9afd-4fc4-a3a1-766ac9b3a1dd'
  api.load.mockResolvedValue({stories:[{id,story:'A shared experience.',place:'Berlin',lng:13.4,lat:52.52,categories:[]}],hasMore:false})
  const user=userEvent.setup();const copy=vi.spyOn(navigator.clipboard,'writeText').mockRejectedValue(new Error('Clipboard unavailable'))
  try{
   render(<LivingMap/>);await user.click(await screen.findByRole('button',{name:'Read a story in Berlin'}))
   await user.click(screen.getByRole('button',{name:'Copy link'}))
   expect((await screen.findByLabelText('Copy this link')).value).toContain('#map?story='+id)
  }finally{copy.mockRestore()}
 })
 it('shows Delete only to the owner and requires confirmation with their token',async()=>{
  const id='117a6803-9afd-4fc4-a3a1-766ac9b3a1dd',token='a'.repeat(64)
  api.load.mockResolvedValue({stories:[{id,story:'My story.',place:'Berlin',lng:13.4,lat:52.52,categories:[]}],hasMore:false})
  api.tokens.set(id,token);api.remove.mockResolvedValue({removed:true})
  const user=userEvent.setup();render(<LivingMap/>)
  await user.click(await screen.findByRole('button',{name:'Read a story in Berlin'}))
  expect(screen.queryByRole('button',{name:'Report story'})).toBeNull()
  await user.click(screen.getByRole('button',{name:'Delete'}))
  expect(api.remove).not.toHaveBeenCalled()
  await user.click(screen.getByRole('button',{name:'Keep story'}))
  await user.click(screen.getByRole('button',{name:'Delete'}))
  await user.click(screen.getByRole('button',{name:'Delete story'}))
  await waitFor(()=>expect(api.remove).toHaveBeenCalledWith(id,token))
  await screen.findByText('Your story has been removed from the map.')
  expect(screen.queryByRole('button',{name:'Read a story in Berlin'})).toBeNull()
 })
 it('hides Delete from viewers without the ownership token',async()=>{
  api.load.mockResolvedValue({stories:[{id:'visitor-story',story:'A story.',place:'Berlin',lng:13.4,lat:52.52,categories:[]}],hasMore:false})
  const user=userEvent.setup();render(<LivingMap/>)
  await user.click(await screen.findByRole('button',{name:'Read a story in Berlin'}))
  expect(screen.queryByRole('button',{name:'Delete'})).toBeNull()
  expect(screen.getByRole('button',{name:'Report story'})).toBeTruthy()
 })
 it('shows a dated handle and shares only the public story URL',async()=>{
  const id='117a6803-9afd-4fc4-a3a1-766ac9b3a1dd'
  api.load.mockResolvedValue({stories:[{id,story:'My story.',signature:'xiaolin',place:'Berlin',lng:13.4,lat:52.52,categories:[],created_at:'2026-12-22T06:00:00.000Z'}],hasMore:false})
  api.tokens.set(id,'private-token')
  const user=userEvent.setup();const copy=vi.spyOn(navigator.clipboard,'writeText').mockResolvedValue()
  render(<LivingMap/>);await user.click(await screen.findByRole('button',{name:'Read a story in Berlin'}))
  expect(screen.getByText(/@xiaolin/).querySelector('time').getAttribute('datetime')).toBe('2026-12-22T06:00:00.000Z')
  const url=location.href
  expect(url).toContain(`#map?story=${id}`);expect(url).not.toContain('remove=')
  expect(screen.queryByText('Your story is now on the map.')).toBeNull()
  expect(screen.queryByRole('button',{name:'Copy private removal link'})).toBeNull()
  await user.click(screen.getByRole('button',{name:'Copy link'}));expect(copy).toHaveBeenCalledWith(url)
  await user.click(screen.getByRole('button',{name:'Share',exact:true}))
  for(const name of ['Threads','X','WhatsApp']){
   const link=screen.getByRole('link',{name})
   expect(decodeURIComponent(link.href)).toContain(url);expect(link.href).not.toContain('private-token')
  }
  await user.click(screen.getByRole('button',{name:'Instagram'}))
  expect(screen.getByText('Link copied. Open Instagram and paste it into a message or a Story link sticker.')).toBeTruthy()
 })
 it('adds dictated words to the story and stops voice input',async()=>{
  let recognition
  window.SpeechRecognition=class{
   constructor(){recognition=this}start(){this.onstart()}stop(){this.onend()}abort(){}
  }
  try{
   const user=userEvent.setup();render(<LivingMap/>);await openDraft(user)
   fireEvent.change(screen.getByLabelText('What happened?'),{target:{value:'My experience.'}})
   await user.click(screen.getByRole('button',{name:'Start voice input'}))
   act(()=>recognition.onresult({resultIndex:0,results:[Object.assign([{transcript:'I want to share it.'}],{isFinal:true})]}))
   expect(screen.getByLabelText('What happened?').value).toBe('My experience. I want to share it.')
   await user.click(screen.getByRole('button',{name:'Stop voice input'}))
   expect(screen.getByRole('button',{name:'Start voice input'})).toBeTruthy()
  }finally{delete window.SpeechRecognition}
 })
 it('detects the city after placing and dragging a pin and keeps the field editable',async()=>{
  api.city.mockResolvedValueOnce('Berlin').mockResolvedValueOnce('Potsdam')
  const user=userEvent.setup();render(<LivingMap/>);await openDraft(user)
  await waitFor(()=>expect(screen.getByLabelText('City or area').value).toBe('Berlin'))
  fireEvent.change(screen.getByLabelText('City or area'),{target:{value:'My neighbourhood'}})
  expect(screen.getByLabelText('City or area').value).toBe('My neighbourhood')
  const pin=api.markers.findLast(marker=>marker.draggable)
  act(()=>{pin.point={lng:13.06,lat:52.4};pin.events.dragend()})
  await waitFor(()=>expect(screen.getByLabelText('City or area').value).toBe('Potsdam'))
  expect(api.city.mock.lastCall[0]).toEqual({lng:13.06,lat:52.4})
 })
 it('does not overwrite a typed city or use an older pin lookup result',async()=>{
  let first,second
  api.city.mockImplementationOnce(()=>new Promise(resolve=>{first=resolve})).mockImplementationOnce(()=>new Promise(resolve=>{second=resolve}))
  const user=userEvent.setup();render(<LivingMap/>);await openDraft(user)
  const pin=api.markers.findLast(marker=>marker.draggable)
  act(()=>{pin.point={lng:13.06,lat:52.4};pin.events.dragend()})
  await act(async()=>first('Old city'))
  expect(screen.getByLabelText('City or area').value).toBe('')
  fireEvent.change(screen.getByLabelText('City or area'),{target:{value:'My area'}})
  await act(async()=>second('Detected city'))
  expect(screen.getByLabelText('City or area').value).toBe('My area')
 })
 it('leaves the city editable when detection fails',async()=>{
  api.city.mockRejectedValue(new Error('Unavailable'))
  const user=userEvent.setup();render(<LivingMap/>);await openDraft(user)
  fireEvent.change(screen.getByLabelText('City or area'),{target:{value:'Berlin'}})
  expect(screen.getByLabelText('City or area').value).toBe('Berlin')
 })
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
   await screen.findByRole('button',{name:'Copy link'})
   expect(api.publish.mock.calls[0][0].categories).toEqual([mapCategories[10]])
  }finally{bounds.mockRestore()}
 })
 it('uses a smooth camera flight for a chosen location and disables it for reduced motion',async()=>{
  const user=userEvent.setup();render(<LivingMap/>);await openDraft(user)
  expect(api.camera.mock.lastCall[0]).toMatchObject({center:[13.4,52.52],zoom:10,duration:1100,essential:false})
  expect(screen.getByLabelText('Name or handle').required).toBe(false)
  expect(screen.getByRole('link',{name:'Terms of Use'}).target).toBe('_blank')
  expect(screen.getByRole('link',{name:'Privacy Policy'}).target).toBe('_blank')
  expect(screen.queryByText('Move pin')).toBeNull()
  window.matchMedia.mockImplementation(query=>({matches:query==='(prefers-reduced-motion: reduce)',media:query,addEventListener:vi.fn(),removeEventListener:vi.fn()}))
  expect(screen.queryByRole('button',{name:'Move pin'})).toBeNull()
  const pin=api.markers.findLast(marker=>marker.draggable)
  act(()=>{pin.point={lng:13.41009,lat:52.53009};pin.events.dragend()})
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
 it('offers reporting to visitors without the story ownership token',async()=>{
  api.load.mockResolvedValue({stories:[{id:'visitor-story',story:'A shared experience.',signature:'',place:'Berlin',lng:13.4,lat:52.52,categories:[]}],hasMore:false})
  const user=userEvent.setup();render(<LivingMap/>)
  await user.click(await screen.findByRole('button',{name:'Read a story in Berlin'}))
  expect(screen.getByRole('button',{name:'Report story'})).toBeTruthy()
  expect(screen.queryByRole('button',{name:'Copy private removal link'})).toBeNull()
 })
 it('allows removal even when browser storage is unavailable',async()=>{
  api.persist=false
  const user=userEvent.setup();render(<LivingMap/>);await openDraft(user)
  fireEvent.change(screen.getByLabelText('What happened?'),{target:{value:'My experience.'}})
  fireEvent.change(screen.getByLabelText('City or area'),{target:{value:'Berlin'}})
  await user.click(screen.getByRole('button',{name:'Publish story'}))
  await screen.findByRole('button',{name:'Copy link'})
  expect(api.tokens.size).toBe(0)
  await user.click(screen.getByRole('button',{name:'Read a story in Berlin'}))
  expect(screen.getByRole('button',{name:'Delete'})).toBeTruthy()
  expect(screen.queryByRole('button',{name:'Copy private removal link'})).toBeNull()
  expect(screen.queryByRole('button',{name:'Report story'})).toBeNull()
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
  const user=userEvent.setup();render(<LivingMap/>);await screen.findByRole('button',{name:'Show my location'})
  expect(api.fit).toHaveBeenCalledWith([[-175,-58],[180,78]],expect.any(Object))
  expect(getCurrentPosition).not.toHaveBeenCalled()
  await user.click(screen.getByRole('button',{name:'Show my location'}))
  expect(getCurrentPosition).toHaveBeenCalledTimes(1)
  expect(screen.queryByLabelText('What happened?')).toBeNull()
  expect(api.publish).not.toHaveBeenCalled()
 })
 it('keeps a draft through moving its pin, offers every report category, and publishes rounded coordinates without images',async()=>{
  api.city.mockResolvedValueOnce('').mockResolvedValueOnce('Berlin')
  const user=userEvent.setup();render(<LivingMap/>);await openDraft(user)
  await user.type(screen.getByLabelText('What happened?'),'An experience I want to share.')
  await user.type(screen.getByLabelText('City or area'),'Berlin')
  await user.type(screen.getByLabelText(/Name or handle/),'@myhandle')
  for(const category of mapCategories)expect(screen.getByRole('button',{name:category})).toBeTruthy()
  await user.click(screen.getByRole('button',{name:'Verbal harassment'}))
  expect(screen.queryByRole('button',{name:'Move pin'})).toBeNull()
  const pin=api.markers.findLast(marker=>marker.draggable)
  act(()=>{pin.point={lng:13.41009,lat:52.53009};pin.events.dragend()})
  await waitFor(()=>expect(screen.getByLabelText('City or area').value).toBe('Berlin'))
  expect(screen.getByLabelText('What happened?').value).toBe('An experience I want to share.')
  expect(api.publish).not.toHaveBeenCalled()
  await user.click(screen.getByRole('button',{name:'Publish story'}))
  await screen.findByRole('button',{name:'Copy link'})
  const submitted=api.publish.mock.calls[0][0]
  expect(submitted).toMatchObject({story:'An experience I want to share.',signature:'@myhandle',place:'Berlin',lng:13.41,lat:52.53,categories:['Verbal harassment'],consent:mapConsent})
  expect(submitted.files).toBeUndefined()
  expect(api.poster).not.toHaveBeenCalled()
  expect(screen.queryByRole('button',{name:'Create a poster'})).toBeNull()
  await user.click(screen.getByRole('button',{name:'Read a story in Berlin'}))
  expect(screen.getByRole('button',{name:'Delete'})).toBeTruthy()
  expect(screen.queryByRole('button',{name:'Copy private removal link'})).toBeNull()
  expect(screen.queryByRole('button',{name:'Report story'})).toBeNull()
 })
 it('retains text and the submission identity after a failed publication, then retries',async()=>{
  api.publish.mockRejectedValueOnce(new Error('Connection interrupted.')).mockImplementationOnce(async body=>({id:body.id}))
  const user=userEvent.setup();render(<LivingMap/>);await openDraft(user)
  fireEvent.change(screen.getByLabelText('What happened?'),{target:{value:'Keep my words.'}})
  fireEvent.change(screen.getByLabelText('City or area'),{target:{value:'Berlin'}})
  await user.click(screen.getByRole('button',{name:'Publish story'}))
  await screen.findByText('Connection interrupted.')
  expect(api.poster).not.toHaveBeenCalled()
  expect(screen.getByLabelText('What happened?').value).toBe('Keep my words.')
  await user.click(screen.getByRole('button',{name:'Publish story'}))
  await screen.findByRole('button',{name:'Copy link'})
  expect(api.publish.mock.calls[0][0].id).toBe(api.publish.mock.calls[1][0].id)
 })
 it('keeps place search separate from publishing and requests permission only through the location control',async()=>{
  api.search.mockResolvedValue([{lng:13.4,lat:52.52,label:'Berlin, Germany'}])
  const user=userEvent.setup();render(<LivingMap/>);await screen.findByRole('button',{name:'Show my location'})
  await user.type(screen.getByRole('textbox',{name:'Search for a place'}),'Berlin')
  await waitFor(()=>expect(api.search).toHaveBeenCalledWith('Berlin',expect.any(AbortSignal)))
  await user.click(await screen.findByRole('button',{name:'Berlin, Germany'}))
  expect(api.camera).toHaveBeenCalledWith(expect.objectContaining({center:[13.4,52.52],zoom:11}))
  await user.click(screen.getByRole('button',{name:'Clear search'}))
  expect(screen.getByRole('textbox',{name:'Search for a place'}).value).toBe('')
  expect(screen.queryByRole('button',{name:'Clear search'})).toBeNull()
  expect(screen.queryByLabelText('What happened?')).toBeNull()
  expect(api.publish).not.toHaveBeenCalled()
 })
})
