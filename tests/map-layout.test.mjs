import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {JSDOM} from 'jsdom'

test('the map keeps full viewport sizing when MapLibre CSS loads after the page styles',async()=>{
 const dom=new JSDOM('<html><head></head><body><section class="living-map"><div class="living-map-canvas maplibregl-map"></div></section></body></html>')
 try{
  for(const path of ['../src/living-map.css','../node_modules/maplibre-gl/dist/maplibre-gl.css']){
   const style=dom.window.document.createElement('style')
   style.textContent=await readFile(new URL(path,import.meta.url),'utf8')
   dom.window.document.head.appendChild(style)
  }
  const style=dom.window.getComputedStyle(dom.window.document.querySelector('.living-map-canvas'))
  assert.equal(style.position,'absolute')
  assert.equal(style.width,'100%')
  assert.equal(style.height,'100%')
 }finally{dom.window.close()}
})
