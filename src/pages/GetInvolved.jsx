import { ArrowUpRight, InstagramLogo } from '@phosphor-icons/react'
import { useEffect, useRef } from 'react'

const communityAccounts = [
  { name: 'Asian Voices Europe', handle: '@asianvoiceseurope', href: 'https://www.instagram.com/asianvoiceseurope?gwpx=MXduN2J4ZXFieHBwag==' },
  { name: 'Pili Pata Berlin', handle: '@pilipata.berlin', href: 'https://www.instagram.com/pilipata.berlin?dmpr=YjFrb2Yydm9mcjJh' },
  { name: 'Stop Asian Hate NL', handle: '@stopasianhate.nl', href: 'https://www.instagram.com/stopasianhate.nl?dmpr=MTR5ZTF6NjVhbTJieg==' },
  { name: 'Asian en lutte', handle: '@asian_en_lutte', href: 'https://www.instagram.com/asian_en_lutte?cnvx=MWdoNHpiNmxvcGJrNw==' },
  { name: 'Stop Asian Hate Helsinki', handle: '@stopasianhatehelsinki', href: 'https://www.instagram.com/stopasianhatehelsinki?lqvp=eGIzM3hxeWJjamt1' },
]

export default function GetInvolved() {
  const intro = useRef(null)
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    const update = () => {
      frame = 0
      const boundary = document.querySelector('.header')?.getBoundingClientRect().bottom ?? 100
      for (const element of intro.current?.children ?? []) {
        const progress = media.matches ? 0 : Math.max(0, Math.min(1, (boundary + 64 - element.getBoundingClientRect().top) / 128)) * Math.min(1, window.scrollY / 24)
        element.style.setProperty('--intro-blur', `${progress * 28}px`)
        element.style.setProperty('--intro-opacity', `${1 - progress * .9}`)
      }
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
  return <section className="page text-page get-involved-page" aria-labelledby="get-involved-title">
    <div className="get-involved-layout">
      <div ref={intro} className="get-involved-intro">
        <p className="eyebrow">Stay connected</p>
        <h1 id="get-involved-title">Get involved.</h1>
        <p>Follow community groups and projects working to make Asian voices heard. Find updates, perspectives and ways to take part.</p>
      </div>
      <section className="community-panel" aria-labelledby="community-title">
        <p className="eyebrow">Join the community</p>
        <h2 id="community-title">Keep the conversation going.</h2>
        <p className="community-panel-copy">Follow these accounts on Instagram for community updates and opportunities to connect.</p>
        <ul className="community-links">
          {communityAccounts.map(account => <li key={account.handle}><a href={account.href} target="_blank" rel="noopener noreferrer"><InstagramLogo size={22} weight="regular" aria-hidden="true"/><span><strong>{account.name}</strong><small>{account.handle}</small></span><ArrowUpRight size={18} aria-hidden="true"/></a></li>)}
        </ul>
      </section>
    </div>
  </section>
}
