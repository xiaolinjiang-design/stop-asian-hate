import { vi } from 'vitest'
window.matchMedia = vi.fn().mockImplementation(query => ({ matches: false, media: query, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} }
Element.prototype.scrollIntoView = vi.fn()
Element.prototype.scrollTo = vi.fn()
Element.prototype.hasPointerCapture = () => false
Element.prototype.setPointerCapture = () => {}
Element.prototype.releasePointerCapture = () => {}
URL.createObjectURL = vi.fn(() => 'blob:test-poster')
URL.revokeObjectURL = vi.fn()
Object.defineProperty(document, 'fonts', { value: { ready: Promise.resolve() } })
HTMLCanvasElement.prototype.getContext = () => ({ drawImage() {} })
HTMLCanvasElement.prototype.toBlob = callback => callback(new Blob(['poster'], { type: 'image/png' }))
HTMLAnchorElement.prototype.click = vi.fn()
