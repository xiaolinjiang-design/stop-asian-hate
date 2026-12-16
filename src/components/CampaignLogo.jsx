import logo from '../../public/assets/stop-asian-hate-logo.svg?raw'

const artwork = logo.slice(logo.indexOf('>') + 1, logo.lastIndexOf('</svg>'))

export default function CampaignLogo() {
  return <svg className="campaign-logo" role="img" aria-label="Stop Asian Hate" viewBox="0 0 90.93 59.42" dangerouslySetInnerHTML={{ __html: artwork }} />
}
