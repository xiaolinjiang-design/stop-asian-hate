import { useEffect, useRef, useState } from 'react'
import CampaignLogo from '@/components/CampaignLogo'
import { Menu, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'

const navigation = [['story', 'Home'], ['about', 'About'], ['involved', 'Get involved'], ['posters', 'Poster Studio'], ['map', 'Share my story']]

export function Header({ route, onNavigate }) {
  const [open, setOpen] = useState(false)
  const [glass, setGlass] = useState(route !== 'story')
  const [scrolled, setScrolled] = useState(() => window.scrollY > 24)
  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      setScrolled(window.scrollY > 24)
      const hero = document.querySelector('.memorial-hero')
      setGlass(route !== 'story' || !hero || hero.getBoundingClientRect().bottom <= 104)
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update) }
    update()
    addEventListener('scroll', schedule, { passive: true })
    addEventListener('resize', schedule)
    return () => { removeEventListener('scroll', schedule); removeEventListener('resize', schedule); cancelAnimationFrame(frame) }
  }, [route])
  return <header className={`header${route === 'story' ? ' header-over-hero' : ''}${route === 'involved' ? ' header-on-dark-page' : ''}${route === 'map' ? ' header-on-map' : ''}${glass ? ' header-glass' : ''}${scrolled ? ' header-scrolled' : ''}`}>

    {route === 'map' ? <div className="map-navigation-group map-glass"><a className="brand" href="#story" aria-label="Stop Asian Hate home" onClick={e=>{setOpen(false);onNavigate(e,'story')}}><CampaignLogo/></a><Separator orientation="vertical" className="map-navigation-separator"/><div id="map-search-slot" className="map-header-search-slot"/></div> : <a className="brand" href="#story" aria-label="Stop Asian Hate home" onClick={e=>{setOpen(false);onNavigate(e,'story')}}><CampaignLogo/></a>}
    {route === 'map' ? <div className="map-header-actions"><Button variant="ghost" className="menu-toggle" aria-label="Menu" aria-expanded={open} aria-controls="nav" onClick={()=>setOpen(value=>!value)}>{open?<X size={16}/>:<Menu size={16}/>}</Button></div> : <Button variant="ghost" className="menu-toggle" aria-expanded={open} aria-controls="nav" onClick={() => setOpen(v => !v)}>Menu {open ? <X size={16} /> : <Menu size={16} />}</Button>}
    <nav id="nav" aria-label="Main navigation" className={open ? 'open' : ''} onKeyDown={e => { if (e.key === 'Escape') setOpen(false) }}>
      {navigation.map(([id, label]) => id === 'map' ? <Button key={id} asChild variant="outline" className="nav-report"><a href={`#${id}`} aria-current={route === id ? 'page' : undefined} onClick={e => { setOpen(false); onNavigate(e, id) }}>{label}</a></Button> : <a key={id} href={`#${id}`} aria-current={route === id ? 'page' : undefined} onClick={e => { setOpen(false); onNavigate(e, id) }}>{label}</a>)}
    </nav>
  </header>
}

export function Footer({ onNavigate }) {
  const figures = useRef(null)
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    const update = () => {
      frame = 0
      const element = figures.current
      if (!element) return
      const rect = element.getBoundingClientRect()
      const distance = Math.min(innerHeight * .45, rect.height + 64)
      const progress = media.matches ? 1 : Math.max(0, Math.min(1, (innerHeight - rect.top) / distance))
      element.style.setProperty('--footer-figures-offset', `${(1 - progress) * 105}%`)
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update) }
    update()
    addEventListener('scroll', schedule, { passive: true })
    addEventListener('resize', schedule)
    media.addEventListener('change', schedule)
    return () => {
      cancelAnimationFrame(frame)
      removeEventListener('scroll', schedule)
      removeEventListener('resize', schedule)
      media.removeEventListener('change', schedule)
    }
  }, [])
  return <footer><a className="footer-brand" aria-label="Stop Asian Hate home" href="#story" onClick={e => onNavigate(e, 'story')}><CampaignLogo /><span>Everyone deserves to make it home safely.</span></a><div>{[['about', 'About'], ['map', 'Map'], ['involved', 'Get involved'], ['sources', 'Research and sources'], ['terms', 'Terms of Use'], ['privacy', 'Privacy Policy']].map(([id, label]) => <a key={id} href={`#${id}`} onClick={e => onNavigate(e, id)}>{label}</a>)}</div><nav className="footer-resources" aria-labelledby="footer-resources-title"><h2 id="footer-resources-title">Resources</h2><a href="https://stopaapihate.org/" target="_blank" rel="noopener noreferrer">Stop AAPI Hate</a><a href="https://www.asianvoiceseurope.org/" target="_blank" rel="noopener noreferrer">Asian Voices Europe</a><a href="https://github.com/elaine-luuu/Justice-for-Jacky-Liang" target="_blank" rel="noopener noreferrer">Justice for Jacky Liang</a><a href="https://hayami1-tech.github.io/justice-for-jacky-toolkit/" target="_blank" rel="noopener noreferrer">Global solidarity march toolkit</a><a href="https://floater-field-guide.azure-frost-9852.chatgpt.site" target="_blank" rel="noopener noreferrer">Rally volunteer field guide: media and participant support</a></nav><div className="footer-bottom"><div ref={figures} className="footer-figures" aria-hidden="true"><div className="footer-figures-row">{Array.from({ length: 24 }, (_, index) => <span key={index}/>)}</div></div><p className="footer-disclaimer">An independent, non-commercial project. Website and content created by <a href="https://www.instagram.com/xiaolinn.j/" target="_blank" rel="noopener noreferrer">@xiaolinn.j</a>; visual identity by <a href="https://www.instagram.com/siyii_iiyis?lqvp=MWEwcm8wd2dobjVhZw==" target="_blank" rel="noopener noreferrer">@siyii_iiyis</a>. This project is not affiliated with the organisations cited on this site.</p></div></footer>
}
