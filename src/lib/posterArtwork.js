import logo from '../../public/assets/stop-asian-hate-logo.svg?raw'

const escape = value => value.replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[character]))
export function posterArtwork(text, hashtags, location, { design = 'testimony', light = false, shared = false, attribution = null, signature = '', personalStory = false, pageNumber = 1, pageCount = 1 } = {}) {
  const ink = light ? '#000000' : '#ffffff', paper = light ? '#ffffff' : '#000000'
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
  const brand = (x,y,width,color=ink) => logo.replace('<svg ', `<svg x="${x}" y="${y}" width="${width}" height="${width*59.42/90.93}" `).replaceAll('currentColor',color)
  const people = (y, rows=1, spacing=76) => '<g fill="#ff0000">'+Array.from({length: rows},(_,r)=>Array.from({length: 17},(_,i)=>{const x=i*spacing-18;return `<circle cx="${x}" cy="${y+r*180}" r="17"/><rect x="${x-10}" y="${y+r*180+30}" width="20" height="130"/>`}).join('')).join('')+'</g>'
  const footerPeople = () => '<g fill="#ff0000">'+Array.from({length:14},(_,i)=>{const x=58+i*(964/13);return `<circle cx="${x}" cy="1224" r="15"/><rect x="${x-9}" y="1250" width="18" height="85"/>`}).join('')+'</g>'
  const patternPeople = () => '<g fill="#ff0000">'+Array.from({length:9},(_,row)=>Array.from({length:17},(_,column)=>{const x=22+column*74,y=30+row*201;return `<circle cx="${x}" cy="${y}" r="17"/><rect x="${x-10}" y="${y+30}" width="20" height="130"/>`}).join('')).join('')+'</g>'

  let body = ''
  const newSlogans = {
    jacky: ['WE ARE', 'JACKY.'],
    silence: ['SILENCE', 'WILL NOT', 'PROTECT US.'],
    boundaries: ['Asian men are not', 'your punching bags.', 'Asian women are not', 'your fetishes.'],
    patience: ['Do not mistake', 'our patience', 'for a lack of', 'expectations.'],
    loud: ['LET’S BE', 'LOUD AND', 'AGGRESSIVE.'],
    'justice-age': ['OLD ENOUGH', 'TO KILL,', 'OLD ENOUGH', 'TO JAIL.'],
  }
  if (design === 'stand-together') {
    body = '<g fill="#ff0000"><circle cx="540" cy="170" r="27"/><rect x="524" y="216" width="32" height="150"/></g>'
      + `<text x="540" y="550" text-anchor="middle" fill="${ink}" font-size="184" font-weight="700">STAND</text>`
      + '<g fill="#ff0000">'+Array.from({length:12},(_,column)=>{const x=column*100-10;return `<circle cx="${x}" cy="650" r="23"/><rect x="${x-14}" y="690" width="28" height="165"/>`}).join('')+'</g>'
      + `<text x="540" y="1050" text-anchor="middle" fill="${ink}" font-size="184" font-weight="700">WITH</text><text x="540" y="1240" text-anchor="middle" fill="${ink}" font-size="184" font-weight="700">YOU</text>`
    if(signature)body+=`<text x="540" y="1320" text-anchor="middle" fill="${attributionInk}" font-size="23">${escape('Shared by '+signature)}</text>`
  } else if (design === 'identity-white'  || design === 'identity-black') {
    const identityInk = ink
    body = brand(180,115,720,identityInk)
    body += '<g fill="#ff0000">'+Array.from({length:4},(_,row)=>Array.from({length:16},(_,column)=>{
      const x=30+column*70+(row%2?-35:0), y=660+row*183
      return `<circle cx="${x}" cy="${y}" r="19"/><rect x="${x-11}" y="${y+33}" width="22" height="118"/>`
    }).join('')).join('')+'</g>'
    if(signature)body+=`<rect x="0" y="1290" width="1080" height="60" fill="${paper}"/>`+words(['Shared by '+signature],60,1328,23,28,identityInk)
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
      + words(['ASIAN LIVES MATTER.'],80,1080,27,34,ink,700)
      + words(signature?['Shared by '+signature]:[],80,1150,23,28)
      + people(1220)
  } else if (design === 'rights') {
    body = brand(80,65,230)+words(['Our fear','is real.'],80,380,105,112,ink,700)+words(['Our anger','is justified.'],80,650,105,112,ink,700)+words(['Our rights are','not optional.'],80,920,105,112,ink,700)+people(1220)+words(signature?['Shared by '+signature]:[],80,1160,23,28)
  } else if (design === 'solidarity') {
    body = brand(80,65,220)+words(['I STAND'],80,455,146,160,ink,700)+people(560)+words(['WITH YOU.'],80,945,146,160,ink,700)+words(['Anti-Asian racism deserves a response.','Listen. Speak up. Challenge the excuses.'],80,1060,32,46)+words(signature?['Shared by '+signature]:[],80,1265,23,28)
  } else if (design === 'testimony') {
    const pills = []
    let pillX = 68, pillRow = 0
    measure.font = '500 23px Arial'
    for (const tag of hashtags.split(' ').filter(Boolean)) {
      const width = Math.min(944, measure.measureText(tag).width + 50)
      if (pillX + width > 1012 && pillX > 68) {pillRow++;pillX=68}
      pills.push({text:tag,x:pillX,row:pillRow,width});pillX+=width+12
    }
    const tagTop = 980 - pillRow * 62
    let size = 64, lines
    do {lines=wrap(text.trim(),size,944,600);if(lines.length*size*1.26 <= tagTop-485-65)break;size-=2}while(size>18)
    body = brand(68,60,220)
    body += `<text x="1012" y="87" text-anchor="end" fill="${ink}" font-size="23" font-weight="600" letter-spacing="3">ASIAN LIVES</text><text x="1012" y="119" text-anchor="end" fill="${ink}" font-size="23" font-weight="600" letter-spacing="3">MATTER.</text>`
    body += `<path d="M68 303H115" stroke="#ff2920" stroke-width="6"/><text x="138" y="311" fill="${ink}" font-size="21" font-weight="600" letter-spacing="3">${attribution?'I RECOGNISE THIS EXPERIENCE':shared?'THIS HAPPENED TO ME TOO':'I HAVE A STORY TO TELL'}</text>`
    body += words(lines,68,485,size,size*1.26,ink,600)
    body += pills.map(p=>`<text x="${p.x}" y="${tagTop+p.row*62+33}" fill="${ink}" font-size="23" font-weight="500">${escape(p.text)}</text>`).join('')
    if(signature)body+=words(['Shared by '+signature],68,location?1040:1062,21,26)
    if(location)body+=words([(attribution?'My experience: ':'')+location],68,1082,21,26)
    body+=`<path d="M68 1100H1012" stroke="${ink}" stroke-opacity=".18"/>`
    if(attribution)body+=words(['Anonymous respondent'],68,1142,22,28,attributionInk,400)+words([attribution.reference],68,1175,22,28,attributionInk,400)+`<text x="1012" y="1142" text-anchor="end" fill="${attributionInk}" font-size="22" font-weight="400">When Asian Voices Echo</text><text x="1012" y="1175" text-anchor="end" fill="${attributionInk}" font-size="22" font-weight="400">Asian Voices Europe, 2024 · p. ${attribution.page}</text>`
    else if(!personalStory)body+=words(['My experience deserves to be heard.'],68,1142,24,30)
    body += `<rect x="0" y="1200" width="1080" height="150" fill="${paper}"/>`+footerPeople()
  } else {
    const pattern = design === 'pattern', x=pattern?120:80, width=pattern?840:920
    const foreground = pattern ? '#000000' : ink
    const tagLines=wrap(hashtags,23,width), tagY=attribution?(pattern?940:990):(pattern?1015:1060)
    let size=pattern?54:68, lines
    do { lines=wrap(text.trim(),size,width); if(lines.length*size*1.22<=tagY-(tagLines.length-1)*30-(pattern?495:450)-45)break;size-=2 } while(size>18)
    if(pattern)body=patternPeople()+`<rect x="64" y="190" width="952" height="1005" fill="#ffffff"/>`+brand(120,225,200,'#000000')
    else body=brand(80,65,240)+words(['ASIAN LIVES MATTER.'],650,101,21,26)+`<path d="M80 296H1000" stroke="${ink}" stroke-opacity=".25"/>`
    body+=words([attribution?'I RECOGNISE THIS EXPERIENCE.':shared?'THIS HAPPENED TO ME TOO.':'I HAVE A STORY TO TELL.'],x,pattern?420:366,21,26,foreground)+words(lines,x,pattern?495:450,size,size*1.22,foreground)+words(tagLines,x,tagY-(tagLines.length-1)*30,23,30,foreground)+words([location ? (attribution?'My experience: ':'')+location : ''],x,attribution?(pattern?1045:1080):(pattern?1100:1130),23,30,foreground)
    if(signature)body+=words(['Shared by '+signature],x,attribution?1068:1150,20,26,foreground)
    if(attribution) body+=words(['Anonymous respondent · '+attribution.reference],x,pattern?1095:1140,20,26,'#666666',400)+words(['When Asian Voices Echo · Asian Voices Europe, 2024 · p. '+attribution.page],x,pattern?1125:1170,20,26,'#666666',400)
    if(!pattern)body+=(attribution?'':words(['I WILL NOT STAY SILENT.'],80,1200,28,34))+people(1260)
  }
  if(pageCount>1)body+=`<text x="${design==='pattern'?960:1012}" y="${design==='pattern'?265:165}" text-anchor="end" fill="${design==='pattern'?'#666666':attributionInk}" font-size="21">${pageNumber} / ${pageCount}</text>`
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350"><rect width="1080" height="1350" fill="${paper}"/><g font-family="Arial,Helvetica,sans-serif">${body}</g></svg>`
}
export const artworkUrl = svg => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
