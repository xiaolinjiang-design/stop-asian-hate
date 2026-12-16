import { setPosterCategory, posterCategories } from '@/lib/poster'
import { useEffect, useRef, useState } from 'react'

import { researchSource as source, researchQuotes as voices, researchCategoryIndex } from '@/lib/researchQuotes'

export default function ResearchVoices() {
  const displayed = voices
  const root = useRef(null)
  const [active, setActive] = useState(0)
  const categoryLinks = displayed.map((voice, index) => ({ ...voice, index })).filter((voice, index, all) => all.findIndex(v => v.category === voice.category) === index)
  useEffect(() => {
    let frame
    const update = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const transition = root.current?.querySelector('.voices-transition')
        if (transition) {
          const progress = Math.max(0, Math.min(1, -transition.getBoundingClientRect().top / (window.innerHeight * .8)))
          transition.style.setProperty('--transition-dim', `${1 - progress * .55}`)
          transition.style.setProperty('--transition-blur', `${progress * 8}px`)
        }
        const items = [...root.current.querySelectorAll('[data-voice]')]
        const center = window.innerHeight * .5
        let nearest = 0, distance = Infinity
        items.forEach((item, i) => {
          const rect = item.getBoundingClientRect()
          const d = Math.abs(rect.top + rect.height / 2 - center)
          if (d < distance) { nearest = i; distance = d }
        })
        setActive(nearest)
      })
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', update); window.removeEventListener('resize', update) }
  }, [])
  return <section id="voices" className="research-voices" ref={root} aria-labelledby="voices-title">
    <header className="voices-transition"><h2 id="voices-title">We remember the lives lost.<br />We also need to listen to people living with racism.</h2><button type="button" className="voices-next" aria-label="Continue to the personal accounts" onClick={() => document.getElementById('research-voice-0')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' })}><span>Everyday racism, in their words.</span><svg width="16" height="20" viewBox="0 0 24 32" fill="none" aria-hidden="true"><path d="M12 2v26M3 19l9 9 9-9" stroke="currentColor" strokeWidth="1.5" /></svg></button></header>
    <div className="voices-layout"><div className="voices-quotes">{displayed.map((voice, i) => <figure id={`research-voice-${i}`} data-voice key={voice.reference} className={`voice-quote ${active === i ? 'is-focused' : ''}`}><p className="voice-mobile-category">{voice.category}</p>{voice.quote ? <blockquote>{voice.quote}</blockquote> : <p className="voice-summary">{voice.summary}</p>}<figcaption>{voice.quote ? 'Anonymous survey respondent' : 'Research summary, not a direct quote'} · {voice.reference}<br /><a href={`${source}#page=${voice.page}`} target="_blank" rel="noopener noreferrer">Asian Voices Europe, 2024 · p. {voice.page}</a></figcaption><a className="voice-participate" href="#report" onClick={()=>setPosterCategory(posterCategories[researchCategoryIndex(voice.category)], voice)}>This happened to me too</a></figure>)}</div>
    <nav className="voices-categories" aria-label="Experiences in the research">{categoryLinks.map((voice, i) => <a key={voice.category} href={`#research-voice-${voice.index}`} onClick={event => { event.preventDefault(); event.stopPropagation(); document.getElementById(`research-voice-${voice.index}`).scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'center' }) }} aria-current={displayed[Math.min(active,displayed.length-1)].category === voice.category ? 'location' : undefined}><span aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>{voice.category}</a>)}</nav></div>

  </section>
}
