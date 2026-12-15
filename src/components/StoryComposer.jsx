import { useEffect, useRef, useState } from 'react'
import { Microphone as Mic, Square } from '@phosphor-icons/react'
import { InputGroup, InputGroupTextarea, InputGroupAddon, InputGroupButton } from '@/components/ui/input-group'

export default function StoryComposer({ value, onChange, inputRef }) {
  const recognition = useRef(null), callback = useRef(onChange)
  const currentValue = useRef(value)
  callback.current = onChange; currentValue.current = value
  const [listening,setListening] = useState(false), [message,setMessage] = useState('')
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
  useEffect(()=>()=>{
    const active=recognition.current
    if(active){active.onresult=null;active.onend=null;active.onerror=null;active.onstart=null;active.abort()}
  },[])
  function toggleVoice() {
    if(recognition.current){recognition.current.stop();return}
    if(!Recognition){setMessage('Voice input is unavailable in this browser. You can type or use keyboard dictation.');return}
    const active=new Recognition();recognition.current=active
    active.lang=navigator.language || 'en-US';active.continuous=true;active.interimResults=false
    active.onstart=()=>{setListening(true);setMessage('Listening. Speak at your own pace.')}
    active.onresult=event=>{
      for(let i=event.resultIndex;i<event.results.length;i++)if(event.results[i].isFinal){
        const next=(currentValue.current+' '+event.results[i][0].transcript).trim()
        currentValue.current=next;callback.current(next)
      }
    }
    active.onerror=event=>setMessage(event.error==='not-allowed'?'Microphone access was not allowed. You can keep typing.':'Voice input stopped. You can try again or keep typing.')
    active.onend=()=>{recognition.current=null;setListening(false);setMessage(previous=>previous.startsWith('Listening')?'Voice input stopped. Review your words before sharing.':previous)}
    try{active.start()}catch{recognition.current=null;setListening(false);setMessage('Voice input could not start. You can keep typing.')}
  }
  return <div className="story-composer-wrap"><InputGroup className="bg-white" aria-label="Your experience composer"><InputGroupTextarea className="w-full min-w-0 max-w-full resize-none" ref={inputRef} id="poster-own-story" wrap="soft" value={value} onChange={e=>onChange(e.target.value)} rows={5} placeholder="Tell your story, in your own words…" aria-describedby="story-composer-count"/><InputGroupAddon align="block-end"><span id="story-composer-count" className="text-xs text-muted-foreground mr-auto">{value.length} characters</span><InputGroupButton size="icon-sm" variant={listening?"destructive":"default"} aria-label={listening?'Stop voice input':'Start voice input'} title={listening?'Stop voice input':'Start voice input'} aria-pressed={listening} onClick={toggleVoice}>{listening?<Square size={16} fill="currentColor"/>:<Mic size={19}/>}</InputGroupButton></InputGroupAddon></InputGroup><p role="status" className="text-xs text-muted-foreground mt-2 empty:hidden">{message}</p><p className="text-xs text-muted-foreground mt-2 leading-relaxed">Voice input may use your browser’s speech service. This website does not save audio.</p></div>
}
