const bordered = {
  'bordered-logo': { x:456.48, y:1135.8, width:165.12, height:203.12, radius:82.56, captionOffset:24 },
  'bordered-jacky': { x:457.08, y:1177.74, width:165.24, height:165.24, radius:82.62 },
  'bordered-lives': { x:427.08, y:1110.12, width:231.96, height:231.96, radius:115.98 },
  'bordered-rights': { x:475.32, y:1128.84, width:165.12, height:209.12, radius:82.56, captionOffset:30 },
}
export function clampQrPosition(position, frame) {
  return {
    x: Math.min(1080-frame.width, Math.max(0, Number.isFinite(position.x)?position.x:frame.x)),
    y: Math.min(1350-frame.height, Math.max(0, Number.isFinite(position.y)?position.y:frame.y)),
  }
}
export function getPosterQrFrame(design, position) {
  const frame = bordered[design] || {x:860,y:1046,width:152,height:178}
  return {...frame, ...clampQrPosition(position || frame, frame)}
}
