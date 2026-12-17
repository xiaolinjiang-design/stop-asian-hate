import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGalleryCache } from '../src/lib/galleryCache.js'
import { uploadPosterPages } from '../supabase/functions/_shared/uploadPages.js'

const tick = () => new Promise(resolve=>setTimeout(resolve,0))
test('gallery reuses fresh pages, coalesces concurrent reads and expires or invalidates them',async()=>{
 let calls=0,time=0
 const cache=createGalleryCache(async(offset,kind)=>({call:++calls,offset,kind}),{ttl:30,now:()=>time})
 const [first,second]=await Promise.all([cache.load(),cache.load()]);assert.equal(calls,1);assert.equal(first,second)
 assert.equal(await cache.load(),first);assert.equal(cache.peek(),first)
 await cache.load(0,'quote');assert.equal(calls,2)
 time=31;assert.equal(cache.peek(),null);await cache.load();assert.equal(calls,3)
 cache.clear();assert.equal(cache.peek(),null);await cache.load();assert.equal(calls,4)
})
test('failed or invalidated in-flight gallery requests do not poison the cache',async()=>{
 let fail=true
 const retry=createGalleryCache(async()=>{if(fail)throw Error('offline');return {posters:[]}})
 await assert.rejects(retry.load(),/offline/);fail=false;await retry.load()
 let finish
 const stale=createGalleryCache(()=>new Promise(resolve=>{finish=resolve}))
 const pending=stale.load();await tick();stale.clear();finish({posters:['old']});await pending
 assert.equal(stale.peek(),null)
})
test('five poster pages start three uploads together, retain page order and use two batches',async()=>{
 const uploaded=[],waiting=[];let active=0,maxActive=0
 const storage={upload:(path)=>new Promise(resolve=>{active++;maxActive=Math.max(active,maxActive);waiting.push({path,done:()=>{active--;resolve({error:null})}})})}
 const result=uploadPosterPages([1,2,3,4,5],{storage,id:'test',uploaded})
 assert.equal(waiting.length,3)
 // Deliberately complete in reverse order.
 for(const item of [...waiting].reverse())item.done()
 await tick();assert.equal(waiting.length,5);waiting[4].done();waiting[3].done()
 const paths=await result;assert.equal(maxActive,3);assert.deepEqual(paths.map(path=>path.split('/').at(-1)),['01.png','02.png','03.png','04.png','05.png'])
 assert.equal(uploaded.length,5)
})
test('upload failure waits for sibling uploads before cleanup can see all successful files',async()=>{
 const uploaded=[];let finishSlow
 const storage={upload:async path=>{
   if(path.endsWith('02.png'))return {error:Error('failed')}
   if(path.endsWith('03.png'))await new Promise(resolve=>{finishSlow=resolve})
   return {error:null}
 }}
 let settled=false
 const result=uploadPosterPages([1,2,3,4],{storage,id:'test',uploaded}).catch(error=>{settled=true;throw error})
 await tick();assert.equal(settled,false);finishSlow()
 await assert.rejects(result,/failed/)
 assert.deepEqual(uploaded.map(path=>path.split('/').at(-1)).sort(),['01.png','03.png'])
})
