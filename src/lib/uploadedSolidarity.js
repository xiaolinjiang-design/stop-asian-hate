import logoPoster from '../assets/solidarity/bordered-logo.png?inline'
import jackyPoster from '../assets/solidarity/bordered-jacky.png?inline'
import livesPoster from '../assets/solidarity/bordered-lives.png?inline'
import livesTypePoster from '../assets/solidarity/bordered-lives-type.png?inline'
import rightsPoster from '../assets/solidarity/bordered-rights.png?inline'

export const uploadedSolidarityTemplates = [
  ['bordered-logo', 'Stop Asian Hate · Red border'],
  ['bordered-no-violence', 'No more violence · Red border'],
  ['bordered-jacky', 'We are Jacky · Red border'],
  ['bordered-lives', 'Asian lives matter · Red border'],
  ['bordered-lives-type', 'Asian lives matter · Typography'],
  ['bordered-rights', 'Our rights are not optional · Red border'],
]

const posters = {
  'bordered-logo': { image: logoPoster },
  'bordered-no-violence': { image: logoPoster, noViolence: true },
  'bordered-jacky': { image: jackyPoster },
  'bordered-lives': { image: livesPoster },
  'bordered-lives-type': { image: livesTypePoster },
  'bordered-rights': { image: rightsPoster },
}
const escape = text => text.replace(/[&<>"']/g, character => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&apos;' }[character]))

export function uploadedSolidarityArtwork(design, signature = '', white = false) {
  const poster = posters[design]
  if (!poster) return null
  const { image } = poster
  const imageElement = `<image href="${image}" width="1080" height="1350"/>${poster.noViolence ? '<g id="no-more-violence"><rect x="140" y="300" width="800" height="680" fill="#000000"/><g font-family="Arial,Helvetica,sans-serif" font-weight="700" text-anchor="middle" fill="#ffffff"><text x="540" y="620" font-size="132">NO MORE</text><text x="540" y="775" font-size="132">VIOLENCE</text></g></g>' : ''}`
  const artwork = white
    ? `<defs><filter id="white-poster" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0 -1 0 0 1 -1 0 0 0 1 -1 0 0 0 1 0 0 0 1 0"/></filter></defs><g filter="url(#white-poster)">${imageElement}</g>`
    : imageElement
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">${artwork}${signature ? `<text transform="translate(143 1275) rotate(-90)" font-family="Arial,Helvetica,sans-serif" font-size="16" fill="${white ? '#000000' : '#ffffff'}">${escape('@' + signature.trim().replace(/^@+/, ''))}</text>` : ''}</svg>`
}
