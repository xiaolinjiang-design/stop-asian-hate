import React from 'react'
import { beforeEach, afterEach, describe, it, expect, vi } from 'vitest'
import { cleanup, render, screen, waitFor, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { setPosterCategory } from '../src/lib/poster'
import { researchQuotes } from '../src/lib/researchQuotes'

const api = vi.hoisted(() => ({ submit: vi.fn(), load: vi.fn(), cached: vi.fn(), open: vi.fn() }))
vi.mock('@/lib/community', () => ({

  getCachedCommunityPosters: api.cached, submitCommunityPoster: api.submit, loadCommunityPosters: api.load, openCommunityGallery: api.open,
}))
vi.mock('@/lib/posterArtwork', () => ({ posterArtwork: () => '<svg/>', artworkUrl: () => 'data:image/svg+xml,<svg/>' }))
import Report from '../src/pages/Report'
import CommunityGallery from '../src/components/CommunityGallery'

beforeEach(() => {
  api.submit.mockReset();api.load.mockReset();api.cached.mockReset();api.open.mockReset()
  api.cached.mockReturnValue(null)
  globalThis.Image = class { async decode() {} }
  api.load.mockResolvedValue({posters:[],hasMore:false});api.submit.mockResolvedValue({id:'published'})
})
afterEach(cleanup)

describe('download invitation', () => {
  it('asks only after downloading a personal story and sends nothing when declined', async () => {
    const user=userEvent.setup();render(<Report initialMode="story" />)
    fireEvent.change(screen.getByLabelText('Your experience'), {target:{value:'My own story.'}})
    await user.click(screen.getByRole('button',{name:'Download poster'}))
    await screen.findByRole('heading',{name:'Poster downloaded'})
    expect(api.submit).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button',{name:'Not now'}))
    expect(api.submit).not.toHaveBeenCalled()
    await waitFor(()=>expect(screen.queryByRole('heading',{name:'Poster downloaded'})).toBeNull())
  })
  it('uploads the downloaded snapshot on explicit consent, retries failure, and avoids repeat invitations after success', async () => {
    api.submit.mockRejectedValueOnce(new Error('Connection interrupted.')).mockResolvedValueOnce({id:'published'})
    const user=userEvent.setup();render(<Report initialMode="story" />)
    fireEvent.change(screen.getByLabelText('Your experience'), {target:{value:'The downloaded story.'}})
    await user.click(screen.getByRole('button',{name:'Download poster'}))
    await screen.findByRole('heading',{name:'Poster downloaded'})
    await user.click(screen.getByRole('button',{name:'Share with the community'}))
    await screen.findByRole('alert')
    expect(api.submit.mock.calls[0][0].story).toBe('The downloaded story.')
    expect(api.submit.mock.calls[0][0].files).toHaveLength(1)
    const firstId=api.submit.mock.calls[0][0].id
    await user.click(screen.getByRole('button',{name:'Share with the community'}))
    await screen.findByText('Your poster has been shared.')
    expect(api.submit.mock.calls[1][0].id).toBe(firstId)
    await user.click(screen.getByRole('button',{name:'Close'}))
    await user.click(screen.getByRole('button',{name:'Download poster'}))
    await waitFor(()=>expect(screen.queryByRole('heading',{name:'Poster downloaded'})).toBeNull())
  })
  it('offers signed research quotes but leaves unsigned quotes as downloads',async()=>{
    const user=userEvent.setup();setPosterCategory('',researchQuotes[1]);render(<Report />)
    await user.click(screen.getByRole('button',{name:'Download poster'}));await screen.findByText('Poster downloaded.')
    expect(screen.queryByRole('heading',{name:'Poster downloaded'})).toBeNull()
    await user.type(screen.getByLabelText(/Signature/),'Lin')
    await user.click(screen.getByRole('button',{name:'Download poster'}))
    await screen.findByRole('heading',{name:'Poster downloaded'})
    const submit=screen.getByRole('button',{name:'Share with the community'});expect(submit.disabled).toBe(false)
    expect(api.submit).not.toHaveBeenCalled();expect(screen.queryByRole('checkbox')).toBeNull();await user.click(submit)
    await waitFor(()=>expect(api.submit).toHaveBeenCalledTimes(1))
    expect(api.submit.mock.calls[0][0]).toMatchObject({kind:'quote',quoteReference:researchQuotes[1].reference,story:researchQuotes[1].quote,signature:'Lin'})
  })
  it('does not invite solidarity downloads or failed image exports', async () => {
    const user=userEvent.setup();const {unmount}=render(<Report initialMode="solidarity" />)
    await user.click(screen.getByRole('button',{name:'Download poster'}))
    await screen.findByText('Poster downloaded.')
    expect(screen.queryByRole('heading',{name:'Poster downloaded'})).toBeNull()
    unmount();globalThis.Image=class {async decode(){throw new Error('image failed')}}
    render(<Report initialMode="story" />)
    fireEvent.change(screen.getByLabelText('Your experience'), {target:{value:'A story'}})
    await user.click(screen.getByRole('button',{name:'Download poster'}))
    await screen.findByText('Could not prepare the image. Please try again.')
    expect(screen.queryByRole('heading',{name:'Poster downloaded'})).toBeNull()
  })
})
describe('Community gallery page',()=>{
  it('reserves poster spaces during loading and keeps existing posters visible when loading more',async()=>{
    let finish
    api.load.mockReturnValueOnce(new Promise(resolve=>{finish=resolve}))
    const user=userEvent.setup(),{container}=render(<CommunityGallery />)
    expect(screen.getByRole('status').textContent).toBe('Loading community posters…')
    expect(container.querySelectorAll('.community-poster-skeleton')).toHaveLength(1)
    finish({posters:[{id:'one',kind:'story',signature:'Lin',story:'A story.',images:['https://example.com/one.png']}],hasMore:true})
    await screen.findByRole('button',{name:'Read a story shared by Lin'})
    expect(container.querySelectorAll('.community-poster-skeleton')).toHaveLength(0)
    api.load.mockReturnValueOnce(new Promise(resolve=>{finish=resolve}))
    await user.click(screen.getByRole('button',{name:'More posters'}))
    expect(screen.getByRole('button',{name:'Read a story shared by Lin'})).toBeTruthy()
    expect(container.querySelectorAll('.community-poster-skeleton')).toHaveLength(1)
    finish({posters:[],hasMore:false})
    await waitFor(()=>expect(screen.queryByRole('status')).toBeNull())
    expect(container.querySelectorAll('.community-poster-skeleton')).toHaveLength(0)
  })
  it('shows cached posters immediately when returning to the gallery',()=>{
    const cached={posters:[{id:'cached',kind:'story',signature:'Lin',story:'A saved story.',images:['https://example.com/cached.png']}],hasMore:false}
    api.cached.mockReturnValue(cached)
    api.load.mockReturnValue(new Promise(()=>{}))
    render(<CommunityGallery />)
    expect(screen.getByRole('button',{name:'Read a story shared by Lin'})).toBeTruthy()
    expect(screen.queryByRole('status')).toBeNull()
  })
  it('has an honest empty state, not sample submissions',async()=>{
    render(<CommunityGallery />)
    await screen.findByText('Be the first to share. Share your experience to help build a living map of what Asian communities face, and make these experiences harder to ignore.')
    expect(screen.getByRole('link',{name:'Share my story'}).dataset.posterMode).toBe('story')
  })
  it('opens every page of a story with a text alternative',async()=>{
    api.load.mockResolvedValue({posters:[{id:'one',kind:'story',signature:'Lin',story:'The full story.',images:['https://example.com/one.png','https://example.com/two.png']}],hasMore:false})
    const user=userEvent.setup();render(<CommunityGallery />)
    await user.click(await screen.findByRole('button',{name:'Read a story shared by Lin, 2 pages'}))
    expect(screen.getByAltText('Story poster, page 2 of 2')).toBeTruthy()
    await user.click(screen.getByText('Read the poster as text'))
    expect(screen.getByText('The full story.')).toBeTruthy()
  })
  it('filters quote posters using the server query and opens a grouped entry',async()=>{
    const user=userEvent.setup();render(<CommunityGallery />)
    await screen.findByText('Be the first to share. Share your experience to help build a living map of what Asian communities face, and make these experiences harder to ignore.')
    api.load.mockResolvedValueOnce({posters:[{id:'quote',kind:'quote',signature:'Lin',story:'A research quote',quote_reference:'Response 1b',contribution_count:3,images:['https://example.com/quote.png']}],hasMore:false})
    await user.click(screen.getByRole('button',{name:'Quotes that resonate'}))
    await screen.findByRole('button',{name:'Read a quote shared by Lin'});expect(api.load).toHaveBeenLastCalledWith(0,'quote')
    await user.click(screen.getByRole('button',{name:'Read a quote shared by Lin'}))
    expect(screen.getByText(/The first shared poster is shown/)).toBeTruthy()
  })
  it('offers a retry after a failed load',async()=>{
    api.load.mockRejectedValueOnce(new Error('Could not connect.')).mockResolvedValueOnce({posters:[],hasMore:false})
    const user=userEvent.setup();render(<CommunityGallery />)
    await screen.findByRole('alert');await user.click(screen.getByRole('button',{name:'Try again'}))
    await screen.findByText('Be the first to share. Share your experience to help build a living map of what Asian communities face, and make these experiences harder to ignore.')
    expect(api.load).toHaveBeenCalledTimes(2)
  })
})
