import { Button } from '@/components/ui/button'

export function MemorialCandle({ lit, onToggle }) {
  return <Button variant="ghost" className={`memorial-candle${lit ? ' is-lit' : ''}`} aria-pressed={lit} aria-label={lit ? 'Extinguish the candle for all the lives remembered' : 'Light a candle for all the lives remembered'} onClick={onToggle}>
    <span className="candle-art" aria-hidden="true"><svg viewBox="0 0 32 46" fill="none"><defs><linearGradient id={'remembrance-wax'} x1="10" y1="25" x2="22" y2="25" gradientUnits="userSpaceOnUse"><stop stopColor="#c6bca8"/><stop offset=".5" stopColor="#f4efe5"/><stop offset="1" stopColor="#d8ceba"/></linearGradient></defs><path className="candle-flame" d="M16 2c1 6 6 9 6 14a6 6 0 0 1-12 0c0-5 5-8 6-14Z" fill="#e9b66c"/><path className="candle-flame candle-core" d="M16 11c0 3 3 4 3 7a3 3 0 0 1-6 0c0-3 2-4 3-7Z" fill="#fff2cb"/><path d="M16 25v-5" stroke={lit ? '#ecd4a0' : '#9b9b8d'} strokeWidth="1.4" strokeLinecap="round"/><rect x="9.5" y="25" width="13" height="18" rx="2" fill={'url(#remembrance-wax)'}/><path d="M10 27h12" stroke="#fff8e9" strokeOpacity=".55"/><path d="M7 44h18" stroke="#9b9b8d" strokeLinecap="round"/></svg></span>
    <span>Light a candle</span>
  </Button>
}
