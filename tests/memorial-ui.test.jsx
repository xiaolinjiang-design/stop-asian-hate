import React from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ScrollHero } from '../src/components/ScrollHero'
import { memorials } from '../src/lib/memorial'

afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals() })

function viewport(mobile) {
  vi.spyOn(window, 'matchMedia').mockImplementation(query => ({
    matches: query === '(max-width: 700px)' && mobile,
    media: query, addEventListener: vi.fn(), removeEventListener: vi.fn(),
  }))
}

it('mobile keeps the horizontal sequence, fits it above the skip button and can skip all remaining portraits', () => {
  viewport(true)
  vi.stubGlobal('innerHeight', 568)
  vi.stubGlobal('visualViewport', { height: 500, addEventListener: vi.fn(), removeEventListener: vi.fn() })
  const frames = []
  vi.stubGlobal('requestAnimationFrame', callback => { frames.push(callback); return frames.length })
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function () {
    return this.classList.contains('memorial-hero') ? { top: -10000, bottom: 10000 } : { top: 0, bottom: 500 }
  })
  vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockReturnValue(112)
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function () {
    if (this.classList.contains('memorial-hero')) return 20000
    if (this.classList.contains('memorial-introduction')) return 220
    if (this.classList.contains('memorial-person')) return 330
    if (this.classList.contains('memorial-portrait')) return 150
    if (this.classList.contains('memorial-footnote')) return 44
    return 500
  })
  const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  const { container } = render(<><ScrollHero /><section id="voices"><h2 id="voices-title">Personal accounts</h2></section></>)
  const hero = screen.getByRole('region', { name: 'In remembrance' })
  expect(hero.classList.contains('memorial-mobile')).toBe(true)
  expect(hero.classList.contains('memorial-reduced')).toBe(false)
  expect(hero.style.height).not.toBe('auto')
  expect(hero.style.getPropertyValue('--memorial-viewport-height')).toBe('500px')
  expect(hero.style.getPropertyValue('--memorial-mobile-portrait-height')).toBe('148px')
  const portraitTop = parseFloat(hero.style.getPropertyValue('--memorial-mobile-person-top'))
  expect(portraitTop - (112 + 220)).toBe(24)
  expect(hero.style.getPropertyValue('--memorial-mobile-content-y')).toBe('-252px')
  expect(container.querySelector('.memorial-introduction').style.opacity).toBe('0')
  expect(container.querySelector('.memorial-introduction').style.transform).toBe('translate3d(0,-380px,0)')
  expect(container.querySelectorAll('.memorial-person')).toHaveLength(memorials.length)
  expect(screen.getAllByRole('article')).toHaveLength(1)
  const next = screen.getByRole('button', { name: 'Continue to personal accounts' })
  expect(next.closest('[inert]')).toBeNull()
  fireEvent.click(next)
  frames.shift()(0); frames.shift()(0)
  expect(scroll).toHaveBeenCalledTimes(2)
  expect(scroll).toHaveBeenLastCalledWith({ top: 0, behavior: 'smooth' })
  expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Personal accounts' }))
})

it('desktop loads the active and next portrait even when they are far along the strip', () => {
  viewport(false)
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function () {
    return this.classList.contains('memorial-hero') ? { top: -10000, bottom: 10000 } : { top: 0, bottom: 768 }
  })
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function () {
    return this.classList.contains('memorial-hero') ? 20000 : 768
  })
  const { container } = render(<ScrollHero />)
  const articles = [...container.querySelectorAll('.memorial-person')]
  const index = articles.findIndex(article => article.classList.contains('is-current'))
  expect(index).toBeGreaterThan(2)
  expect(articles[index].querySelector('img').loading || articles[index].querySelector('img').getAttribute('loading')).toBe('eager')
  expect(articles[index + 1].querySelector('img').getAttribute('loading')).toBe('eager')
  expect(articles[index + 2].querySelector('img').getAttribute('loading')).toBe('lazy')
  expect(screen.getAllByRole('article')).toHaveLength(1)
})
