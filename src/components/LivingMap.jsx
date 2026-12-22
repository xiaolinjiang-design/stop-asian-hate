import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { Crosshair, Plus, Minus, MagnifyingGlass, MapPin, ArrowsOutCardinal, X, Info, List, Flag, Copy, Check, Globe } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { livingMapStyle } from '@/lib/livingMapStyle'
import { approximatePoint, getRemovalToken, loadMapStories, loadMapStory, mapCategories, mapConsent, newMapSubmission, publishMapStory, rememberRemoval, removeMapStory, reportMapStory, searchMapPlace } from '@/lib/mapStories'

const motion = () => !matchMedia('(prefers-reduced-motion: reduce)').matches
const cameraTransition = (duration=1100) => ({duration:motion()?duration:0,essential:false})
const moveCamera = (map,options,duration) => map?.flyTo({...options,...cameraTransition(duration),curve:1.3})
const storyLink = id => `${location.href.split('#')[0]}#map?story=${id}`

function useMobile() {
  const [mobile,setMobile]=useState(()=>matchMedia('(max-width:700px)').matches)
  useEffect(()=>{const media=matchMedia('(max-width:700px)');const change=()=>setMobile(media.matches);media.addEventListener('change',change);return()=>media.removeEventListener('change',change)},[])
  return mobile
}

function StoryMarker({map,point,selected=false,draft=false,onSelect,onMove}) {
  const [element]=useState(()=>document.createElement('div'))
  const moveRef=useRef(onMove);moveRef.current=onMove
  useEffect(()=>{
    const marker=new maplibregl.Marker({element,anchor:'bottom',draggable:draft}).setLngLat([point.lng,point.lat]).addTo(map)
    if(draft)marker.on('dragend',()=>moveRef.current?.(approximatePoint(marker.getLngLat())))
    return()=>marker.remove()
  },[map,element,draft,point.lng,point.lat])
  return createPortal(<Button variant="ghost" size="icon" className={`living-map-pin${selected?' is-selected':''}`} aria-label={draft?'Move your story pin':`Read a story in ${point.place}`} onClick={event=>{event.stopPropagation();onSelect()}}><MapPin weight="fill" size={30}/></Button>,element)
}

function StoryCategories({value,onValueChange,disabled}) {
  const group=useRef(null),id=useId()
  const [expanded,setExpanded]=useState(false)
  const [layout,setLayout]=useState({visible:mapCategories.length,height:null})
  useLayoutEffect(()=>{
    let disposed=false
    const measure=()=>{
      if(disposed||!group.current)return
      const items=[...group.current.querySelectorAll('[data-slot="toggle-group-item"]')]
      const bounds=items.map(item=>item.getBoundingClientRect())
      if(!bounds.length||!bounds[0].height)return
      const rows=[]
      let visible=0,bottom=0
      for(const boundsOfItem of bounds){
        if(!rows.some(top=>Math.abs(top-boundsOfItem.top)<1))rows.push(boundsOfItem.top)
        if(rows.length>2)break
        visible++;bottom=Math.max(bottom,boundsOfItem.bottom)
      }
      const height=Math.ceil(bottom-group.current.getBoundingClientRect().top)
      setLayout(previous=>previous.visible===visible&&previous.height===height?previous:{visible,height})
    }
    measure()
    const observer=new ResizeObserver(measure)
    observer.observe(group.current)
    window.addEventListener('resize',measure)
    document.fonts.ready.then(measure)
    return()=>{disposed=true;observer.disconnect();window.removeEventListener('resize',measure)}
  },[])
  const hiddenCount=mapCategories.length-layout.visible
  return <>
    <ToggleGroup id={id} ref={group} type="multiple" aria-labelledby="map-categories-label" value={value} onValueChange={onValueChange} disabled={disabled} className="map-category-chips" style={{maxHeight:!expanded&&hiddenCount?layout.height:undefined,overflow:!expanded&&hiddenCount?'hidden':undefined}}>
      {mapCategories.map((category,index)=>{
        const hidden=!expanded&&index>=layout.visible
        return <ToggleGroupItem value={category} key={category} disabled={disabled||hidden} aria-hidden={hidden||undefined} style={hidden?{visibility:'hidden'}:undefined}>{category}</ToggleGroupItem>
      })}
    </ToggleGroup>
    {hiddenCount>0&&<Button type="button" variant="link" size="sm" className="map-categories-toggle" aria-expanded={expanded} aria-controls={id} disabled={disabled} onClick={()=>setExpanded(value=>!value)}>{expanded?'Show less':`Show ${hiddenCount} more`}</Button>}
  </>
}

function StoryForm({draft,setDraft,place,setPlace,onMove,onPublish,busy,error}) {
  return <form className="map-story-form" onSubmit={onPublish}>
    <div className="map-field"><div className="map-field-heading"><Label htmlFor="map-place">City or area</Label><Button variant="ghost" size="icon" type="button" aria-label="Move pin" onClick={onMove} disabled={busy}><ArrowsOutCardinal size={18}/></Button></div><Input id="map-place" value={place} onChange={event=>setPlace(event.target.value)} maxLength={120} required disabled={busy} placeholder="City or neighbourhood" autoComplete="off"/></div>
    <div className="map-field"><Label htmlFor="map-story">What happened?</Label><Textarea id="map-story" value={draft.story} onChange={event=>setDraft(value=>({...value,story:event.target.value}))} required maxLength={8000} rows={4} disabled={busy} placeholder="Write your experience…"/></div>
    <div className="map-field"><Label id="map-categories-label">Categories <span>Optional</span></Label><StoryCategories value={draft.categories} onValueChange={categories=>setDraft(value=>({...value,categories}))} disabled={busy}/></div>
    <div className="map-field"><Label htmlFor="map-signature">Nickname or handle</Label><Input id="map-signature" value={draft.signature} onChange={event=>setDraft(value=>({...value,signature:event.target.value}))} maxLength={40} disabled={busy} placeholder="Nickname or @handle" autoComplete="off"/></div>
    <div hidden aria-hidden="true"><label>Website<input value={draft.website} onChange={event=>setDraft(value=>({...value,website:event.target.value}))} tabIndex={-1} autoComplete="off" name="website"/></label></div>
    {error&&<p role="alert" className="map-error">{error}</p>}
    <Button className="map-publish" type="submit" disabled={busy||!draft.story.trim()||!place.trim()}>{busy?'Publishing…':'Publish story'}</Button>
  </form>
}

function StoryDetails({story,success,token,onRemoved}) {
  const [panel,setPanel]=useState('story'),[reason,setReason]=useState('privacy'),[busy,setBusy]=useState(false),[error,setError]=useState(''),[copied,setCopied]=useState(false)
  async function copy(value){try{await navigator.clipboard.writeText(value);setCopied(true)}catch{setError('Copying is unavailable in this browser. You can copy the story address from the address bar.')}}
  async function report(event){event.preventDefault();setBusy(true);setError('');try{await reportMapStory(story.id,reason);setPanel('reported')}catch(failure){setError(failure.message)}finally{setBusy(false)}}
  async function remove(){setBusy(true);setError('');try{await removeMapStory(story.id,token);onRemoved(story.id)}catch(failure){setError(failure.message)}finally{setBusy(false)}}
  function poster(){window.dispatchEvent(new CustomEvent('create-story-poster',{detail:{story:story.story,signature:story.signature,place:story.place,categories:story.categories}}))}
  return <div className="map-story-details">
    {success&&<p className="map-success" role="status"><Check size={18}/>Your story is now on the map.</p>}
    <p className="map-story-place"><MapPin size={17}/>{story.place}</p>
    <p className="map-story-text">{story.story}</p>
    {!!story.categories?.length&&<ul className="map-story-categories">{story.categories.map(category=><li key={category}>{category}</li>)}</ul>}
    <p className="map-story-signature">{story.signature?`Shared by ${story.signature}`:'Shared anonymously'}</p>
    <div className="map-story-actions"><Button variant="outline" onClick={poster}>Create a poster</Button><Button variant="ghost" aria-label="Copy story link" onClick={()=>copy(storyLink(story.id))}>{copied?<Check/>:<Copy/>}</Button><Button variant="ghost" aria-label="Report story" onClick={()=>{setPanel('report');setError('')}}><Flag/></Button></div>
    {success&&token&&<div className="map-removal-note"><p>Keep your private removal link if you’d like to take this story down later. Don’t share it with others.</p><Button variant="link" onClick={()=>copy(`${storyLink(story.id)}&remove=${token}`)}>Copy private removal link</Button></div>}
    {token&&panel==='story'&&<Button variant="link" onClick={()=>setPanel('remove')}>Remove my story</Button>}
    {panel==='remove'&&<div className="map-report-form"><p>Remove this story from the public map?</p><Button onClick={remove} disabled={busy}>{busy?'Removing…':'Remove story'}</Button><Button variant="ghost" disabled={busy} onClick={()=>setPanel('story')}>Keep story</Button></div>}
    {panel==='report'&&<form onSubmit={report} className="map-report-form"><Label htmlFor="map-report-reason">Why are you reporting this story?</Label><NativeSelect id="map-report-reason" value={reason} onChange={event=>setReason(event.target.value)} disabled={busy}><NativeSelectOption value="privacy">Personal or identifying information</NativeSelectOption><NativeSelectOption value="hate">Hate or harassment</NativeSelectOption><NativeSelectOption value="spam">Spam</NativeSelectOption><NativeSelectOption value="other">Another concern</NativeSelectOption></NativeSelect><Button type="submit" disabled={busy}>{busy?'Sending…':'Send report'}</Button><Button variant="ghost" type="button" onClick={()=>setPanel('story')} disabled={busy}>Cancel</Button></form>}
    {panel==='reported'&&<p role="status">Your report has been sent for review.</p>}
    {error&&<p role="alert" className="map-error">{error}</p>}
  </div>
}

export default function LivingMap() {
  const container=useRef(null),instance=useRef(null),clickRef=useRef(null),loadRef=useRef(null),mapAbort=useRef(null),searchAbort=useRef(null),addButton=useRef(null)
  const [map,setMap]=useState(null),[mapError,setMapError]=useState(''),[stories,setStories]=useState([]),[loadError,setLoadError]=useState(''),[loading,setLoading]=useState(true),[more,setMore]=useState(false)
  const [choosing,setChoosing]=useState(false),[point,setPoint]=useState(null),[place,setPlace]=useState(''),[selected,setSelected]=useState(null),[anchor,setAnchor]=useState({x:0,y:0}),[busy,setBusy]=useState(false),[error,setError]=useState('')
  const [draft,setDraft]=useState(()=>({...newMapSubmission(),story:'',signature:'',categories:[],website:''})),[success,setSuccess]=useState(''),[search,setSearch]=useState(''),[results,setResults]=useState([]),[searching,setSearching]=useState(false),[searchError,setSearchError]=useState(''),[locating,setLocating]=useState(false),[locationError,setLocationError]=useState(''),[info,setInfo]=useState(false),[list,setList]=useState(false)
  const mobile=useMobile(),mode=selected==='draft'?'draft':selected?'story':null
  const [searchHost,setSearchHost]=useState(null),[searchOpen,setSearchOpen]=useState(false)
  useLayoutEffect(()=>{setSearchHost(document.getElementById('map-search-slot'))},[])
  const selectedStory=typeof selected==='object'?selected:null
  const selectedPoint=selectedStory||point
  const mounted=useRef(true)
  const params=new URLSearchParams(location.hash.split('?')[1]||'')
  const [linkToken]=useState(()=>params.get('remove')||'')
  const [removal,setRemoval]=useState(null)
  useEffect(()=>{
    const query=new URLSearchParams(location.hash.split('?')[1]||'')
    const id=query.get('story'),token=query.get('remove')
    if(id&&/^[0-9a-f-]{36}$/i.test(id)&&/^[0-9a-f]{64}$/.test(token||'')){
      rememberRemoval(id,token)
      query.delete('remove')
      history.replaceState(null,'',`#map?${query}`)
    }
  },[])
  const close=useCallback(()=>{setSelected(null);setError('');history.replaceState(null,'','#map');requestAnimationFrame(()=>addButton.current?.focus({preventScroll:true}))},[])
  const load=useCallback(async()=>{
    mapAbort.current?.abort();const controller=new AbortController();mapAbort.current=controller
    setLoading(true);setLoadError('')
    let bounds=null
    const current=instance.current
    if(current&&current.getZoom()>2){const b=current.getBounds();const normalize=value=>((value+180)%360+360)%360-180;bounds={south:Math.max(-85,b.getSouth()),north:Math.min(85,b.getNorth()),west:normalize(b.getWest()),east:normalize(b.getEast())};if(b.getEast()-b.getWest()>=360)bounds=null}
    try{const data=await loadMapStories(bounds,controller.signal);if(!controller.signal.aborted){setStories(data.stories);setMore(data.hasMore)}}catch(failure){if(!controller.signal.aborted)setLoadError(failure.message)}finally{if(!controller.signal.aborted)setLoading(false)}
  },[])
  loadRef.current=load
  useEffect(()=>{mounted.current=true;load();return()=>{mounted.current=false;mapAbort.current?.abort();searchAbort.current?.abort()}},[load])
  useEffect(()=>{
    let current
    try{
      const style=structuredClone(livingMapStyle)
      const embedded=document.getElementById('embedded-geography');if(embedded)style.sources.geography.data=JSON.parse(embedded.textContent)
      current=new maplibregl.Map({container:container.current,style,center:[10,15],zoom:0,attributionControl:false,renderWorldCopies:false,minZoom:-2,maxZoom:17,dragRotate:false,pitchWithRotate:false})
      instance.current=current
      current.addControl(new maplibregl.AttributionControl({compact:true,customAttribution:'<a href="https://openfreemap.org/" target="_blank" rel="noopener">OpenFreeMap</a> © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'}),'bottom-right')
      const fit=()=>current.fitBounds([[-175,-58],[180,78]],{padding:{top:100,bottom:72,left:20,right:20},duration:0})
      fit();setMap(current)
      current.on('click',event=>clickRef.current?.(event))
      current.on('moveend',()=>loadRef.current?.())
      current.on('error',event=>{if(event.error?.message?.includes('WebGL'))setMapError('Your browser could not display the map. You can still read the stories in the list.')})
      const resize=new ResizeObserver(()=>{current.resize()});resize.observe(container.current)
      return()=>{resize.disconnect();current.remove();instance.current=null}
    }catch{setMapError('Your browser could not display the map. You can still read the stories in the list.');current?.remove()}
  },[])
  useEffect(()=>{
    if(!map)return
    const update=()=>{if(!selectedPoint)return;const position=map.project([selectedPoint.lng,selectedPoint.lat]);setAnchor({x:position.x,y:position.y})}
    update();map.on('move',update);return()=>map.off('move',update)
  },[map,selectedPoint?.lng,selectedPoint?.lat])
  useEffect(()=>{
    const id=new URLSearchParams(location.hash.split('?')[1]||'').get('story')
    if(!id||!/^[0-9a-f-]{36}$/i.test(id))return
    let active=true
    loadMapStory(id).then(story=>{if(active){if(story){setSelected(story);moveCamera(instance.current,{center:[story.lng,story.lat],zoom:10})}else setLocationError('This story is no longer available.')}}).catch(failure=>{if(active)setLocationError(failure.message)})
    return()=>{active=false}
  },[])
  useEffect(()=>{if(map)map.getCanvas().style.cursor=choosing?'crosshair':''},[map,choosing])
  const choose=useCallback(next=>{
    const rounded=approximatePoint(next);setPoint(rounded);setSelected('draft');setChoosing(false);setError('')
    if(instance.current)moveCamera(instance.current,{center:[rounded.lng,rounded.lat],zoom:Math.max(10,instance.current.getZoom())})
  },[])
  clickRef.current=event=>{if(choosing)choose(event.lngLat)}
  function start(){setChoosing(true);setSelected(null);setSuccess('');setError('');setLocationError('')}
  function openStory(story){setSelected(story);setChoosing(false);setList(false);setError('');history.replaceState(null,'',`#map?story=${story.id}`);moveCamera(map,{center:[story.lng,story.lat],zoom:Math.max(5,map.getZoom())},800)}
  function locate(){
    if(!navigator.geolocation){setLocationError('Location access is unavailable. Search for a place or move the map instead.');return}
    setLocating(true);setLocationError('')
    navigator.geolocation.getCurrentPosition(position=>{if(!mounted.current)return;const p=approximatePoint({lng:position.coords.longitude,lat:position.coords.latitude});moveCamera(instance.current,{center:[p.lng,p.lat],zoom:11});setLocating(false)},()=>{if(mounted.current){setLocating(false);setLocationError('Your location could not be accessed. Search for a place or move the map instead.')}},{enableHighAccuracy:false,timeout:10000,maximumAge:300000})
  }
  async function find(event){event.preventDefault();if(!search.trim())return;searchAbort.current?.abort();const controller=new AbortController();searchAbort.current=controller;setSearching(true);setSearchError('');setResults([]);try{const places=await searchMapPlace(search.trim(),controller.signal);if(!controller.signal.aborted){setResults(places);if(!places.length)setSearchError('No places found. Try a nearby city.')}}catch(failure){if(!controller.signal.aborted)setSearchError(failure.message)}finally{if(!controller.signal.aborted)setSearching(false)}}
  function goTo(result){moveCamera(map,{center:[result.lng,result.lat],zoom:11});setPlace(result.label.slice(0,120));setSearch(result.label);setResults([]);setSearchError('');setSearchOpen(false)}
  async function publish(event){
    event.preventDefault();if(busy||!point)return;setBusy(true);setError('')
    const body={...draft,...point,place:place.trim(),consent:mapConsent}
    try{
      await publishMapStory(body);rememberRemoval(draft.id,draft.removalToken);setRemoval({id:draft.id,token:draft.removalToken})
      const story={id:draft.id,story:draft.story.trim(),signature:draft.signature.trim(),categories:draft.categories,place:place.trim(),...point,created_at:new Date().toISOString()}
      setStories(value=>[story,...value.filter(item=>item.id!==story.id)]);setSuccess(story.id);setSelected(story);setPoint(null);history.replaceState(null,'',`#map?story=${story.id}`)
      setDraft({...newMapSubmission(),story:'',signature:'',categories:[],website:''})
    }catch(failure){setError(failure.message)}finally{setBusy(false)}
  }
  function removed(id){setStories(value=>value.filter(story=>story.id!==id));close();setLocationError('Your story has been removed from the map.')}
  const heading=mode==='draft'?'Share your story':'Shared experience'
  const searchForm=<><form role="search" onSubmit={find}><Button type="submit" variant="ghost" size="icon" disabled={searching||!map} aria-label="Search places"><MagnifyingGlass size={20}/></Button><Input aria-label="Search for a place" value={search} onChange={event=>{setSearch(event.target.value);setResults([]);setSearchError('')}} placeholder="Search for a place"/></form>{(searching||searchError||results.length>0)&&<div className="map-search-results map-glass">{searching&&<p role="status">Searching…</p>}{searchError&&<p role="status">{searchError}</p>}{results.length>0&&<ul aria-label="Search results">{results.map((result,index)=><li key={index}><Button variant="ghost" onClick={()=>goTo(result)}>{result.label}</Button></li>)}</ul>}</div>}</>
  const searchControl=mobile?<Popover open={searchOpen} onOpenChange={setSearchOpen}><PopoverTrigger asChild><Button variant="ghost" size="icon" className="map-mobile-search-trigger" aria-label="Search for a place"><MagnifyingGlass size={20}/></Button></PopoverTrigger><PopoverContent align="end" sideOffset={14} collisionPadding={12} className="living-map-search living-map-search-popover map-glass">{searchForm}</PopoverContent></Popover>:<div className="living-map-search">{searchForm}</div>
  const body=mode==='draft'?<StoryForm draft={draft} setDraft={setDraft} place={place} setPlace={setPlace} onMove={()=>{setSelected(null);setChoosing(true)}} onPublish={publish} busy={busy} error={error}/>:selectedStory?<StoryDetails key={selectedStory.id} story={selectedStory} success={success===selectedStory.id} token={getRemovalToken(selectedStory.id)||(removal?.id===selectedStory.id?removal.token:'')||(params.get('story')===selectedStory.id?linkToken:'')} onRemoved={removed}/>:null
  return <section className={`living-map${choosing?' is-choosing':''}`} aria-label="Living map of Asian experiences">
    <h1 className="sr-only">A living map of Asian experiences</h1>
    <div ref={container} className="living-map-canvas" aria-label="Map. Use arrow keys to pan, plus and minus to zoom."/>
    {map&&stories.map(story=><StoryMarker key={story.id} map={map} point={story} selected={selectedStory?.id===story.id} onSelect={()=>openStory(story)}/>)}
    {map&&point&&<StoryMarker map={map} point={point} selected draft onMove={choose} onSelect={()=>{setSelected('draft');setChoosing(false)}}/>}
    {searchHost?createPortal(searchControl,searchHost):searchControl}
    <div className="living-map-status" aria-live="polite">{loading?<span className="map-glass">Loading stories…</span>:loadError?<span className="map-glass">{loadError}<Button variant="link" onClick={load}>Try again</Button></span>:more?<span className="map-glass">Zoom in to see more stories.</span>:null}{(locationError||mapError)&&<span className="map-glass">{locationError||mapError}<Button variant="ghost" size="icon" aria-label="Dismiss message" onClick={()=>{setLocationError('');setMapError('')}}><X/></Button></span>}</div>
    {choosing&&<div className="living-map-instruction map-glass" role="status"><MapPin size={20}/><span>Choose where your experience happened.</span><Button variant="ghost" size="icon" aria-label="Cancel adding a pin" onClick={()=>setChoosing(false)}><X/></Button></div>}
    <div className="living-map-tools"><Button variant="outline" size="icon" className="map-glass" aria-label="Show my location" disabled={locating||!map} onClick={locate}><Crosshair size={22}/></Button><div className="map-zoom map-glass"><Button variant="ghost" size="icon" aria-label="Zoom in" disabled={!map} onClick={()=>map.zoomIn(cameraTransition(400))}><Plus/></Button><Button variant="ghost" size="icon" aria-label="Zoom out" disabled={!map} onClick={()=>map.zoomOut(cameraTransition(400))}><Minus/></Button></div><Button variant="outline" size="icon" className="map-glass" aria-label="Show world map" disabled={!map} onClick={()=>map.fitBounds([[-175,-58],[180,78]],{padding:{top:100,bottom:72,left:20,right:20},...cameraTransition(900)})}><Globe/></Button><Button variant="outline" size="icon" className="map-glass" aria-label="Read stories as a list" onClick={()=>setList(true)}><List/></Button><Button variant="outline" size="icon" className="map-glass" aria-label="About this map" onClick={()=>setInfo(true)}><Info/></Button></div>
    {!mode&&!choosing&&<Button className="living-map-add" ref={addButton} onClick={start} disabled={!map}><Plus size={19}/>Add your story</Button>}
    {choosing&&map&&<Button variant="outline" className="living-map-use-center map-glass" onClick={()=>choose(map.getCenter())}>Use map centre</Button>}
    {!mobile&&<Popover open={Boolean(mode)} onOpenChange={open=>{if(!open&&!busy)close()}}><PopoverAnchor asChild><span className="map-popover-anchor" style={{left:anchor.x,top:anchor.y}}/></PopoverAnchor><PopoverContent side="right" align="start" sideOffset={20} collisionPadding={{top:100,bottom:24,left:24,right:24}} className="living-map-popover" aria-label={heading} onInteractOutside={event=>event.preventDefault()} onEscapeKeyDown={event=>{if(busy)event.preventDefault()}} onCloseAutoFocus={event=>event.preventDefault()}><div className="map-panel-heading"><h2>{heading}</h2><Button variant="ghost" size="icon" aria-label="Close story" disabled={busy} onClick={close}><X/></Button></div>{body}</PopoverContent></Popover>}
    {mobile&&<Dialog open={Boolean(mode)} onOpenChange={open=>{if(!open&&!busy)close()}}><DialogContent mobileSheet className="living-map-sheet" showCloseButton={!busy} aria-describedby="map-sheet-description" onEscapeKeyDown={event=>{if(busy)event.preventDefault()}} onPointerDownOutside={event=>event.preventDefault()}><DialogTitle>{heading}</DialogTitle><DialogDescription id="map-sheet-description" className="sr-only">{mode==='draft'?'Publish your story at the selected approximate location.':'Read an experience shared by a community member.'}</DialogDescription>{body}</DialogContent></Dialog>}
    <Dialog open={info} onOpenChange={setInfo}><DialogContent className="map-info-dialog"><DialogTitle>About this map</DialogTitle><DialogDescription>A growing record of experiences shared by Asian people, in their own words.</DialogDescription><p>Each pin marks an approximate place chosen by its contributor. These are personal accounts, not verified incidents or a measure of how common racism is in a city.</p><p>Stories appear immediately. Reports can be reviewed by the project team. Please avoid identifying other people or sharing private addresses.</p><a href="#privacy">Read our privacy information</a></DialogContent></Dialog>
    <Dialog open={list} onOpenChange={setList}><DialogContent className="map-list-dialog"><DialogTitle>Shared experiences</DialogTitle><DialogDescription>{loading?'Loading stories…':'Stories in the current map area.'}</DialogDescription>{!loading&&!stories.length&&<p>{loadError||'No stories have been shared in this area yet.'}</p>}<div className="map-story-list">{stories.map(story=><Button key={story.id} variant="ghost" onClick={()=>openStory(story)}><span>{story.place}</span><span>{story.story.slice(0,160)}{story.story.length>160?'…':''}</span></Button>)}</div></DialogContent></Dialog>
  </section>
}
