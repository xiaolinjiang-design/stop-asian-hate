import { getPosterQrFrame } from './posterQrLayout'
import artwork from '../assets/solidarity/website-qr.svg?raw'

const paths = artwork.slice(artwork.indexOf('>') + 1, artwork.lastIndexOf('</svg>'))
export const websiteQr = (x, y, size) => `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 82 82" shape-rendering="crispEdges">${paths}</svg>`
export function websiteQrCaption(x, y, color) {
  return `<text x="${x}" y="${y}" font-family="Arial,Helvetica,sans-serif" font-size="11" text-anchor="middle" fill="${color}">SCAN TO LEARN MORE</text>`
}
export function websiteQrObject(design, position, captionColor = '#ffffff') {
  const frame = getPosterQrFrame(design,position)
  const {radius,captionOffset} = frame
  const content = radius
    ? `<circle cx="${radius}" cy="${radius}" r="${radius+.6}" fill="#ff0000"/><rect x="${radius*.3}" y="${radius*.3}" width="${radius*1.4}" height="${radius*1.4}" fill="#ffffff"/>${websiteQr(radius*.3,radius*.3,radius*1.4)}${captionOffset?`<text x="${radius}" y="${radius*2+captionOffset}" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="14" fill="#ffffff">SCAN TO LEARN MORE</text>`:''}`
    : `<g data-qr-background="true"><rect width="152" height="152" fill="#ffffff"/>${websiteQr(12,12,128)}</g>${websiteQrCaption(76,174,captionColor)}`
  return `<g data-website-qr="true" transform="translate(${frame.x} ${frame.y})">${content}</g>`
}
export const websiteQrBadge = (position, captionColor) => websiteQrObject('solidarity',position,captionColor)
