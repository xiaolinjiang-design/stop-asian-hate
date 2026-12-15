import { useSyncExternalStore } from 'react'
let reports = []
const listeners = new Set()
const subscribe = listener => { listeners.add(listener); return () => listeners.delete(listener) }
export const useReports = () => useSyncExternalStore(subscribe, () => reports)
export function addReport(report) {
  reports = [...reports, { ...report, id: crypto.randomUUID() }]
  listeners.forEach(listener => listener())
}
export function removeReport(id) {
  reports = reports.filter(report => report.id !== id)
  listeners.forEach(listener => listener())
}
export async function loadGeography(signal) {
  const embedded = document.getElementById('embedded-geography')
  if (embedded) return JSON.parse(embedded.textContent)
  const response = await fetch(`${import.meta.env.BASE_URL}assets/world.geojson`, { signal })
  if (!response.ok) throw new Error('Locations could not load. Please try again.')
  return response.json()
}
// Adapted from AVE, When Asian Voices Echo (2024), questionnaire Q19, p. 64.
export const categories = [
  'Being ignored or excluded',
  'Disregard for cultural beliefs, practices or customs',
  'Verbal harassment',
  'Racist name-calling or racial jokes',
  'Remarks about physical features',
  'Physical abuse',
  'Sexual or gender-based remarks or abuse',
]
