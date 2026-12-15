import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'

export default function VoiceInput({ onTranscript }) {
  const recognition = useRef(null)
  const callback = useRef(onTranscript)
  callback.current = onTranscript
  const [listening, setListening] = useState(false)
  const [message, setMessage] = useState('')
  const [language, setLanguage] = useState('en-US')
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
  useEffect(() => () => {
    if (recognition.current) {
      recognition.current.onresult = null
      recognition.current.onend = null
      recognition.current.onerror = null
      recognition.current.abort()
    }
  }, [])
  function toggle() {
    if (recognition.current) { recognition.current.stop(); return }
    const instance = new SpeechRecognition()
    recognition.current = instance
    instance.lang = language
    instance.continuous = true
    instance.interimResults = false
    instance.onstart = () => { setListening(true); setMessage('Listening. Speak at your own pace.') }
    instance.onresult = event => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) callback.current(event.results[i][0].transcript)
      }
    }
    instance.onerror = event => setMessage(event.error === 'not-allowed' ? 'Microphone access was not allowed. You can type instead.' : 'Voice input could not continue. You can try again or type instead.')
    instance.onend = () => { recognition.current = null; setListening(false); setMessage(previous => previous.startsWith('Listening') ? 'Voice input stopped. Review and edit your text.' : previous) }
    try { instance.start() } catch { recognition.current = null; setListening(false); setMessage('Voice input is unavailable here. You can type or use keyboard dictation.') }
  }
  if (!SpeechRecognition) return <p className="note">You can also use your device’s keyboard dictation to enter your experience.</p>
  return <div className={`voice-input ${listening ? "is-listening" : ""}`}><Label htmlFor="voice-language">Voice input language</Label><NativeSelect id="voice-language" disabled={listening} value={language} onChange={e => setLanguage(e.target.value)}>{[['en-US','English'],['zh-CN','Mandarin Chinese'],['yue-HK','Cantonese'],['ko-KR','Korean'],['ja-JP','Japanese'],['vi-VN','Vietnamese'],['fr-FR','French'],['de-DE','German'],['es-ES','Spanish']].map(([value,label]) => <NativeSelectOption key={value} value={value}>{label}</NativeSelectOption>)}</NativeSelect><div className="voice-activity" aria-hidden="true">{Array.from({length:31},(_,i)=><i key={i} style={{"--delay":`${(i%7)*-.12}s`}}/>)}</div><p className="note">Your browser may send audio to its speech service for transcription. This website does not save an audio recording.</p><Button type="button" variant="outline" aria-pressed={listening} onClick={toggle}>{listening ? 'Stop voice input' : 'Use voice input'}</Button><p className="note" role="status">{message || 'Your words appear in the text box. Review and edit them before sharing.'}</p></div>
}
