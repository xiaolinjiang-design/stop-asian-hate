// Preserve the original text exactly while preferring natural page breaks.
export function paginateStory(text, limit = 600) {
  const characters = typeof Intl.Segmenter === 'function'
    ? Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text), item => item.segment)
    : Array.from(text)
  const pages = []
  let start = 0
  while (start < characters.length) {
    let end = Math.min(start + limit, characters.length)
    if (end < characters.length) {
      const earliest = start + Math.floor(limit * .6)
      let boundary = -1
      for (let i = end - 1; i >= earliest; i--) {
        if (/\s/u.test(characters[i]) && /[.!?。！？\n]/u.test(characters[i - 1] || '')) { boundary = i + 1; break }
      }
      if (boundary < 0) {
        for (let i = end - 1; i >= earliest; i--) {
          if (/\s/u.test(characters[i])) { boundary = i + 1; break }
        }
      }
      if (boundary > start) end = boundary
    }
    pages.push(characters.slice(start, end).join(''))
    start = end
  }
  return pages.length ? pages : ['']
}

// Uncompressed ZIP keeps a multi-page download in one file, with no external service.
export async function posterArchive(files) {
  const encoder = new TextEncoder(), parts = [], directory = []
  let offset = 0, directorySize = 0
  for (const file of files) {
    const data = new Uint8Array(await file.arrayBuffer()), name = encoder.encode(file.name)
    let crc = 0xffffffff
    for (const byte of data) {
      crc ^= byte
      for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0)
    }
    crc = (crc ^ 0xffffffff) >>> 0
    const local = new Uint8Array(30 + name.length), view = new DataView(local.buffer)
    view.setUint32(0, 0x04034b50, true); view.setUint16(4, 20, true)
    view.setUint32(14, crc, true); view.setUint32(18, data.length, true); view.setUint32(22, data.length, true)
    view.setUint16(26, name.length, true); local.set(name, 30)
    const central = new Uint8Array(46 + name.length), entry = new DataView(central.buffer)
    entry.setUint32(0, 0x02014b50, true); entry.setUint16(4, 20, true); entry.setUint16(6, 20, true)
    entry.setUint32(16, crc, true); entry.setUint32(20, data.length, true); entry.setUint32(24, data.length, true)
    entry.setUint16(28, name.length, true); entry.setUint32(42, offset, true); central.set(name, 46)
    parts.push(local, data); directory.push(central); offset += local.length + data.length; directorySize += central.length
  }
  const end = new Uint8Array(22), endView = new DataView(end.buffer)
  endView.setUint32(0, 0x06054b50, true); endView.setUint16(8, files.length, true); endView.setUint16(10, files.length, true)
  endView.setUint32(12, directorySize, true); endView.setUint32(16, offset, true)
  return new File([...parts, ...directory, end], 'stop-asian-hate-posters.zip', { type: 'application/zip' })
}
