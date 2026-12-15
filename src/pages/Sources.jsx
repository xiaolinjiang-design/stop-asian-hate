import { cardEvidence } from '@/lib/cardEvidence'
import { memorials } from '@/lib/memorial'
import { sources } from '@/lib/data'

export default function Sources() {
  return <section id="sources" className="page text-page"><p className="eyebrow">Research and sources</p><p className="lead">Read the original research, the sources behind the memorials and the limits of the evidence.</p>
    <section className="card-research-notes"><h2>Evidence behind the message</h2>{cardEvidence.map((e, i) => <article key={e.label}><h3>{String(i + 1).padStart(2, '0')} · {e.label}</h3><p>{e.detail}</p><a href={e.url} target={i === 5 ? undefined : '_blank'} rel={i === 5 ? undefined : 'noopener noreferrer'}>{e.source}</a></article>)}</section>
    <div className="memorial-source-list"><h2>Lives remembered</h2><p className="lead">Selected lives, in reverse chronological order. This is not a complete record of violence against Asians. Circumstances and established motives differ.</p>{memorials.map(person => <article className="memorial-source-entry" key={person.id}><h3>{person.name}</h3><p>Died {person.date}. {person.context}</p><p><a href={person.source} target="_blank" rel="noopener noreferrer">{person.sourceName}</a></p><p className="source">Photograph: {person.photoCredit} {(!person.crop || person.imageSize) && person.photoSource && <a href={person.photoSource} target="_blank" rel="noopener noreferrer">Image source</a>}</p></article>)}</div>
    {sources.map(source => <article className="source-entry" key={source.id}><div><span className="eyebrow">{source.type}</span><h2>{source.org}<br />{source.title}</h2><a className="text-link" href={source.url} target="_blank" rel="noopener noreferrer">Read the original source</a></div><dl>{[['Publication', source.published], ['Period', source.period], ['Geography', source.geography], ['Population / sample', source.sample], ['What it measures', source.definition], ['Limitations', source.limits], ['Reviewed', '12 December 2026']].map(([label, value]) => <div className="source-field" key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></article>)}

  </section>
}
