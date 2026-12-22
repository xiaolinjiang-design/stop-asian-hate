import { uploadedSolidarityArtwork } from './uploadedSolidarity'
import researchQr from '../assets/solidarity/research-qr.png?inline'
import logo from '../../public/assets/stop-asian-hate-logo.svg?raw'

const escape = value => value.replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[character]))
export function posterArtwork(text, hashtags, location, { design = 'testimony', light = false, shared = false, attribution = null, signature = '', publicationDate = '', personalStory = false, pageNumber = 1, pageCount = 1, showHeading = true, showFooter = true, textWeight } = {}) {
  const uploaded = uploadedSolidarityArtwork(design, signature, light)
  if (uploaded) return uploaded
  if (shared || attribution) hashtags = ''
  const ink = light ? '#000000' : '#ffffff', paper = light ? '#ffffff' : '#000000'
  const messageWeight=[400,600,700].includes(textWeight)?textWeight:null
  const attributionInk = light ? '#666666' : '#aaaaaa'
  const measure = document.createElement('canvas').getContext('2d')
  function wrap(value, size, width, weight = 400) {
    measure.font = `${weight} ${size}px Arial`
    const lines = []
    for (const paragraph of value.split('\n')) {
      let line = ''
      for (const character of paragraph) {
        if (measure.measureText(line + character).width > width && line) {
          const space = line.lastIndexOf(' ')
          if (space > line.length / 2) { lines.push(line.slice(0, space)); line = line.slice(space + 1) }
          else { lines.push(line); line = '' }
        }
        line += character
      }
      lines.push(line.trim())
    }
    return lines
  }
  const words = (values, x, y, size, leading, fill = ink, weight = 400) => values.map((line, i) => `<text x="${x}" y="${y+i*leading}" font-size="${size}" fill="${fill}" font-weight="${weight}">${escape(line)}</text>`).join('')
  const quoteDivider = (x, y, width) => `<path d="M${x} ${y}h${width}" stroke="${ink}" stroke-opacity=".3"/>`
  const experienceLabel = (label, x, y, fill = ink) => showHeading ? `<g font-family="Arial,Helvetica,sans-serif"><path d="M${x} ${y-8}H${x+47}" stroke="#ff2920" stroke-width="6"/><text x="${x+70}" y="${y}" fill="${fill}" font-size="21" font-weight="600" letter-spacing="3">${escape(label)}</text></g>` : ''
  const brand = (x,y,width,color=ink) => logo.replace('<svg ', `<svg x="${x}" y="${y}" width="${width}" height="${width*59.42/90.93}" `).replaceAll('currentColor',color)
  const people = (y, rows=1, spacing=76) => {
    const count=Math.floor((1080-34)/spacing)+1,start=(1080-(count-1)*spacing)/2
    return '<g fill="#ff0000">'+Array.from({length:rows},(_,r)=>Array.from({length:count},(_,i)=>{const x=start+i*spacing;return `<circle cx="${x}" cy="${y+r*180}" r="17"/><rect x="${x-10}" y="${y+r*180+30}" width="20" height="130"/>`}).join('')).join('')+'</g>'
  }
  const footerPeople = () => '<g fill="#ff0000" transform="translate(0 15)">'+Array.from({length:14},(_,i)=>{const x=58+i*(964/13);return `<circle cx="${x}" cy="1224" r="15"/><rect x="${x-9}" y="1250" width="18" height="85"/>`}).join('')+'</g>'
  const patternPeople = () => '<g fill="#ff0000">'+Array.from({length:9},(_,row)=>Array.from({length:17},(_,column)=>{if(row>0 && row<6 && column>0 && column<14)return '';const x=22+column*74,y=30+row*201;return `<circle cx="${x}" cy="${y}" r="17"/><rect x="${x-10}" y="${y+30}" width="20" height="130"/>`}).join('')).join('')+'</g>'

  let body = ''
  const newSlogans = {
    jacky: ['WE ARE', 'JACKY.'],
    silence: ['SILENCE', 'WILL NOT', 'PROTECT US.'],
    boundaries: ['Asian men are not', 'your punching bags.', 'Asian women are not', 'your fetishes.'],
    patience: ['Do not mistake', 'our patience', 'for a lack of', 'expectations.'],
    loud: ['LET’S BE', 'LOUD AND', 'AGGRESSIVE.'],
    'justice-age': ['OLD ENOUGH', 'TO KILL,', 'OLD ENOUGH', 'TO JAIL.'],
  }
  if (design === 'custom-bordered') {
    let size=132,lines
    do {lines=wrap(text.trim(),size,780,messageWeight||700);if(lines.length*size*1.16<=580)break;size-=2}while(size>20)
    const handle=signature.trim()?'@'+signature.trim().replace(/^@+/, ''):''
    const leading=size*1.16,top=650-(lines.length-1)*leading/2+(handle?24:0)
    const author=handle?words([handle],540,top-size*.8-100,26,32,attributionInk,500):''
    const message=`<rect x="140" y="300" width="800" height="680" fill="${paper}"/><g text-anchor="middle" font-family="Arial,Helvetica,sans-serif">${author}${words(lines,540,top,size,leading,ink,messageWeight||700)}</g>`
    return uploadedSolidarityArtwork('bordered-logo','',light).replace('</svg>',message+'</svg>')
  } else if (design === 'custom-statement') {
    let size=78,lines
    do {lines=wrap(text.trim(),size,920,messageWeight||700);if(lines.length*size*1.18<=500)break;size-=2}while(size>18)
    body=brand(80,65,230)
      + '<path d="M80 330H160" stroke="#ff0000" stroke-width="8"/>'
      + words(lines,80,510,size,size*1.18,ink,messageWeight||700)
      + (showFooter?words(['ASIAN LIVES MATTER.'],80,1080,27,34,ink,700):'')
      + words(signature?['@'+signature.trim().replace(/^@+/, '')]:[],80,1150,23,28,attributionInk)
      + people(1220)
  } else if (design === 'stand-together') {
    body = '<g fill="#ff0000"><circle cx="540" cy="170" r="27"/><rect x="524" y="216" width="32" height="150"/></g>'
      + `<text x="540" y="550" text-anchor="middle" fill="${ink}" font-size="184" font-weight="700">STAND</text>`
      + '<g fill="#ff0000">'+Array.from({length:12},(_,column)=>{const x=column*100-10;return `<circle cx="${x}" cy="650" r="23"/><rect x="${x-14}" y="690" width="28" height="165"/>`}).join('')+'</g>'
      + `<text x="540" y="1050" text-anchor="middle" fill="${ink}" font-size="184" font-weight="700">WITH</text><text x="540" y="1240" text-anchor="middle" fill="${ink}" font-size="184" font-weight="700">YOU</text>`
    if(signature)body+=`<text x="540" y="1320" text-anchor="middle" fill="${attributionInk}" font-size="23">${escape('@'+signature.trim().replace(/^@+/, ''))}</text>`
  } else if (design === 'identity-white'  || design === 'identity-black') {
    const identityInk = ink
    body = brand(180,115,720,identityInk)
    body += '<g fill="#ff0000">'+Array.from({length:4},(_,row)=>Array.from({length:16},(_,column)=>{
      const x=30+column*70+(row%2?-35:0), y=660+row*183
      return `<circle cx="${x}" cy="${y}" r="19"/><rect x="${x-11}" y="${y+33}" width="22" height="118"/>`
    }).join('')).join('')+'</g>'
    if(signature)body+=`<rect x="0" y="1290" width="1080" height="60" fill="${paper}"/>`+words(['@'+signature.trim().replace(/^@+/, '')],60,1328,23,28,identityInk)
  } else if (newSlogans[design]) {
    const lines = newSlogans[design]
    let size = design === 'jacky' ? 180 : design === 'loud' ? 116 : design === 'boundaries' ? 78 : design === 'justice-age' ? 104 : 108
    measure.font = `700 ${size}px Arial`
    while (lines.some(line => measure.measureText(line).width > 920)) {
      size -= 2
      measure.font = `700 ${size}px Arial`
    }
    body = brand(80,65,230)
      + `<path d="M80 330H160" stroke="#ff0000" stroke-width="8"/>`
      + words(lines,80,design === 'jacky' ? 615 : 510,size,size*1.18,ink,700)
      + (showFooter?words(['ASIAN LIVES MATTER.'],80,1080,27,34,ink,700):'')
      + words(signature?['@'+signature.trim().replace(/^@+/, '')]:[],80,1150,23,28)
      + people(1220)
  } else if (design === 'rights') {
    body = brand(80,65,230)+words(['Our fear','is real.'],80,380,105,112,ink,700)+words(['Our anger','is justified.'],80,650,105,112,ink,700)+words(['Our rights are','not optional.'],80,920,105,112,ink,700)+people(1220)+words(signature?['@'+signature.trim().replace(/^@+/, '')]:[],80,1160,23,28)
  } else if (design === 'solidarity') {
    body = brand(80,65,220)+words(['I STAND'],80,455,146,160,ink,700)+people(560)+words(['WITH YOU.'],80,945,146,160,ink,700)+words(['Anti-Asian racism deserves a response.','Listen. Speak up. Challenge the excuses.'],80,1060,32,46)+words(signature?['@'+signature.trim().replace(/^@+/, '')]:[],80,1265,23,28)
  } else if (design === 'bordered-quote') {
    const x=172, width=736
    let size=64, lines
    do {lines=wrap(text.trim(),size,width,700);if(lines.length*size*1.22<=500)break;size-=2}while(size>18)
    body='<g fill="#ff0000">'+Array.from({length:25},(_,i)=>{
      const y=10+i*55
      return `<rect x="0" y="${y-8}" width="80" height="16"/><circle cx="101" cy="${y}" r="13"/><circle cx="979" cy="${y}" r="13"/><rect x="1000" y="${y-8}" width="80" height="16"/>`
    }).join('')+'</g>'+brand(425,50,230)
    body+=experienceLabel('I HAVE EXPERIENCED THIS TOO',172,341)
    body+=words(lines,x,435,size,size*1.22,ink,700)
    body+=quoteDivider(172,970,736)
    if(attribution)body+=words(['Anonymous respondent · '+attribution.reference],x,1004,20,26,attributionInk)+words(['When Asian Voices Echo · Asian Voices Europe, 2024 · p. '+attribution.page],x,1034,18,26,attributionInk)
    if(signature)body+=words(['@'+signature.trim().replace(/^@+/, '')],x,1090,20,26,attributionInk)
    body+=`<svg x="460" y="1140" width="160" height="160" viewBox="0 0 160 160"><defs><clipPath id="research-qr-crop"><circle cx="80" cy="80" r="80"/></clipPath><filter id="research-qr-white" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0 -1 0 0 1 -1 0 0 0 1 -1 0 0 0 1 0 0 0 1 0"/></filter></defs><g clip-path="url(#research-qr-crop)"${light?' filter="url(#research-qr-white)"':''}><image href="${researchQr}" width="160" height="160"/></g></svg><text x="540" y="1330" text-anchor="middle" font-size="14" fill="${ink}">SCAN TO LEARN MORE</text>`
  } else if (design === 'pattern') {
    const x=120,width=840,inset=194
    let size=60,lines
    const textTop=showHeading?542:436
    do {lines=wrap(text.trim(),size,width,messageWeight||600);if(lines.length*size*1.3<=1060-textTop)break;size-=2}while(size>22)
    const figure=(cx,cy,stem)=>`<circle cx="${cx}" cy="${cy}" r="12"/><rect x="${cx-7}" y="${cy+23}" width="14" height="${stem}"/>`
    const horizontal=Array.from({length:14},(_,index)=>{const cx=24+index*(1032/13);return figure(cx,24,83)+figure(cx,1228,99)}).join('')
    const sides=Array.from({length:8},(_,index)=>{const cy=24+(index+1)*((1228-24)/9);return figure(24,cy,83)+figure(1056,cy,83)}).join('')
    body=`<rect width="1080" height="1350" fill="${paper}"/><g fill="#ff0000">${horizontal}${sides}</g>`
      +brand(x,inset,190)
      +experienceLabel((attribution||shared)?'I HAVE EXPERIENCED THIS TOO':'I HAVE A STORY TO TELL',x,430)
      +words(lines,x,textTop,size,size*1.3,ink,messageWeight||600)
    if(signature)body+=words(['@'+signature.trim().replace(/^@+/, '')],x,1350-inset,21,28,attributionInk)
    if(attribution)body+=words(['Anonymous respondent · '+attribution.reference],x,1110,18,24,attributionInk)+words(['When Asian Voices Echo · Asian Voices Europe, 2024 · p. '+attribution.page],x,1140,17,24,attributionInk)
  } else if (design === 'testimony') {
    const pills = []
    let pillX = 68, pillRow = 0
    measure.font = '500 23px Arial'
    for (const tag of hashtags.split(' ').filter(Boolean)) {
      const width = Math.min(944, measure.measureText(tag).width)
      if (pillX + width > 1012 && pillX > 68) {pillRow++;pillX=68}
      pills.push({text:tag,x:pillX,row:pillRow,width});pillX+=width+25
    }
    const tagTop = 980 - pillRow * 62
    let size = 64, lines
    do {lines=wrap(text.trim(),size,944,messageWeight||600);if(lines.length*size*1.26 <= tagTop-485-65)break;size-=2}while(size>18)
    body = brand(68,60,220)
    body += experienceLabel((attribution||shared)?'I HAVE EXPERIENCED THIS TOO':'I HAVE A STORY TO TELL',68,311)
    body += words(lines,68,485,size,size*1.26,ink,messageWeight||600)
    body += pills.map(p=>`<text x="${p.x}" y="${tagTop+p.row*62+33}" fill="${attributionInk}" font-size="23" font-weight="500">${escape(p.text)}</text>`).join('')
    if(location && !personalStory)body+=words([(attribution?'My experience: ':'')+location],68,1082,21,26)
    body+=quoteDivider(68,1100,944)
    if(personalStory){
      const handle = signature.trim() ? '@'+signature.trim().replace(/^@+/, '') : publicationDate ? 'Anonymous' : ''
      const details = [handle,publicationDate,location].filter(Boolean).join(' · ')
      if(details)body+=words(wrap(details,21,944),68,1132,21,26,attributionInk)
    }
    if(attribution)body+=words(['Anonymous respondent · '+attribution.reference],68,1142,20,26,attributionInk,400)+words(['When Asian Voices Echo · Asian Voices Europe, 2024 · p. '+attribution.page],68,1175,18,26,attributionInk,400)
    if(signature && !personalStory)body+=`<text x="1012" y="1142" text-anchor="end" fill="${attributionInk}" font-size="21">${escape('@'+signature.trim().replace(/^@+/, ''))}</text>`
    body += `<rect x="0" y="1200" width="1080" height="150" fill="${paper}"/>`+footerPeople()
  } else {
    const pattern = design === 'pattern', x=pattern?120:80, width=pattern?840:920
    const foreground = pattern ? '#000000' : ink
    const tagLines=wrap(hashtags,23,width), tagY=attribution?(pattern?940:990):(pattern?1015:1060)
    let size=pattern?54:68, lines
    do { lines=wrap(text.trim(),size,width); if(lines.length*size*1.22<=tagY-(tagLines.length-1)*30-(pattern?495:450)-45)break;size-=2 } while(size>18)
    if(pattern)body=patternPeople()+`<g transform="translate(0 -16)"><rect x="64" y="200" width="952" height="1006" fill="#ffffff"/>`+brand(120,225,200,'#000000')
    else body=brand(80,65,240)+words(['ASIAN LIVES MATTER.'],650,101,21,26)+`<path d="M80 296H1000" stroke="${ink}" stroke-opacity=".25"/>`
    body+=experienceLabel((attribution||shared)?'I HAVE EXPERIENCED THIS TOO':'I HAVE A STORY TO TELL',x,pattern?420:366,foreground)+words(lines,x,pattern?495:450,size,size*1.22,foreground)+words(tagLines,x,tagY-(tagLines.length-1)*30,23,30,foreground)+words([location ? (attribution?'My experience: ':'')+location : ''],x,attribution?(pattern?1045:1080):(pattern?1100:1130),23,30,foreground)
    if(signature)body+=shared && !pattern ? `<text x="${x+width}" y="1158" text-anchor="end" fill="#666666" font-size="20">${escape('@'+signature.trim().replace(/^@+/, ''))}</text>` : words(['@'+signature.trim().replace(/^@+/, '')],x,pattern?1150:attribution?1068:1150,20,26,(shared||attribution)?'#666666':foreground)
    if(attribution) body+=words(['Anonymous respondent · '+attribution.reference],x,pattern?1040:1140,20,26,'#666666',400)+words(['When Asian Voices Echo · Asian Voices Europe, 2024 · p. '+attribution.page],x,pattern?1070:1170,20,26,'#666666',400)
    if(pattern)body+='</g>'
    if(!pattern)body+=(attribution?'':words(['I WILL NOT STAY SILENT.'],80,1200,28,34))+people(1260)
  }
  if(pageCount>1)body+=`<text x="${design==='pattern'?960:1012}" y="${design==='pattern'?249:165}" text-anchor="end" fill="${design==='pattern'?'#666666':attributionInk}" font-size="21">${pageNumber} / ${pageCount}</text>`
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350"><rect width="1080" height="1350" fill="${paper}"/><g font-family="Arial,Helvetica,sans-serif">${body}</g></svg>`
}
export const artworkUrl = svg => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
