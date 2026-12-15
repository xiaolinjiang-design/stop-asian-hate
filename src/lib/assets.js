// Standalone exports embed the same assets; normal Vite builds use public files.
const embedded = document.getElementById('embedded-assets')
const assets = embedded ? JSON.parse(embedded.textContent) : null
export function assetUrl(filename) { return assets?.[filename] || `${import.meta.env.BASE_URL}assets/${filename}` }
