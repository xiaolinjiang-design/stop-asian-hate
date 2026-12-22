import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Header, Footer } from '@/components/Layout'
import CommunityGallery from '@/components/CommunityGallery'
import { readRouteHash } from '@/lib/routes'
import Story from '@/pages/Story'
import About from '@/pages/About'
import Sources from '@/pages/Sources'
import Methodology from '@/pages/Methodology'
import Privacy from '@/pages/Privacy'
import Terms from '@/pages/Terms'
import GetInvolved from '@/pages/GetInvolved'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'

const Report = lazy(()=>import('@/pages/Report'))
const LivingMap = lazy(() => import('@/components/LivingMap'))
const PageLoading = () => <p className="page-loading" role="status">Loading…</p>

const chapters = new Set(['lived', 'invisible', 'system', 'fragments', 'together', 'mission'])
const pages = { map: LivingMap, gallery: CommunityGallery, story: Story, about: About, involved: GetInvolved, sources: Sources, methodology: Methodology, privacy: Privacy, terms: Terms }
const titles = { map: 'Living map', gallery: 'Community gallery', story: 'Home', explore: 'Solidarity posters', report: 'Solidarity posters', about: 'About', involved: 'Get involved', sources: 'Research and sources', methodology: 'Methodology', privacy: 'Privacy Policy', terms: 'Terms of Use' }
const readHash = () => { const route=location.hash ? readRouteHash(location.hash) : 'map'; return ['report','explore'].includes(route)?'map':route }

export default function App() {
  const [hash, setHash] = useState(readHash), [progress, setProgress] = useState(0)
  const route = hash === 'report' ? 'story' : chapters.has(hash) ? 'story' : pages[hash] ? hash : 'story'
  const [posterOpen,setPosterOpen]=useState(false),[posterStory,setPosterStory]=useState(null)
  useEffect(()=>{const open=event=>{setPosterStory(event.detail);setPosterOpen(true)};window.addEventListener('create-story-poster',open);return()=>window.removeEventListener('create-story-poster',open)},[])
  const previousRoute = useRef(route), main = useRef(null)
  const Page = pages[route]
  function navigate(event, target) {
    event.preventDefault()
    if(target==='posters'){setPosterStory(null);setPosterOpen(true);return}
    if (location.hash !== `#${target}`) history.pushState(null, '', `#${target}`)
    setHash(target)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
  useEffect(() => {
    const handler = () => { if (location.hash === '#main') { main.current?.focus(); return } const next = readHash(); if (!chapters.has(next)) window.scrollTo({ top: 0, behavior: 'instant' }); setHash(next) }
    addEventListener('hashchange', handler)
    return () => removeEventListener('hashchange', handler)
  }, [])
  useEffect(() => {
    document.title = `${titles[route]} — Stop Asian Hate`
    const changed = previousRoute.current !== route
    if (chapters.has(hash)) requestAnimationFrame(() => document.getElementById(hash)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }))
    else {
      window.scrollTo({ top: 0, behavior: 'instant' })
      if (changed) { const h = main.current?.querySelector('h1'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }) } }
    }
    previousRoute.current = route
  }, [hash, route])
  useEffect(() => {
    const update = () => { const height = document.documentElement.scrollHeight - innerHeight; setProgress(route === 'story' && height > 0 ? 100 * scrollY / height : 0) }
    update(); addEventListener('scroll', update, { passive: true }); addEventListener('resize', update)
    return () => { removeEventListener('scroll', update); removeEventListener('resize', update) }
  }, [route])
  return <><a className="skip" href="#main">Skip to content</a><Header route={route} onNavigate={navigate} /><main id="main" data-page={route} ref={main} tabIndex={-1}><Suspense fallback={<PageLoading />}><Page /></Suspense></main>{route !== 'map' && <Footer onNavigate={navigate} />}<Dialog open={posterOpen} onOpenChange={setPosterOpen}><DialogContent mobileSheet className="poster-dialog border-0 p-0 gap-0 overflow-hidden sm:max-w-[1200px]"><DialogHeader className="px-6 py-5 pr-14 text-left"><DialogTitle>Poster Studio</DialogTitle><DialogDescription>Choose a ready-made message or write your own, then pick a template.</DialogDescription></DialogHeader><Suspense fallback={<PageLoading/>}><Report key={posterStory?.id||'solidarity'} initialMode={posterStory?'story':'solidarity'} initialStory={posterStory} solidarityOnly={!posterStory}/></Suspense></DialogContent></Dialog><div className="reading-progress" style={{ width: `${progress}%` }} aria-hidden="true" /></>
}
