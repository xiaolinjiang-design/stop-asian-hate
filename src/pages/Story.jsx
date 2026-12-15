import { useEffect, useRef } from 'react'
import { ScrollHero } from '@/components/ScrollHero'
import ResearchVoices from '@/components/ResearchVoices'
import { cardEvidence } from '@/lib/cardEvidence'
import { assetUrl } from '@/lib/assets'

const chapters = [
  { id: 'lived', label: 'Public awareness', title: 'Anti-Asian racism is too often overlooked.', copy: 'Everyday discrimination deserves to be recognised and taken seriously.', image: 'lens', alt: 'A monumental lens reveals an overlooked layer of everyday life.' },
  { id: 'invisible', label: 'Underreporting', title: 'Too many experiences never enter the record.', copy: 'When experiences go unheard, silence can be mistaken for safety.', image: 'hidden', alt: 'A green surface conceals people underneath.' },
  { id: 'system', label: 'Finding help', title: 'After discrimination, finding help can be hard.', copy: 'People need clear routes to support and organisations that understand their experiences.', image: 'bridge', alt: 'People build a bridge between separated structures.' },
  { id: 'fragments', label: 'Media visibility', title: 'Every experience deserves to be seen.', copy: 'Public attention matters. Media can make space for experiences that are too often overlooked.', image: 'classification', alt: 'Different experiences pass through a classification structure.' },
  { id: 'together', label: 'Community efforts', title: 'Connect community knowledge and resources.', copy: 'Connecting community knowledge, resources and reports can help us see and respond together.', image: 'fragments', alt: 'Separate platforms hold disconnected pieces of evidence.' },
  { id: 'mission', label: 'Speak up', title: 'BE LOUD. DEMAND BETTER.', copy: 'Our fear is real. Our anger is justified. Our rights are not optional. Share what happened. Challenge the excuses. Demand that the media and policymakers take anti-Asian racism seriously.', image: 'puzzle', alt: 'People bring a missing piece into a larger puzzle.' },
]

export default function Story() {
  const response = useRef(null)
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    const update = () => {
      frame = 0
      const element = response.current
      if (!element) return
      const progress = media.matches ? 0 : Math.max(0, Math.min(1, -element.getBoundingClientRect().top / (innerHeight * .65)))
      element.style.setProperty('--response-blur', `${progress * 28}px`)
      element.style.setProperty('--response-opacity', `${1 - progress * .65}`)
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
  return <div id="story" className="page story-film">
    <ScrollHero />
    <ResearchVoices />
    <section ref={response} className="response-transition" aria-labelledby="response-transition-title"><h2 id="response-transition-title">These experiences deserve more than recognition.<br />They deserve a response.</h2></section>
    <div className="story-card-stack" aria-label="Why anti-Asian racism needs attention">
      {chapters.map((chapter, index) => <section id={chapter.id} key={chapter.id} className={`story-stack-card stack-tone-${index % 3}`} style={{ '--card-index': index }} aria-labelledby={`${chapter.id}-title`}>
        <div className="stack-card-label"><span>{String(index + 1).padStart(2, '0')}</span><p>{chapter.label}</p></div>
        <div className="stack-card-content"><div className="stack-card-copy"><h2 id={`${chapter.id}-title`}>{chapter.title}</h2><p>{chapter.copy}</p>{index < 5 && <div className="stack-card-evidence"><p>{cardEvidence[index].label}</p>{cardEvidence[index].note && <p className="evidence-note">{cardEvidence[index].note}</p>}<a href={cardEvidence[index].url} target={index === 5 ? undefined : '_blank'} rel={index === 5 ? undefined : 'noopener noreferrer'}>{cardEvidence[index].source}</a></div>}{index === 5 && <a className="stack-action stack-action-outline" href="#report">Make your voice heard</a>}</div><img src={assetUrl(`${chapter.image}.jpg`)} alt={chapter.alt} loading="lazy" width="1536" height="1024" /></div>
</section>)}
    </div>
  </div>
}
