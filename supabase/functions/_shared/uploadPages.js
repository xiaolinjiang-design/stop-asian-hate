export async function uploadPosterPages(images, { storage, id, uploaded, concurrency = 3 }) {
  const attempt = crypto.randomUUID(), paths = new Array(images.length)
  for (let start = 0; start < images.length; start += concurrency) {
    const batch = images.slice(start, start + concurrency)
    const results = await Promise.allSettled(batch.map(async (image, offset) => {
      const index = start + offset
      const path = `${id}/${attempt}/${String(index + 1).padStart(2, '0')}.png`
      const { error } = await storage.upload(path, image, { contentType: 'image/png', upsert: false, cacheControl: '31536000' })
      if (error) throw error
      uploaded.push(path)
      paths[index] = path
    }))
    const failed = results.find(result => result.status === 'rejected')
    if (failed) throw failed.reason
  }
  return paths
}
