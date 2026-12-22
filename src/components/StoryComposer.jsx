import { useEffect, useRef, useState } from 'react'
import { Microphone as Mic, Square } from '@phosphor-icons/react'
import { InputGroup, InputGroupTextarea, InputGroupAddon, InputGroupButton } from '@/components/ui/input-group'

const speechErrors = {
  'not-allowed': 'Microphone access was denied. Allow microphone access in your browser settings and try again.',
  'service-not-allowed': 'Your browser has blocked its speech recognition service. Try another browser or use keyboard dictation.',
  'audio-capture': 'No microphone is available. Check your microphone connection and permissions.',
  'no-speech': 'No speech was detected. Try again and speak into your microphone.',
  network: 'The speech service could not connect. Check your internet connection or use keyboard dictation.',
  'language-not-supported': 'Speech recognition is unavailable for your browser language. You can use keyboard dictation instead.',
}

export default function StoryComposer({ value, onChange, inputRef, id = 'poster-own-story', disabled = false, required = false, maxLength, rows = 5 }) {
  const recognition = useRef(null)
  const timer = useRef(null)
  const callback = useRef(onChange)
  const currentValue = useRef(value)
  callback.current = onChange
  currentValue.current = value

  const [phase, setPhase] = useState('idle')
  const [message, setMessage] = useState('')
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition

  function release(active) {
    if (recognition.current !== active) return
    clearTimeout(timer.current)
    recognition.current = null
    active.onstart = active.onresult = active.onerror = active.onend = null
  }

  useEffect(() => () => {
    const active = recognition.current
    if (active) {
      release(active)
      active.abort()
    }
  }, [])

  function stopVoice() {
    const active = recognition.current
    if (!active) return
    clearTimeout(timer.current)
    setPhase('stopping')
    setMessage('Finishing voice input…')
    timer.current = setTimeout(() => {
      if (recognition.current !== active) return
      release(active)
      active.abort()
      setPhase('idle')
      setMessage('')
    }, 5000)
    try {
      active.stop()
    } catch {
      release(active)
      active.abort()
      setPhase('idle')
      setMessage('')
    }
  }

  useEffect(() => {
    if (disabled && recognition.current) stopVoice()
  }, [disabled])

  function toggleVoice() {
    if (recognition.current) {
      stopVoice()
      return
    }
    if (!Recognition) {
      setMessage('Voice input is unavailable in this browser. Try a supported browser or use your keyboard’s dictation feature.')
      return
    }

    let active
    try {
      active = new Recognition()
    } catch {
      setMessage('Voice input is unavailable. You can use keyboard dictation instead.')
      return
    }
    recognition.current = active
    active.lang = navigator.language || 'en-US'
    active.continuous = true
    active.interimResults = true
    let confirmedText = currentValue.current
    setPhase('starting')
    setMessage('Connecting to voice input…')

    active.onstart = () => {
      if (recognition.current !== active) return
      clearTimeout(timer.current)
      setPhase('listening')
      setMessage('Listening… Speak at your own pace.')
    }
    active.onresult = event => {
      if (recognition.current !== active) return
      const pending = []
      const final = []
      for (let i = 0; i < event.results.length; i++) {
        const result = event.results[i]
        if (result.isFinal && i >= event.resultIndex) final.push(result[0].transcript)
        else if (!result.isFinal) pending.push(result[0].transcript)
      }
      const append = (base, spoken) => [base.trimEnd(), spoken.trim()].filter(Boolean).join(' ')
      if (final.length) confirmedText = append(confirmedText, final.join(' '))
      const transcript = pending.length ? append(confirmedText, pending.join(' ')) : confirmedText
      const next = maxLength ? transcript.slice(0, maxLength) : transcript
      currentValue.current = next
      callback.current(next)
    }
    active.onerror = event => {
      if (recognition.current !== active) return
      release(active)
      active.abort()
      setPhase('idle')
      setMessage(speechErrors[event.error] || 'Voice input stopped unexpectedly. Try again or use keyboard dictation.')
    }
    active.onend = () => {
      if (recognition.current !== active) return
      release(active)
      setPhase('idle')
      setMessage('')
    }

    timer.current = setTimeout(() => {
      if (recognition.current !== active) return
      release(active)
      active.abort()
      setPhase('idle')
      setMessage('Voice input could not connect. Check microphone permissions or use keyboard dictation.')
    }, 20000)
    try {
      active.start()
    } catch {
      release(active)
      setPhase('idle')
      setMessage('Voice input could not start. Check microphone permissions and try again.')
    }
  }

  function editStory(event) {
    const active = recognition.current
    if (active) {
      release(active)
      active.abort()
      setPhase('idle')
      setMessage('')
    }
    onChange(event.target.value)
  }

  const active = phase !== 'idle'
  const voiceLabel = active ? 'Stop voice input' : 'Start voice input'

  return (
    <div className="story-composer-wrap">
      <InputGroup className="bg-white" aria-label="Your experience composer">
        <InputGroupTextarea className="w-full min-w-0 max-w-full resize-none" ref={inputRef} id={id} disabled={disabled} required={required} maxLength={maxLength} wrap="soft" value={value} onChange={editStory} rows={rows} placeholder="Tell your story, in your own words…"/>
        <InputGroupAddon align="block-end" className="justify-end">
          {phase === 'listening' && (
            <span className="story-voice-activity is-listening" aria-hidden="true">
              <span className="voice-activity">
                {([12, 20, 5, 24, 9]).map((height, index) => (
                  <i key={index} style={{ height, '--delay': `${index * -0.14}s` }}/>
                ))}
              </span>
            </span>
          )}
          <InputGroupButton type="button" disabled={disabled || phase === 'stopping'} size="icon-sm" className="size-11" variant={active ? 'destructive' : 'default'} aria-label={voiceLabel} title={voiceLabel} aria-pressed={active} aria-busy={phase === 'starting' || phase === 'stopping'} onClick={toggleVoice}>
            {active ? <Square size={16} fill="currentColor"/> : <Mic size={19}/>}
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
      <p role="status" className="text-xs text-muted-foreground mt-2 empty:hidden">{message}</p>
    </div>
  )
}
