import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { format, parseISO } from 'date-fns'
import { CaretLeft as ChevronLeft, CaretRight as ChevronRight, DownloadSimple as Download, ShareNetwork as Share2, Quotes as Quote, Heart, PencilSimple as PenLine, X, MagnifyingGlass, FunnelSimple, CalendarBlank, Eye } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { InputGroup, InputGroupInput, InputGroupAddon } from '@/components/ui/input-group'
import { ScrollArea } from '@/components/ui/scroll-area'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Checkbox } from '@/components/ui/checkbox'
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '@/components/ui/accordion'
import CommunityShareDialog from '@/components/CommunityShareDialog'
import { canOfferCommunityShare } from '@/lib/communityRules'
import StoryComposer from '@/components/StoryComposer'
import { posterCategories, takePosterCategory, peekPosterCategory, peekPosterQuote } from '@/lib/poster'
import { researchQuotes, researchSource, researchCategoryIndex } from '@/lib/researchQuotes'
import { paginateStory, posterArchive } from '@/lib/posterPages'
import { posterArtwork, artworkUrl } from '@/lib/posterArtwork'
import { uploadedSolidarityTemplates } from '@/lib/uploadedSolidarity'

const modes = [{id:'research',label:'Words that resonate',icon:Quote},{id:'story',label:'Tell my story',icon:PenLine},{id:'solidarity',label:'Stand in solidarity',icon:Heart}]
const templates = [['testimony','Personal testimony'],['pattern','Break the pattern']]
const researchTemplates = [...templates, ['bordered-quote','Red border · Research quote']]
const slogans = [...uploadedSolidarityTemplates,['solidarity','I stand with you'],['rights','Our rights are not optional'],['jacky','We are Jacky.'],['patience','Do not mistake our patience for a lack of expectations.'],['loud','Let’s be loud and aggressive.'],['identity-white','Stop Asian Hate · White'],['identity-black','Stop Asian Hate · Black'],['silence','Silence Will Not Protect Us'],['boundaries','Asian men are not your punching bags. Asian women are not your fetishes.'],['justice-age','Old enough to kill, old enough to jail.'],['stand-together','I stand with you · Solidarity poster']]

export default function Report({ initialMode = 'research', initialStory = null }) {
  const [initialQuote] = useState(() => peekPosterQuote() || researchQuotes.find(q=>posterCategories[researchCategoryIndex(q.category)]===peekPosterCategory()) || null)
  useEffect(()=>{takePosterCategory()},[])
  const [mode,setMode] = useState(initialMode)
  const [quote,setQuote] = useState(initialQuote)
  const [category,setCategory] = useState(initialQuote?.category || 'all')
  const [quoteSearch,setQuoteSearch] = useState('')
  const [quotePickerOpen,setQuotePickerOpen] = useState(false)
  const [mobileView,setMobileView] = useState('edit')
  const mobilePreviewButton=useRef(null), mobileBackButton=useRef(null)
  const [draftQuote,setDraftQuote] = useState(initialQuote)
  const [page,setPage] = useState(0)
  const [story,setStory] = useState(initialStory?.story || ''), [storyTags,setStoryTags] = useState(initialStory?.categories || [])
  const [place,setPlace] = useState(initialStory?.place || ''), [date,setDate] = useState('')
  const [datePickerOpen,setDatePickerOpen] = useState(false)
  const [designs,setDesigns] = useState({research:'testimony',story:'testimony',solidarity:'solidarity'})
  const [signatures,setSignatures] = useState({research:'',story:initialStory?.signature || '',solidarity:''})
  const [backgrounds,setBackgrounds] = useState({research:true,story:true,solidarity:false})
  const posterImage = useRef(null)
  const [communityPoster,setCommunityPoster] = useState(null)
  const sharedPosters=useRef(new Set()), exportRequests=useRef(new Map()), exporting=useRef(false)
  const [status,setStatus] = useState(''), [busy,setBusy] = useState(false)
  const controls = useRef(null), storyInput=useRef(null), quoteButton=useRef(null), quotePanelTitle=useRef(null)
  const studio=useRef(null), layoutBefore=useRef(null), layoutAnimations=useRef([])
  function capturePreviewLayout() {
    layoutBefore.current = [...(studio.current?.querySelectorAll('.config-preview-surface,.config-preview>img,.config-actions,.config-page-navigation') || [])].map(element => ({element,rect:element.getBoundingClientRect()}))
  }
  useLayoutEffect(() => {
    const before=layoutBefore.current
    layoutBefore.current=null
    layoutAnimations.current.forEach(animation=>animation.cancel())
    layoutAnimations.current=[]
    if(!before || matchMedia('(max-width:700px), (prefers-reduced-motion: reduce)').matches)return
    for(const {element,rect} of before){
      if(!element.isConnected)continue
      const next=element.getBoundingClientRect()
      if(!next.width||!next.height)continue
      const animation=element.animate([
        {transformOrigin:'top left',transform:`translate(${rect.left-next.left}px,${rect.top-next.top}px) scale(${rect.width/next.width},${rect.height/next.height})`},
        {transformOrigin:'top left',transform:'translate(0,0) scale(1,1)'}
      ],{duration:240,easing:'cubic-bezier(.4,0,.2,1)'})
      layoutAnimations.current.push(animation)
    }
  },[quotePickerOpen])
  useEffect(()=>()=>layoutAnimations.current.forEach(animation=>animation.cancel()),[])
  const isResearch=mode==='research', isStory=mode==='story', isReady=mode==='solidarity'
  const design=designs[mode], light=backgrounds[mode], signature=signatures[mode]
  const activeQuote=quotePickerOpen?draftQuote:quote
  const text=isResearch?(activeQuote?.quote || ''):story
  const tags=isStory?storyTags:[]
  const hashtags=tags.map(t=>'#'+t.replace(/[^a-zA-Z0-9 ]/g,'').split(' ').map(w=>w[0].toUpperCase()+w.slice(1)).join('')).join(' ')
  const location=isStory?[place.trim(),date].filter(Boolean).join(' · '):''
  const selectedDate=date?parseISO(`${date}-01`):undefined
  const options={design,light,signature,shared:isResearch,attribution:isResearch?activeQuote:null,personalStory:isStory}
  const storyPages=useMemo(()=>paginateStory(story),[story])
  const pages=isStory?storyPages:[text]
  const pageIndex=isStory?Math.min(page,pages.length-1):0
  const svg=useMemo(()=>posterArtwork(pages[pageIndex] || (isResearch?'Choose a quote to begin.':'Your words belong here.'),hashtags,location,{...options,pageNumber:pageIndex+1,pageCount:pages.length}),[mode,design,light,signature,text,hashtags,location,activeQuote,pageIndex,pages.length])
  const previewUrl=useMemo(()=>artworkUrl(svg),[svg])
  const templateUrls=useMemo(()=>Object.fromEntries((isReady?slogans:isResearch?researchTemplates:templates).map(([value])=>[value,artworkUrl(posterArtwork((isStory?pages[pageIndex]:text) || 'Your words belong here.',hashtags,location,{...options,design:value,light:value==='identity-white'?true:value==='identity-black'?false:light}))])),[mode,signature,text,hashtags,location,light,activeQuote,pageIndex,pages.length])
  const multiple=pages.length>1
  function download(file) {
    const url=URL.createObjectURL(file),a=document.createElement('a');a.href=url;a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
  }
  function changeMode(next) {setMobileView('edit');if(quotePickerOpen)capturePreviewLayout();setQuotePickerOpen(false);setMode(next);setStatus('');controls.current?.scrollTo({top:0,behavior:'instant'})}
  async function save(share=false) {
    if(exporting.current)return
    if(isResearch&&!activeQuote){setStatus('Choose a quote before sharing.');quoteButton.current?.focus();return}
    if(isStory&&!story.trim()){setStatus('Add your story before sharing.');storyInput.current?.focus();return}
    exporting.current=true;setBusy(true);setStatus('')
    try {
      await document.fonts.ready
      const files=[]
      for (const [index,content] of pages.entries()) {
        const pageSvg=posterArtwork(content || 'Your words belong here.',hashtags,location,{...options,pageNumber:index+1,pageCount:pages.length})
        const image=new Image();image.src=artworkUrl(pageSvg);await image.decode()
        const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1350;canvas.getContext('2d').drawImage(image,0,0)
        const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
        if(!blob)throw new Error('export')
        files.push(new File([blob],multiple?`stop-asian-hate-${String(index+1).padStart(2,'0')}.png`:'stop-asian-hate-poster.png',{type:'image/png'}))
      }
      if(share&&navigator.canShare?.({files})){await navigator.share({files,title:'Stop Asian Hate'})}
      else {
        download(multiple?await posterArchive(files):files[0])
        setStatus(multiple?`${files.length} pages downloaded as a ZIP. Unzip to share the numbered images in order.`:share?'Poster downloaded. You can attach it to a social post.':'Poster downloaded.')
      }
      const fingerprint=JSON.stringify([mode,text,signature,location,hashtags,design,light])
      if(!initialStory&&canOfferCommunityShare(mode,share,text,signature)&&!sharedPosters.current.has(fingerprint)) {
        if(!exportRequests.current.has(fingerprint))exportRequests.current.set(fingerprint,crypto.randomUUID())
        setCommunityPoster({id:exportRequests.current.get(fingerprint),files,story:text.trim(),signature:signature.trim(),kind:isStory?'story':'quote',quoteReference:isResearch?activeQuote?.reference || '':'',design,light,location,hashtags,fingerprint})
      }
    }catch(error){if(error.name!=='AbortError')setStatus('Could not prepare the image. Please try again.')}finally{exporting.current=false;setBusy(false)}
  }
  function templateChoices(items) {return <RadioGroup value={design} onValueChange={value=>setDesigns(current=>({...current,[mode]:value}))} className="grid grid-cols-2 gap-3" aria-label={isReady?'Choose a message':'Template'}>{items.map(([value,label])=><Label key={value} htmlFor={`design-${value}`} className="template-card flex cursor-pointer flex-col items-start gap-3 rounded-lg border p-3 has-[[data-state=checked]]:border-foreground"><img className="h-28 w-full object-contain" alt="" width="1080" height="1350" src={templateUrls[value]}/><span className="template-card-label text-xs leading-4">{label}</span><RadioGroupItem className="sr-only" value={value} id={`design-${value}`}/></Label>)}</RadioGroup>}
  function showMobilePreview() {
    setMobileView('preview')
    requestAnimationFrame(()=>mobileBackButton.current?.focus({preventScroll:true}))
  }
  function editMobilePoster() {
    setMobileView('edit')
    requestAnimationFrame(()=>mobilePreviewButton.current?.focus({preventScroll:true}))
  }
  const filteredQuotes=researchQuotes.filter(item=>(category==='all'||item.category===category)&&[item.quote,item.reference,item.category].join(' ').toLocaleLowerCase().includes(quoteSearch.trim().toLocaleLowerCase()))
  function openQuotePicker() {capturePreviewLayout();setDraftQuote(quote);setCategory('all');setQuoteSearch('');setQuotePickerOpen(true)}
  function closeQuotePicker() {capturePreviewLayout();setQuotePickerOpen(false);requestAnimationFrame(()=>quoteButton.current?.focus({preventScroll:true}))}
  useEffect(()=>{if(quotePickerOpen)quotePanelTitle.current?.focus({preventScroll:true})},[quotePickerOpen])
  return <><Tabs ref={studio} data-mobile-view={mobileView} value={mode} onValueChange={changeMode} className={`poster-configurator gap-0 ${quotePickerOpen?'quote-library-open':''}`} aria-label="Poster studio">
    <div className="config-settings"><div className="config-mode-switch"><TabsList className="w-full h-10 p-1 rounded-xl bg-neutral-100 gap-1">{modes.map(({id,label,icon:Icon})=><TabsTrigger key={id} value={id} aria-label={label} title={label} className="config-mode-segment gap-2 px-3 rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm"><Icon size={16}/>{mode===id&&<span>{label}</span>}</TabsTrigger>)}</TabsList></div>
    <TabsContent value={mode} className="config-settings-content mt-0">
      <ScrollArea className="min-h-0 h-full"><div className="space-y-6 p-6" ref={controls}>
        {isResearch&&<div className="space-y-3"><div className="experience-heading"><Label>Experience</Label>{quote&&<Button variant="ghost" className="mobile-quote-edit" onClick={openQuotePicker} aria-label="Edit selected quote" aria-expanded={quotePickerOpen} aria-controls="quote-side-panel"><PenLine size={16}/>Edit</Button>}</div>
          {quote?<Button ref={quoteButton} variant="outline" className="selected-quote-card h-auto w-full whitespace-normal p-4 text-left justify-start font-normal" aria-label="Edit selected quote" aria-expanded={quotePickerOpen} aria-controls="quote-side-panel" onClick={openQuotePicker}><span className="block w-full min-w-0"><span className="selected-quote-excerpt block text-sm leading-relaxed">{quote.quote}</span><span className="block mt-4 text-xs text-muted-foreground">When Asian Voices Echo · {quote.reference} · p. {quote.page}</span><span className="selected-quote-edit text-xs"><PenLine className="size-3.5"/>Edit</span></span></Button>:<Button ref={quoteButton} variant="outline" className="w-full justify-between" aria-expanded={quotePickerOpen} aria-controls="quote-side-panel" onClick={openQuotePicker}><span>Choose a quote</span><ChevronRight className="size-4"/></Button>}

        </div>}
        {isStory&&<><div className="space-y-3"><Label className="poster-field-heading" htmlFor="poster-own-story">Your experience</Label><StoryComposer value={story} onChange={setStory} inputRef={storyInput}/></div>
          <Accordion type="multiple" className="poster-story-accordion"><AccordionItem value="types"><AccordionTrigger className="poster-field-heading">Types of racism <span className="ml-auto text-xs text-muted-foreground">{storyTags.length?`${storyTags.length} selected`:'Optional'}</span></AccordionTrigger><AccordionContent className="poster-story-details"><div className="space-y-4">{posterCategories.map((value,index)=><Label key={value} htmlFor={`story-tag-${index}`} className="flex items-start gap-3 text-sm font-normal"><Checkbox id={`story-tag-${index}`} checked={storyTags.includes(value)} onCheckedChange={checked=>setStoryTags(current=>checked?[...current,value]:current.filter(tag=>tag!==value))}/>{value}</Label>)}</div></AccordionContent></AccordionItem>
          <AccordionItem value="place"><AccordionTrigger className="poster-field-heading">Location and date <span className="ml-auto text-xs text-muted-foreground">Optional</span></AccordionTrigger><AccordionContent className="poster-story-details"><div className="poster-detail-fields"><div className="poster-detail-field"><Label htmlFor="poster-own-place">Location</Label><Input id="poster-own-place" maxLength={70} value={place} onChange={e=>setPlace(e.target.value)} placeholder="e.g. Amsterdam, Netherlands"/></div><div className="poster-detail-field"><Label htmlFor="poster-own-date">Date <span className="text-muted-foreground font-normal">(month and year)</span></Label><Popover open={datePickerOpen} onOpenChange={setDatePickerOpen}><PopoverTrigger asChild><Button id="poster-own-date" type="button" variant="outline" className="date-picker-trigger w-full justify-between font-normal" aria-label={selectedDate?`Date: ${format(selectedDate,'MMMM yyyy')}`:'Choose month and year'}><span>{selectedDate?format(selectedDate,'MMMM yyyy'):'Choose month and year'}</span><CalendarBlank size={18} aria-hidden="true"/></Button></PopoverTrigger><PopoverContent align="start" className="date-picker-popover w-auto p-0"><Calendar mode="single" selected={selectedDate} onSelect={picked=>{if(picked){setDate(format(picked,'yyyy-MM'));setDatePickerOpen(false)}}} captionLayout="dropdown" startMonth={new Date(1950,0,1)} endMonth={new Date(new Date().getFullYear(),11,1)} initialFocus/></PopoverContent></Popover></div></div></AccordionContent></AccordionItem></Accordion>
        </>}
        <div className="space-y-3"><Label className="poster-field-heading">{isReady?'Choose a message':'Template'}</Label>{templateChoices(isReady?slogans.filter(([value])=>!value.startsWith('identity-')||value===(light?'identity-white':'identity-black')):isResearch?researchTemplates:templates)}</div>
        {<div className="space-y-3"><Label>Background</Label><RadioGroup value={light?'white':'black'} onValueChange={value=>{setBackgrounds(current=>({...current,[mode]:value==='white'}));if(design.startsWith('identity-'))setDesigns(current=>({...current,[mode]:`identity-${value}`}))}} className="flex gap-6" aria-label="Background">{['white','black'].map(value=><Label htmlFor={`background-${value}`} key={value} className="flex gap-2 capitalize font-normal"><RadioGroupItem value={value} id={`background-${value}`}/>{value}</Label>)}</RadioGroup></div>}
        <div className="space-y-3"><Label htmlFor={`poster-signature-${mode}`}>Signature <span className="text-muted-foreground font-normal">(optional)</span></Label><Input id={`poster-signature-${mode}`} maxLength={40} value={signature} onChange={e=>setSignatures(current=>({...current,[mode]:e.target.value}))} placeholder="Your name or initials"/></div>
      </div></ScrollArea>
    </TabsContent></div>
      {quotePickerOpen&&<aside id="quote-side-panel" className="quote-side-panel" aria-labelledby="quote-side-title" onKeyDown={event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closeQuotePicker()}}}>
        <div className="quote-side-heading"><div><h2 id="quote-side-title" ref={quotePanelTitle} tabIndex={-1}>Accounts from Asian Voices Europe</h2><p className="text-xs text-muted-foreground mt-2">These personal accounts are quoted from When Asian Voices Echo (2024), based on a 2021 survey in Europe. Choose one you relate to.</p></div><Button variant="ghost" size="icon" aria-label="Close quote library" onClick={closeQuotePicker}><X/></Button></div>
        <div className="quote-library-toolbar">
          <div className="flex gap-2 items-center"><InputGroup className="bg-white"><InputGroupInput aria-label="Search research quotes" placeholder="Search quotes…" value={quoteSearch} onChange={event=>setQuoteSearch(event.target.value)}/><InputGroupAddon><MagnifyingGlass className="size-4" aria-hidden="true"/></InputGroupAddon></InputGroup>
          <Select value={category} onValueChange={setCategory}><SelectTrigger aria-label="Filter quotes by category" title="Filter by category" className={`size-9 shrink-0 justify-center p-0 [&>svg:last-child]:hidden ${category!=='all'?'bg-neutral-100 border-foreground':''}`}><FunnelSimple className="size-4" aria-hidden="true"/><span className="sr-only"><SelectValue/></span></SelectTrigger><SelectContent className="poster-select-menu"><SelectItem value="all">All experiences</SelectItem>{[...new Set(researchQuotes.map(item=>item.category))].map(value=><SelectItem key={value} value={value}>{value}</SelectItem>)}</SelectContent></Select></div>
          <div className="flex items-center justify-between gap-3 mt-3"><p className="text-xs text-muted-foreground" role="status">{filteredQuotes.length} {filteredQuotes.length===1?'quote':'quotes'}{category!=='all'?` · ${category}`:''}</p>{(category!=='all'||quoteSearch)&&<Button variant="ghost" size="sm" className="h-auto p-0 text-xs" onClick={()=>{setCategory('all');setQuoteSearch('')}}>Clear filters</Button>}</div>
        </div>
        <ScrollArea className="quote-library-results"><div className="quote-library-grid p-5 gap-4" role="group" aria-label="Choose a research quote">{filteredQuotes.map(item=><div key={item.reference} className={`quote-choice-card rounded-xl border p-4 flex flex-col gap-4 ${draftQuote?.reference===item.reference?'border-foreground':''}`}><Button variant="ghost" aria-pressed={draftQuote?.reference===item.reference} onClick={()=>setDraftQuote(item)} className="quote-choice-button h-auto w-full p-0 whitespace-normal text-left justify-start font-normal hover:bg-transparent"><span className="text-sm leading-relaxed">{item.quote}</span></Button><Button variant="link" asChild className="mt-auto h-auto p-0 justify-start whitespace-normal text-xs font-normal text-muted-foreground"><a href={`${researchSource}#page=${item.page}`} target="_blank" rel="noopener noreferrer">Anonymous respondent · {item.reference} · p. {item.page}</a></Button></div>)}{filteredQuotes.length===0&&<p className="text-sm text-muted-foreground py-6">No matching quotes. Try another word or category.</p>}</div></ScrollArea>

        <div className="quote-side-footer"><Button variant="ghost" onClick={closeQuotePicker}>Cancel</Button><Button disabled={!draftQuote} onClick={()=>{setQuote(draftQuote);closeQuotePicker()}}>Use this quote</Button></div>
      </aside>}
      <div className={`config-result ${multiple?'config-multipage':''}`}><div className="config-preview-surface" aria-hidden="true"/><div className="config-preview"><img ref={posterImage} draggable={false} src={previewUrl} width="1080" height="1350" alt={`Poster preview. ${isReady?(design==='rights'?'Our fear is real. Our anger is justified. Our rights are not optional.':slogans.find(([id])=>id===design)?.[1] || 'I stand with you.'):pages[pageIndex] || (isResearch?'Choose a quote to begin.':'Your words belong here.')}${signature?` Shared by ${signature}.`:''}`}/></div>{multiple&&<div className="config-page-navigation" role="group" aria-label="Poster pages"><Button variant="ghost" size="icon" aria-label="Previous poster page" disabled={pageIndex===0} onClick={()=>setPage(pageIndex-1)}><ChevronLeft/></Button><span className="text-xs" aria-live="polite">Page {pageIndex+1} of {pages.length}</span><Button variant="ghost" size="icon" aria-label="Next poster page" disabled={pageIndex===pages.length-1} onClick={()=>setPage(pageIndex+1)}><ChevronRight/></Button></div>}<div className="config-actions" role="group" aria-label="Export poster"><Button variant="ghost" size="icon" className="size-11" aria-label={multiple?"Download all poster pages":"Download poster"} title={multiple?"Download all pages (ZIP)":"Download poster"} disabled={busy} onClick={()=>save()}><Download/></Button><Button variant="ghost" size="icon" className="size-11" aria-label={busy?'Preparing poster':multiple?'Share all poster pages':'Share poster'} title={multiple?'Share all pages':'Share poster'} disabled={busy} onClick={()=>save(true)}><Share2/></Button></div><p role="status" className="config-export-status text-xs text-muted-foreground empty:hidden">{status}</p></div>
    <div className="mobile-studio-actions">
      {mobileView==='edit'?<Button ref={mobilePreviewButton} className="mobile-preview-button" onClick={showMobilePreview} disabled={(isResearch&&!quote)||(isStory&&!story.trim())}><Eye size={20}/>Preview poster</Button>:<>
        <Button ref={mobileBackButton} variant="ghost" onClick={editMobilePoster}><ChevronLeft size={20}/>Edit</Button>
        <div className="mobile-export-actions"><div className="mobile-download-row"><Button variant="outline" aria-label={multiple?'Share all poster pages':'Share poster'} disabled={busy} onClick={()=>save(true)}><Share2 size={20}/><span className="sr-only">Share</span></Button>
        <Button disabled={busy} onClick={()=>save()}><Download size={20}/>{busy?'Preparing…':multiple?'Download all':'Download'}</Button></div></div>
      </>}
    </div>
  </Tabs><CommunityShareDialog poster={communityPoster} onClose={()=>setCommunityPoster(null)} onShared={fingerprint=>sharedPosters.current.add(fingerprint)}/></>
}
