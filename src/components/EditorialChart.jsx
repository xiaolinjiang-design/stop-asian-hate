import { useEffect, useRef, useState } from 'react'
import { tallyData } from '@/lib/data'

const seeded = (i, k) => Math.abs(((i * 73856093) ^ (k * 19349663)) % 1000) / 1000

export function EditorialChart() {
  const ref = useRef(null)
  const [replay, setReplay] = useState(0)
  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) { setReplay(n => n + 1); observer.disconnect() }
    }, { threshold: .25 })
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])
  return <div className="chart-block" ref={ref}>
    <div className="chart-intro">
      <p className="eyebrow">Different forms. Overlapping experiences.</p>
      <h3>Racial harassment<br />takes different forms.</h3>
      <p>Reported forms of racial harassment in the same study. Respondents could experience more than one form; these percentages do not add to 100.</p>
    </div>
    <div>
      <div className="tally" role="img" aria-label={tallyData.map(([label, value]) => `${label}: ${value}%`).join('; ')} key={replay}>
        {tallyData.map(([label, value], row) => <div className="tally-row" key={label}>
          <div className="tally-label"><span>{label}</span><strong>{value}%</strong></div>
          <svg viewBox="0 0 398 32" aria-hidden="true" preserveAspectRatio="none">
            <line x1="0" y1="23" x2="396" y2="23" stroke="#c0c4b9" strokeWidth=".6" />
            {Array.from({ length: 100 }, (_, k) => {
              const x = 1 + k * 3.96, picked = k < value
              const h = picked ? 12 + seeded(k + 1, row + 2) * 5 : 4.5 + seeded(k + 1, row + 5) * 2
              return <g key={k}><line x1={x} y1="23" x2={x} y2={23 - h} stroke={picked ? '#222222' : '#c0c4b9'} strokeWidth={picked ? 1.1 : .7} className={picked ? 'ink' : undefined} style={{ animationDelay: `${row * .1 + k * .006}s` }} />{k % 10 === 0 && <circle cx={x} cy="29" r=".8" fill="#5b635c" />}</g>
            })}
          </svg>
        </div>)}
      </div>
      <p className="source">Source: Asian Voices Europe (2024), Figure 19, p. 31. Overall study n=855; item-specific n not stated.</p>
    </div>
  </div>
}
