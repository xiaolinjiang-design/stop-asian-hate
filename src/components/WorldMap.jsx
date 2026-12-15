import { useEffect, useRef, useState } from 'react'
import * as echarts from 'echarts/core'
import { MapChart } from 'echarts/charts'
import { TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import { Button } from '@/components/ui/button'
import { coverage, coverageLabel } from '@/lib/data'

echarts.use([MapChart, TooltipComponent, CanvasRenderer])
const escapeHTML = text => text.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

export function WorldMap({ layer, country, source, coverageFilter, geography, onGeography, onCountryChange, presentation = false, reports = [] }) {
  const container = useRef(null)
  const instance = useRef(null)
  const [error, setError] = useState('')
  const onCountry = useRef(onCountryChange)
  onCountry.current = onCountryChange

  useEffect(() => {
    const abort = new AbortController()
    let disposed = false
    async function load() {
      try {
        let data = geography
        if (!data) {
          const embedded = document.getElementById('embedded-geography')
          if (embedded) data = JSON.parse(embedded.textContent)
          else {
            const response = await fetch(`${import.meta.env.BASE_URL}assets/world.geojson`, { signal: abort.signal })
            if (!response.ok) throw new Error('Map geography could not be loaded.')
            data = await response.json()
          }
        }
        if (disposed) return
        echarts.registerMap('missing-picture-world', data)
        instance.current = echarts.init(container.current, null, { renderer: 'canvas' })
        instance.current.on('click', params => { if (params.componentType === 'series') onCountry.current(params.name) })
        onGeography(data)
      } catch (err) {
        if (!disposed && err.name !== 'AbortError') setError(err.message)
      }
    }
    load()
    const resize = new ResizeObserver(() => instance.current?.resize())
    resize.observe(container.current)
    return () => { disposed = true; abort.abort(); resize.disconnect(); instance.current?.dispose(); instance.current = null }
  }, [onGeography])

  useEffect(() => {
    const chart = instance.current
    if (!chart || !geography) return
    const data = geography.features.filter(f => f.properties.name !== 'Antarctica').map(feature => {
      const name = feature.properties.name, entry = coverage[name], status = entry?.status || 'unassessed'
      const matches = (!country || country === name) && (source === 'all' || entry?.sources.includes(source)) && (coverageFilter === 'all' || coverageFilter === status)
      let fill = '#dfe3d8', decal = { symbol: 'circle', symbolSize: .7, color: '#a5afa2', dashArrayX: [1, 9], dashArrayY: [1, 9] }
      if (layer !== 'reports' && layer !== 'incidents' && matches && status === 'specific') { fill = '#54735a'; decal = null }
      if (layer !== 'reports' && layer !== 'incidents' && matches && status === 'partial') { fill = '#b0c6b1'; decal = { symbol: 'rect', symbolSize: 1, color: '#607c65', dashArrayX: [1, 0], dashArrayY: [1, 5], rotation: -Math.PI / 4 } }
      if (!matches) fill = '#eaebe3'
      const count = reports.filter(r => r.country === name).length
      if (layer === 'reports') { fill = count ? '#a3bfa5' : '#dfe3d8'; decal = null }
      return { name, ...(layer === 'reports' ? { label: { show: count > 0, formatter: `● ${count}`, color: '#222222', fontFamily: 'Inter Display', fontSize: 15, fontWeight: 600 } } : {}), value: status === 'specific' ? 2 : status === 'partial' ? 1 : 0, itemStyle: { areaColor: fill, decal }, emphasis: { itemStyle: { areaColor: fill } }, select: { itemStyle: { areaColor: fill, decal, borderColor: '#222222', borderWidth: 1.7 } }, selected: country === name }
    })
    chart.setOption({
      animationDuration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 900,
      animationEasing: 'quarticOut',
      tooltip: { backgroundColor: '#222222', borderWidth: 0, textStyle: { color: '#f4efe5', fontFamily: 'Inter Display', fontSize: 13 }, formatter: p => `${escapeHTML(p.name)}<br>${layer === 'reports' ? `${reports.filter(r => r.country === p.name).length} shared experiences` : layer === 'incidents' ? 'No incident-level records imported' : coverageLabel[coverage[p.name]?.status || 'unassessed']}` },
      series: [{ type: 'map', map: 'missing-picture-world', roam: presentation ? 'move' : true, scaleLimit: { min: 1, max: 12 }, ...(presentation ? { layoutCenter: ['50%', '52%'], layoutSize: '120%' } : { layoutCenter: ['50%', '50%'], layoutSize: '100%' }), boundingCoords: [[-180, 85], [180, -60]], selectedMode: 'single', itemStyle: { borderColor: '#f4efe5', borderWidth: .6 }, emphasis: { label: { show: true, fontFamily: 'Inter Display', fontSize: 12, color: '#222222', textBorderColor: '#f4efe5', textBorderWidth: 3 }, itemStyle: { borderColor: '#222222', borderWidth: 1.2 } }, select: { label: { show: false }, itemStyle: { borderColor: '#222222', borderWidth: 1.7 } }, data }],
    })
  }, [geography, layer, country, source, coverageFilter, presentation, reports])

  function zoom(factor) {
    const chart = instance.current
    if (!chart) return
    const current = chart.getOption().series[0].zoom || 1
    chart.setOption({ series: [{ zoom: Math.max(1, Math.min(12, current * factor)) }] })
  }
  return <div className="map-area">
    <div id={presentation ? 'hero-world-map' : 'world-map'} ref={container} role="img" aria-label={presentation ? 'Draggable world map of reviewed source coverage, not incident locations. Source details are available in Data Sources.' : layer === 'reports' ? 'Shared experiences by country. Select a country or use the location selector to read contributions.' : 'Interactive world source-coverage map.'} />
    {error && <div className="empty-state" role="status">The map could not load. Use the reviewed-source list instead. {error}</div>}
    <div className="map-controls"><Button variant="outline" size="icon" aria-label="Zoom in" onClick={() => zoom(1.5)}>+</Button><Button variant="outline" size="icon" aria-label="Zoom out" onClick={() => zoom(1 / 1.5)}>−</Button><Button variant="outline" id="map-reset" onClick={() => instance.current?.setOption({ series: [{ center: null, zoom: 1 }] })}>Reset view</Button></div>
    <p className="map-help">{presentation ? 'Drag to pan · Use + / − to zoom' : 'Drag to pan · Scroll to zoom · Select a country'}</p>
  </div>
}
