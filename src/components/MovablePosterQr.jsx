import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { clampQrPosition } from '@/lib/posterQrLayout'
import { websiteQrObject } from '@/lib/websiteQr'

export default function MovablePosterQr({ imageRef, design, frame, onChange, disabled, captionColor }) {
  const handle = useRef(null), drag = useRef(null)
  const [bounds, setBounds] = useState(null)
  const [selected, setSelected] = useState(false)
  const [dragging, setDragging] = useState(false)
  useLayoutEffect(() => {
    const image = imageRef.current
    if (!image) return
    const measure = () => {
      const rect = image.getBoundingClientRect(), parent = image.parentElement.getBoundingClientRect()
      setBounds({left:rect.left-parent.left,top:rect.top-parent.top,width:rect.width,height:rect.height})
    }
    const observer = new ResizeObserver(measure)
    observer.observe(image);observer.observe(image.parentElement)
    image.addEventListener('load', measure);window.addEventListener('resize', measure)
    measure()
    return () => {observer.disconnect();image.removeEventListener('load',measure);window.removeEventListener('resize',measure)}
  }, [imageRef])
  useEffect(() => {
    const dismiss = event => {if (!handle.current?.contains(event.target) && !drag.current) setSelected(false)}
    document.addEventListener('pointerdown',dismiss)
    return () => document.removeEventListener('pointerdown',dismiss)
  }, [])
  function start(event) {
    if (disabled || event.button !== 0 || !bounds?.width) return
    event.preventDefault();event.stopPropagation()
    event.currentTarget.focus({preventScroll:true})
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current={id:event.pointerId,x:event.clientX,y:event.clientY,startX:frame.x,startY:frame.y,scaleX:1080/bounds.width,scaleY:1350/bounds.height}
    setSelected(true);setDragging(true)
  }
  function move(event) {
    const current=drag.current
    if (!current || current.id!==event.pointerId) return
    onChange(clampQrPosition({x:current.startX+(event.clientX-current.x)*current.scaleX,y:current.startY+(event.clientY-current.y)*current.scaleY},frame))
  }
  function end(event) {
    if (drag.current?.id!==event.pointerId) return
    drag.current=null;setDragging(false)
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
  }
  function key(event) {
    const directions={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}
    if (directions[event.key]) {
      event.preventDefault();event.stopPropagation();setSelected(true)
      const [x,y]=directions[event.key], step=event.shiftKey?10:1
      onChange(clampQrPosition({x:frame.x+x*step,y:frame.y+y*step},frame))
    } else if(event.key==='Escape' && selected) {
      event.preventDefault();event.stopPropagation()
      if(drag.current)onChange({x:drag.current.startX,y:drag.current.startY})
      drag.current=null;setDragging(false);setSelected(false)
    }
  }
  if(!bounds?.width)return null
  return <button ref={handle} type="button" className={`poster-qr-move ${selected?'is-selected':''} ${dragging?'is-dragging':''}`} aria-label="Move website QR code" aria-describedby="poster-qr-move-help" title="Drag to move QR code" disabled={disabled} style={{left:bounds.left+(frame.x+frame.width/2)/1080*bounds.width,top:bounds.top+(frame.y+frame.height/2)/1350*bounds.height,width:frame.width/1080*bounds.width,height:frame.height/1350*bounds.height}} onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={()=>{drag.current=null;setDragging(false)}} onClick={()=>setSelected(true)} onFocus={()=>setSelected(true)} onKeyDown={key}><svg aria-hidden="true" viewBox={`0 0 ${frame.width} ${frame.height}`} style={{width:frame.width/1080*bounds.width,height:frame.height/1350*bounds.height}} dangerouslySetInnerHTML={{__html:websiteQrObject(design,{x:0,y:0},captionColor)}}/><span id="poster-qr-move-help" className="sr-only">Drag to reposition. Use arrow keys for fine adjustments, or Shift and arrow keys to move faster.</span></button>
}
