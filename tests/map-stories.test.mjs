import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {PGlite} from '@electric-sql/pglite'
import {approximatePoint,mapCategories,mapConsent,validateMapStory} from '../supabase/functions/_shared/mapStoryRules.js'
import {createMapStoriesHandler} from '../supabase/functions/_shared/mapStories.js'
import {researchQuotes} from '../src/lib/researchQuotes.js'

const id='117a6803-9afd-4fc4-a3a1-766ac9b3a1dd',token='a'.repeat(64)
const fields=()=>({action:'publish',id,removalToken:token,story:'My experience.',signature:'@nickname',place:'Berlin',lng:13.40495,lat:52.520008,categories:[],consent:mapConsent})
const req=body=>new Request('https://project.supabase.co/functions/v1/map-stories',{method:'POST',headers:{'content-type':'application/json',origin:'https://stop-asian-hate.vercel.app','x-forwarded-for':'192.0.2.12'},body:JSON.stringify(body)})
function server({allowed=true,fail=false}={}){
 const ownership=new Map(),stories=new Map(),reports=[],calls=[]
 const admin={
  from(table){return{
   select(){const filters={};return{eq(key,value){filters[key]=value;return this},async maybeSingle(){if(table==='map_story_ownership')return{data:ownership.get(filters.story_id)||null};return{data:stories.get(filters.id)?.status==='published'?{id:filters.id}:null}}}},
   update(values){return{async eq(_key,id){Object.assign(stories.get(id),values);return{error:null}}}},
   async upsert(value){reports.push(value);return{error:null}},
  }},
  async rpc(name,args){calls.push({name,args});if(name==='reserve_community_submission')return{data:allowed};if(fail)return{error:{code:'XX000'}};ownership.set(args.story_id,{removal_hash:args.token_hash,fingerprint:args.content_fingerprint});stories.set(args.story_id,{...args,status:'published'});return{data:args.story_id}},
 }
 return {handle:createMapStoriesHandler({admin,ipSalt:'test-only'}),ownership,stories,reports,calls}
}
test('map categories come from the report and coordinates are rounded before publication',()=>{
 assert.deepEqual(mapCategories,[...new Set(researchQuotes.map(item=>item.category))])
 assert.deepEqual(approximatePoint({lng:13.40495,lat:52.520008}),{lng:13.4,lat:52.52})
 const data=validateMapStory({...fields(),categories:[mapCategories[0],mapCategories[0]]})
 assert.deepEqual(data.categories,[mapCategories[0]])
 for(const value of [null,{}, {...fields(),lat:91},{...fields(),lat:'52.5'},{...fields(),categories:['invented']},{...fields(),consent:''},{...fields(),story:' '},{...fields(),story:'x'.repeat(8001)},{...fields(),signature:'x'.repeat(41)},{...fields(),removalToken:'bad'},{...fields(),website:'spam'}]) assert.throws(()=>validateMapStory(value))
})
test('immediate publication is idempotent and conflicting retries cannot overwrite a story',async()=>{
 const s=server();assert.equal((await s.handle(req(fields()))).status,201)
 const saved=s.stories.get(id);assert.equal(saved.longitude,13.4);assert.equal(saved.latitude,52.52);assert.equal(saved.status,'published')
 assert.equal((await s.handle(req(fields()))).status,200)
 assert.equal(s.calls.filter(item=>item.name==='publish_map_story').length,1)
 assert.equal((await s.handle(req({...fields(),story:'Changed'}))).status,409)
 assert.ok(!JSON.stringify(s.calls).includes('192.0.2.12'));assert.ok(!JSON.stringify(s.calls).includes(token))
})
test('rate limits and database failures never claim publication',async()=>{
 const limited=server({allowed:false});assert.equal((await limited.handle(req(fields()))).status,429);assert.equal(limited.stories.size,0)
 assert.equal((await server({fail:true}).handle(req(fields()))).status,503)
})
test('only the private removal token can remove a story and reports keep it published',async()=>{
 const s=server();await s.handle(req(fields()))
 assert.equal((await s.handle(req({action:'report',id,reason:'privacy'}))).status,200)
 assert.equal(s.reports.length,1);assert.equal(s.stories.get(id).status,'published')
 assert.equal((await s.handle(req({action:'remove',id,removalToken:'b'.repeat(64)}))).status,403)
 assert.equal(s.stories.get(id).status,'published')
 assert.equal((await s.handle(req({action:'remove',id,removalToken:token}))).status,200)
 assert.equal(s.stories.get(id).status,'removed');assert.equal(s.stories.get(id).signature,'')
})
test('unsupported origins, malformed bodies and oversized requests cannot publish',async()=>{
 const s=server();const invalid=req(fields());invalid.headers.set('origin','https://unrelated.example');assert.equal((await s.handle(invalid)).status,403)
 assert.equal((await s.handle(req(null))).status,400)
 assert.equal((await s.handle(req({padding:'x'.repeat(46000)}))).status,413)
 const options=await s.handle(new Request('https://example.org',{method:'OPTIONS',headers:{origin:'http://localhost:4173'}}));assert.equal(options.status,204)
 assert.equal(s.stories.size,0)
})
test('map database keeps credentials private, hides removed stories and serializes retries',async()=>{
 const db=new PGlite()
 try{
  await db.exec('create role anon;create role authenticated;create role service_role bypassrls;')
  await db.exec(await readFile(new URL('../supabase/migrations/20261222090000_living_map.sql',import.meta.url),'utf8'))
  const publish=async(hash='c'.repeat(64))=>db.query("select publish_map_story($1,'A story','@nickname','Berlin',13.40495,52.520008,array[]::text[],$2,$3)",[id,'b'.repeat(64),hash])
  await publish();await publish();assert.equal((await db.query('select count(*)::int as n from map_stories')).rows[0].n,1)
  await assert.rejects(publish('d'.repeat(64)),/submission_conflict/)
  await db.exec('set role anon')
  assert.equal((await db.query('select id,story,place,lng,lat,categories from map_stories')).rows.length,1)
  await assert.rejects(db.query('select * from map_story_ownership'),/permission denied/)
  await assert.rejects(db.query('select * from map_story_reports'),/permission denied/)
  await assert.rejects(db.query('delete from map_stories'),/permission denied/)
  await assert.rejects(db.query("update map_stories set story='bad'"),/permission denied/)
  await assert.rejects(publish(),/permission denied/)
  await db.exec("reset role; update map_stories set status='hidden';set role anon")
  assert.equal((await db.query('select id,story from map_stories')).rows.length,0)
 }finally{await db.close()}
})
