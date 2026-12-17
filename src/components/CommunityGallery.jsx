import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { researchQuotes, researchSource } from '@/lib/researchQuotes'
import { getCachedCommunityPosters, loadCommunityPosters } from '@/lib/community'

function PosterPreview({ src, eager }) {
  const [state, setState] = useState('loading')
  return <span className="community-poster-preview" data-state={state}>
    <img src={src} width="1080" height="1350" alt="" loading={eager ? 'eager' : 'lazy'} decoding="async" onLoad={() => setState('ready')} onError={() => setState('error')} />
    {state === 'error' && <span className="community-preview-error">Preview unavailable</span>}
  </span>
}

export default function CommunityGallery() {
  const [initialPage] = useState(()=>getCachedCommunityPosters())
  const [kind,setKind] = useState('all')
  const [posters, setPosters] = useState(initialPage?.posters || [])
  const [hasMore, setHasMore] = useState(initialPage?.hasMore || false)
  const [loading, setLoading] = useState(!initialPage)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState(null)
  const request = useRef(0)

  async function load(offset = 0) {
    const id = ++request.current
    const cached = getCachedCommunityPosters(offset,kind)
    setLoading(!cached); setError('')
    try {
      const result = await loadCommunityPosters(offset, kind)
      if (id !== request.current) return
      setPosters(previous => offset ? [...new Map([...previous, ...result.posters].map(p => [p.id, p])).values()] : result.posters)
      setHasMore(result.hasMore)
    } catch (failure) { if (id === request.current) setError(failure.message) }
    finally { if (id === request.current) setLoading(false) }
  }

  useEffect(() => {
    const cached = getCachedCommunityPosters(0,kind)
    setPosters(cached?.posters || []);setHasMore(cached?.hasMore || false);setSelected(null);load()
    const refresh = () => load()
    window.addEventListener('community-posters-updated', refresh)
    return () => { request.current++; window.removeEventListener('community-posters-updated', refresh) }
  }, [kind])

  return <section id="community-gallery" className="page community-gallery" aria-labelledby="community-gallery-title" tabIndex={-1}>
    <p className="eyebrow">Shared by the community</p>
    <h1 id="community-gallery-title">Our voices, together.</h1>
    <div className="community-filters" role="group" aria-label="Filter community posters">{[['all','All posters'],['story','Personal stories'],['quote','Quotes that resonate']].map(([value,label])=><button type="button" key={value} aria-pressed={kind===value} onClick={()=>setKind(value)}>{label}</button>)}</div>
    <div className="community-gallery-grid" aria-busy={loading}>{posters.map((poster, index) => <button type="button" className="community-poster-card" key={poster.id} onClick={() => setSelected(poster)} aria-label={`Read ${poster.kind === 'quote' ? 'a quote' : 'a story'}${poster.signature ? ` shared by ${poster.signature}` : ' shared anonymously'}${poster.images.length > 1 ? `, ${poster.images.length} pages` : ''}`}>
      <PosterPreview key={poster.images[0]} src={poster.images[0]} eager={index < 4} />

    </button>)}{loading && <div className="community-poster-skeleton" aria-hidden="true" />}</div>
    {loading && <p className="sr-only" role="status">Loading community posters…</p>}
    {error && <div className="community-gallery-feedback"><p role="alert">{error}</p><Button variant="outline" onClick={() => load(posters.length)} disabled={loading}>Try again</Button></div>}
    {!loading && !error && !posters.length && <div className="community-gallery-empty"><p>Be the first to share. Share your experience to help build a living map of what Asian communities face, and make these experiences harder to ignore.</p><Button asChild variant="outline"><a href="#report" data-poster-mode="story">Share my story</a></Button></div>}
    {hasMore && !error && <Button variant="outline" disabled={loading} onClick={() => load(posters.length)}>More posters</Button>}
    <Dialog open={Boolean(selected)} onOpenChange={open => { if (!open) setSelected(null) }}><DialogContent className="community-story-dialog">
      <DialogTitle>{selected?.signature ? `Shared by ${selected.signature}` : 'Shared anonymously'}</DialogTitle>
      <DialogDescription>{selected?.kind === 'quote' ? `A research quote shared with ${selected.contribution_count} ${selected.contribution_count===1?'signature':'signatures'}. The first shared poster is shown.` : 'A personal experience shared with the community.'}</DialogDescription>
      <div className="community-story-pages">{selected?.images.map((image, index) => <img key={image} src={image} width="1080" height="1350" alt={`Story poster, page ${index + 1} of ${selected.images.length}`} loading="lazy" />)}</div>
      <details className="community-story-transcript"><summary>Read the poster as text</summary><p>{selected?.story}</p>{selected?.kind === 'quote' && <p>Anonymous respondent · {selected.quote_reference}<br/><a href={`${researchSource}#page=${researchQuotes.find(quote=>quote.reference===selected.quote_reference)?.page || 1}`} target="_blank" rel="noopener noreferrer">When Asian Voices Echo · Asian Voices Europe, 2024</a></p>}</details>
    </DialogContent></Dialog>
  </section>
}
