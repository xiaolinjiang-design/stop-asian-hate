import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Header, Footer } from '@/components/Layout'
import CommunityGallery from '@/components/CommunityGallery'
import { readRouteHash } from '@/lib/routes'
import Story from '@/pages/Story'
import About from '@/pages/About'
import Sources from '@/pages/Sources'
import Methodology from '@/pages/Methodology'
import Privacy from '@/pages/Privacy'
import GetInvolved from '@/pages/GetInvolved'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'

const LivingMap = lazy(() => import('@/components/LivingMap'))
const Report = lazy(() => import('@/pages/Report'))
const PageLoading = () => <p className="page-loading" role="status">Loading…</p>

const chapters = new Set(['lived', 'invisible', 'system', 'fragments', 'together', 'mission'])
const pages = { map: LivingMap, gallery: CommunityGallery, story: Story, explore: Report, report: Report, about: About, involved: GetInvolved, sources: Sources, methodology: Methodology, privacy: Privacy }
const titles = { map: 'Living map', gallery: 'Community gallery', story: 'Home', explore: 'Create a poster', report: 'Create a poster', about: 'About', involved: 'Get involved', sources: 'Research and sources', methodology: 'Methodology', privacy: 'Privacy' }
const readHash = () => readRouteHash(location.hash)

export default function App() {
  const [hash, setHash] = useState(readHash), [progress, setProgress] = useState(0)
  const route = hash === 'report' ? 'story' : chapters.has(hash) ? 'story' : pages[hash] ? hash : 'story'
  const [posterMode, setPosterMode] = useState('research')
  const [posterStory, setPosterStory] = useState(null)
  const [posterOpen, setPosterOpen] = useState(() => readHash() === 'report')
  const previousRoute = useRef(route), main = useRef(null)
  const Page = pages[route]
  function navigate(event, target) {
    event.preventDefault()
    if (target === 'report') { setPosterStory(null); setPosterOpen(true); return }
    if (location.hash !== `#${target}`) history.pushState(null, '', `#${target}`)
    setHash(target)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
  useEffect(() => {
    const openPoster = event => {
      const link = event.target.closest?.('a[href="#report"]')
      if (link && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) { event.preventDefault(); setPosterStory(null); setPosterMode(link.dataset.posterMode || 'research'); setPosterOpen(true) }
    }
    const openStoryPoster = event => { setPosterStory(event.detail); setPosterMode('story'); setPosterOpen(true) }
    window.addEventListener('create-story-poster', openStoryPoster)
    const openGallery = () => { setPosterOpen(false); history.pushState(null, '', '#gallery'); setHash('gallery') }
    window.addEventListener('open-community-gallery', openGallery)
    document.addEventListener('click', openPoster)
    return () => { window.removeEventListener('create-story-poster', openStoryPoster); document.removeEventListener('click', openPoster); window.removeEventListener('open-community-gallery', openGallery) }
  }, [])
  useEffect(() => {
    const handler = () => { if (location.hash === '#main') { main.current?.focus(); return } const next = readHash(); if (next === 'report') { setPosterOpen(true); history.replaceState(null, '', `#${previousRoute.current}`); return } if (!chapters.has(next)) window.scrollTo({ top: 0, behavior: 'instant' }); setHash(next) }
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
  return <><a className="skip" href="#main">Skip to content</a><Header route={route} onNavigate={navigate} /><main id="main" data-page={route} ref={main} tabIndex={-1}><Suspense fallback={<PageLoading />}><Page /></Suspense></main>{route !== 'map' && <Footer onNavigate={navigate} />}<Dialog open={posterOpen} onOpenChange={setPosterOpen}><DialogContent mobileSheet className="poster-dialog border-0 p-0 gap-0 overflow-hidden sm:max-w-[1200px]" aria-describedby="poster-dialog-description"><DialogHeader className="px-6 py-5 pr-14 text-left"><DialogTitle className="text-xl font-medium tracking-tight">Make your voice heard. Create a poster.</DialogTitle><DialogDescription id="poster-dialog-description" className="poster-introduction">Choose a quote you relate to, share your own experience, or show solidarity. Customize your poster, then download or share it.</DialogDescription></DialogHeader><Suspense fallback={<PageLoading />}><Report initialMode={posterMode} initialStory={posterStory} /></Suspense></DialogContent></Dialog><div className="reading-progress" style={{ width: `${progress}%` }} aria-hidden="true" /></>
}
