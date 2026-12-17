import { useEffect, useRef, useState } from 'react'
import { ShareNetwork, Check } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { openCommunityGallery, submitCommunityPoster } from '@/lib/community'

export default function CommunityShareDialog({ poster, onClose, onShared }) {
  const [images, setImages] = useState([])
  const [state, setState] = useState('ready')
  const [error, setError] = useState('')
  const sending = useRef(false)
  useEffect(() => {
    if (!poster) return
    const urls = poster.files.map(file=>URL.createObjectURL(file))
    setImages(urls); setState('ready'); setError('')
    return () => urls.forEach(url=>URL.revokeObjectURL(url))
  }, [poster])

  async function share(event) {
    event.preventDefault()
    if (sending.current) return
    sending.current = true; setState('sending'); setError('')
    try {
      await submitCommunityPoster(poster)
      setState('shared'); onShared(poster.fingerprint)
    } catch (failure) {
      setState('ready'); setError(failure.message)
    } finally { sending.current = false }
  }

  return <Dialog open={Boolean(poster)} onOpenChange={open => { if (!open && !sending.current) onClose() }}>
    <DialogContent className="community-share-dialog" showCloseButton={state !== 'sending'} onEscapeKeyDown={event => { if (sending.current) event.preventDefault() }} onPointerDownOutside={event => { if (sending.current) event.preventDefault() }}>
      <div className="community-share-badge" aria-hidden="true">{state === 'shared' ? <Check size={32}/> : <ShareNetwork size={32}/>}</div>
      <div className="community-share-body">
      <DialogTitle>{state === 'shared' ? 'Your poster has been shared.' : 'Share your poster'}</DialogTitle>
      <div className="community-share-pages">{images.map((image,index)=><img key={index} className="community-share-preview" src={image} width="1080" height="1350" alt={`Poster page ${index+1} of ${images.length} to be made public`}/>)}</div>
      <DialogDescription>{state === 'shared' ? 'Thank you for adding your voice.' : 'Your story matters. Together, we can build a living map of our experiences and make them harder to ignore.'}</DialogDescription>
      {state === 'shared' ? <Button onClick={() => { onClose(); openCommunityGallery() }}>View community gallery</Button> : <form onSubmit={share}>
        {error && <p role="alert" className="community-error">{error}</p>}
        <div className="community-share-actions"><Button type="button" variant="ghost" disabled={state === 'sending'} onClick={onClose}>Not now</Button><Button type="submit" disabled={state === 'sending'}>{state === 'sending' ? 'Sharing…' : 'Share with the community'}</Button></div>
      </form>}
      </div>
    </DialogContent>
  </Dialog>
}
