import { useEffect, useRef, useState } from 'react'
import { assetUrl } from '@/lib/assets'
import { memorials } from '@/lib/memorial'
import { mobileMemorialPhase } from '@/lib/memorialMotion'

export function ScrollHero() {
  const section = useRef(null)
  const introduction = useRef(null)
  const poster = useRef(null)
  const [introduced, setIntroduced] = useState(false)
  const visibleMemorials = memorials
  const [active, setActive] = useState(0)
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [mobile, setMobile] = useState(() => matchMedia('(max-width: 700px)').matches)
  const flow = reduced
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const change = () => setReduced(media.matches)
    media.addEventListener('change', change)
    return () => media.removeEventListener('change', change)
  }, [])
  useEffect(() => {
    const media = matchMedia('(max-width: 700px)')
    const change = () => setMobile(media.matches)
    media.addEventListener('change', change)
    return () => media.removeEventListener('change', change)
  }, [])
  useEffect(() => {
    const root = document.documentElement
    const intro = introduction.current
    const logo = document.querySelector('.header .brand svg')
    const navigation = document.querySelector('.header nav')
    const menu = document.querySelector('.header .menu-toggle')
    if (flow) {
      intro.style.opacity = ''
      intro.style.transform = ''
      for (const name of ['--opening-logo-x', '--opening-logo-y', '--opening-logo-scale']) root.style.removeProperty(name)
      root.style.setProperty('--opening-nav-opacity', '1')
      if (navigation) navigation.inert = false
      if (menu) menu.inert = false
      return () => root.style.removeProperty('--opening-nav-opacity')
    }
    let frame = 0
    let disposed = false
    let renderedDistance = Math.max(0, -section.current.getBoundingClientRect().top)
    let previousTime = 0
    let target
    const clamp = value => Math.max(0, Math.min(1, value))
    const smooth = value => value * value * (3 - 2 * value)
    const measure = () => {
      intro.style.transform = ''
      const personTop = intro.offsetTop + intro.offsetHeight + 24
      section.current.style.setProperty('--memorial-mobile-person-top', `${personTop}px`)
      poster.current.style.transform = ''
      poster.current.style.setProperty('--opening-copy-height', `${poster.current.offsetHeight}px`)
      root.style.setProperty('--opening-logo-x', '0px')
      root.style.setProperty('--opening-logo-y', '0px')
      root.style.setProperty('--opening-logo-scale', '1')
      const viewportHeight = mobile ? Math.min(innerHeight, window.visualViewport?.height || innerHeight) : innerHeight
      section.current.style.setProperty('--memorial-viewport-height', `${viewportHeight}px`)
      const footnote = section.current.querySelector('.memorial-footnote')
      const footerSpace = footnote.offsetHeight + (parseFloat(getComputedStyle(footnote).bottom) || 0) + 24
      const people = [...section.current.querySelectorAll('.memorial-person')]
      if (mobile) {
        section.current.style.removeProperty('--memorial-mobile-portrait-height')
        const portraitHeight = people[0].querySelector('.memorial-portrait').offsetHeight
        const biographyHeight = Math.max(...people.map(person => person.offsetHeight - person.querySelector('.memorial-portrait').offsetHeight))
        const available = viewportHeight - footerSpace - 104 - biographyHeight
        section.current.style.setProperty('--memorial-mobile-portrait-height', `${Math.min(portraitHeight, Math.max(80, available))}px`)
      }
      const personHeight = Math.max(...people.map(person => person.offsetHeight))
      const centeredTop = Math.max(104, 104 + (viewportHeight - footerSpace - 104 - personHeight) / 2)
      const mobileShift = mobile ? Math.max(0, personTop - centeredTop) : 0
      const logoBox = logo?.getBoundingClientRect()
      target = { logoBox, baseY: mobile ? 0 : 64, viewportHeight, mobileShift, introExit: personTop + 24 }
    }
    const update = (time = performance.now()) => {
      frame = 0
      const desiredDistance = Math.max(0, -section.current.getBoundingClientRect().top)
      const elapsed = Math.min(64, previousTime ? time - previousTime : 16)
      previousTime = time
      renderedDistance += (desiredDistance - renderedDistance) * (reduced ? 1 : 1 - Math.exp(-elapsed / 85))
      if (Math.abs(desiredDistance - renderedDistance) < .1) renderedDistance = desiredDistance
      if (Math.abs(desiredDistance - renderedDistance) > innerHeight * 2) renderedDistance = desiredDistance
      const distance = renderedDistance
      const { logoBox, baseY, viewportHeight, mobileShift, introExit } = target
      const openingTravel = reduced ? 0 : viewportHeight * 1.2
      const phase = mobile ? mobileMemorialPhase(distance, viewportHeight, openingTravel) : { liftProgress: 0, portraitStart: openingTravel }
      const contentShift = mobileShift * phase.liftProgress
      section.current.style.setProperty('--memorial-mobile-content-y', `${-contentShift}px`)
      const progress = reduced ? 1 : smooth(clamp(distance / openingTravel))
      const reveal = reduced ? 1 : smooth(clamp((progress - .4) / .6))
      intro.style.transform = `translate3d(0,${baseY + 20 * (1 - progress) - introExit * phase.liftProgress}px,0)`
      if (!reduced && logoBox) {
        const logoWidth = Math.min(innerWidth * (innerWidth <= 700 ? .72 : .48), innerHeight * (innerHeight < 600 ? .5 : .64), 640)
        const logoTop = innerHeight * .44 - logoWidth * (59.42 / 90.93) / 2
        root.style.setProperty('--opening-logo-x', `${((innerWidth - logoWidth) / 2 - logoBox.left) * (1 - progress)}px`)
        root.style.setProperty('--opening-logo-y', `${(logoTop - logoBox.top) * (1 - progress)}px`)
        root.style.setProperty('--opening-logo-scale', `${1 + (logoWidth / logoBox.width - 1) * (1 - progress)}`)
      }
      const handoff = reduced ? 1 : smooth(clamp((progress - .4) / .5))
      intro.style.opacity = handoff * (1 - phase.liftProgress)
      poster.current.style.opacity = reduced ? 0 : 1 - smooth(clamp((progress - .08) / .48))
      poster.current.style.transform = `translate3d(${-32 * progress}px,${-24 * progress}px,0) scale(${1 - .025 * progress})`
      section.current.style.setProperty('--opening-pattern-opacity', 1 - smooth(clamp(progress / .65)))
      section.current.style.setProperty('--opening-pattern-y', `${innerHeight * smooth(clamp(progress / .65))}px`)
      const stage = section.current.querySelector('.memorial-stage')
      const exit = reduced ? 1 : clamp(section.current.getBoundingClientRect().bottom / stage.offsetHeight)
      section.current.style.setProperty('--hero-exit-opacity', smooth(clamp((exit - .35) / .65)))
      section.current.style.setProperty('--portraits-reveal', reveal)
      section.current.style.setProperty('--portraits-enter-y', `${24 * (1 - reveal)}px`)
      root.style.setProperty('--opening-nav-opacity', reveal)
      const ready = progress >= .99
      if (navigation) navigation.inert = !ready
      if (menu) menu.inert = !ready
      setIntroduced(ready)
      const portraitStart = phase.portraitStart
      const travel = Math.max(1, section.current.offsetHeight - viewportHeight - portraitStart)
      const portraitProgress = Math.min(.999, clamp((distance - portraitStart) / travel))
      setActive(mobile ? distance < portraitStart ? 0 : 1 + Math.floor(portraitProgress * (visibleMemorials.length - 1)) : Math.floor(portraitProgress * visibleMemorials.length))
      if (renderedDistance !== desiredDistance) frame = requestAnimationFrame(update)
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update) }
    const resize = () => { measure(); schedule() }
    measure(); update()
    document.fonts.ready.then(() => { if (!disposed) resize() })
    addEventListener('scroll', schedule, { passive: true })
    addEventListener('resize', resize)
    window.visualViewport?.addEventListener('resize', resize)
    return () => {
      disposed = true
      removeEventListener('scroll', schedule); removeEventListener('resize', resize); window.visualViewport?.removeEventListener('resize', resize); cancelAnimationFrame(frame)
      for (const name of ['--opening-logo-x', '--opening-logo-y', '--opening-logo-scale', '--opening-nav-opacity', '--opening-pattern-y']) root.style.removeProperty(name)
      if (navigation) navigation.inert = false
      if (menu) menu.inert = false
      intro.style.transform = ''
    }
  }, [reduced, flow, mobile])

  function continueToAccounts() {
    const next = document.getElementById('voices')
    if (!next) return
    const end = scrollY + next.getBoundingClientRect().top
    if (flow) window.scrollTo({ top: end, behavior: reduced ? 'instant' : 'smooth' })
    else {
      const stage = section.current.querySelector('.memorial-stage')
      window.scrollTo({ top: end - stage.offsetHeight, behavior: 'instant' })
      requestAnimationFrame(() => requestAnimationFrame(() => window.scrollTo({ top: end, behavior: 'smooth' })))
    }
    const heading = document.getElementById('voices-title')
    heading?.setAttribute('tabindex', '-1')
    heading?.focus({ preventScroll: true })
  }

  return <section style={{ height: flow ? 'auto' : `${visibleMemorials.length * 75 + 160}svh` }} className={`memorial-hero${flow ? ' memorial-reduced' : ''}${mobile ? ' memorial-mobile' : ''}`} ref={section} aria-label="In remembrance">
    <div className="memorial-stage">
      <div className="memorial-introduction" ref={introduction} aria-hidden={!flow && !introduced}><h1>ASIAN LIVES MATTER.</h1><p>We remember Asian lives lost in the United States. The grief reaches far beyond its borders. For many of us living abroad, these deaths bring a familiar fear closer to home: being targeted because of who we are.</p><p>Our experiences differ, but many of us recognize the pain of facing racism and having it dismissed.</p><p>This project honors their lives and asks people to take anti-Asian racism seriously.</p></div>
      <div className="opening-poster-copy" ref={poster} aria-hidden={flow || introduced}><h1 className="sr-only">Stop Asian Hate</h1><p>Anti-Asian racism is too often dismissed, excused, or ignored. No one should have to accept it as part of everyday life.</p></div>
      <div className="opening-figures" aria-hidden="true">{Array.from({ length: 40 }, (_, index) => <span key={index} />)}</div>
      <div className="memorial-gallery" aria-label="Selected lives, most recent first" aria-hidden={!flow && !introduced} inert={!flow && !introduced ? true : undefined}>
        {visibleMemorials.map((person, index) => <article id={`remember-${index}`} key={person.id} className={`memorial-person${index === active ? ' is-current' : ''}`} style={{ '--offset': index - active }} aria-hidden={!flow && index !== active} inert={!flow && index !== active ? true : undefined}>
          <figure className={`memorial-portrait${person.photoTreatment === 'cutout' ? ' portrait-cutout' : ''}`}>{person.crop ? <svg viewBox={person.crop.join(' ')} role="img" aria-label={person.imageAlt} className="collage-portrait"><image href={assetUrl(person.image)} width={person.imageSize?.[0] || 1280} height={person.imageSize?.[1] || 1708} /></svg> : <img src={assetUrl(person.portraitImage || (person.id === 'shaoling' ? person.image : person.image.replace(/\.(jpg|png)$/, '-cutout.png')))} alt={person.imageAlt || `Portrait of ${person.name}`} style={{ objectPosition: person.position }} width="600" height="750" loading={(flow ? index < 2 : index <= active + 1) ? 'eager' : 'lazy'} decoding="async" />}</figure>
          <div className="memorial-biography"><h2>{person.name}</h2><p className="memorial-date"><time dateTime={person.isoDate}>Died {person.date}</time><span>Age {person.age}</span><span>{person.location}</span></p><p className="memorial-circumstance">{person.circumstance}</p><a href={person.source} target="_blank" rel="noopener noreferrer" className="memorial-source">Read the source</a></div>
        </article>)}
      </div>
      <div className="opening-scroll-hint" aria-hidden="true">Start with the lives we remember.</div><div className="memorial-footnote" inert={!flow && !introduced ? true : undefined}><span>Remember their names.</span><button type="button" onClick={continueToAccounts}>Continue to personal accounts</button></div>
    </div>
  </section>
}
