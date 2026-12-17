import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'
import { readRouteHash } from '../src/lib/routes.js'
import { researchQuotes } from '../src/lib/researchQuotes.js'
import { canOfferCommunityShare } from '../src/lib/communityRules.js'
import { createShareStoryHandler } from '../supabase/functions/_shared/shareStory.js'
import { validatePng, maxRequestBytes } from '../supabase/functions/_shared/communityValidation.js'

const id = '117a6803-9afd-4fc4-a3a1-766ac9b3a1dd'
function png(width = 1080, height = 1350) {
  const bytes = new Uint8Array(40)
  bytes.set([137,80,78,71,13,10,26,10]);bytes.set(new TextEncoder().encode('IHDR'),12)
  const view = new DataView(bytes.buffer);view.setUint32(16,width);view.setUint32(20,height)
  return bytes
}
function request(overrides = {}, pages = 2) {
  const form = new FormData()
  for (const [key,value] of Object.entries({id,story:'My personal story.',signature:'Lin',consent:'public-gallery-v2',kind:'story',design:'testimony',light:'true',...overrides})) form.set(key,value)
  for(let index=0;index<pages;index++) form.append('posters',new File([png()],`${index}.png`,{type:'image/png'}))
  return new Request('https://project.supabase.co/functions/v1/share-story',{method:'POST',body:form,headers:{origin:'https://xiaolinjiang-design.github.io','x-forwarded-for':'192.0.2.1'}})
}
function backend({allowed=true,failUpload=0,failInsert=false,uncertainCommit=false} = {}) {
  const rows = new Map(), groups = new Map(), uploads=[], removed=[], rates=[]
  const admin = {
    from: () => ({select:()=>({eq:(_column,value)=>({maybeSingle:async()=>({data:rows.get(value)||null,error:null})})})}),
    rpc:async(name,args)=>{
      if(name==='reserve_community_submission'){rates.push(args);return {data:allowed,error:null}}
      if(failInsert)return {error:{code:'XX000'}}
      let group=groups.get(args.group_key),kept=!group
      if(!group){group={id:args.submission_id,image_paths:args.paths,count:0,contributors:new Set()};groups.set(args.group_key,group)}
      if(!group.contributors.has(args.contributor_key)){group.count++;group.contributors.add(args.contributor_key)}
      rows.set(args.submission_id,{id:args.submission_id,poster_id:group.id,submission_hash:args.fingerprint,image_paths:group.image_paths,consent_version:'public-gallery-v2'})
      if(uncertainCommit)return {data:null,error:{message:'Connection interrupted'}}
      return {data:{id:group.id,kept_images:kept},error:null}
    },
    storage:{from:()=>({upload:async(path,bytes,options)=>{
      if(failUpload && uploads.length+1===failUpload)return {error:{code:'upload_failed'}}
      uploads.push({path,bytes,options});return {error:null}
    },remove:async paths=>{removed.push(...paths);return {error:null}}})},
  }
  return {handle:createShareStoryHandler({admin,ipSalt:'test-only-salt'}),rows,groups,uploads,removed,rates}
}

test('sharing eligibility includes original stories and signed quotes only',()=>{
  assert.equal(canOfferCommunityShare('story',false,'Hello'),true)
  assert.equal(canOfferCommunityShare('research',false,'Quote','Lin'),true)
  for(const [mode,share,text,signature] of [['story',true,'Hello',''],['research',false,'Quote',' '],['solidarity',false,'Message','Lin'],['story',false,'  ','']]) assert.equal(canOfferCommunityShare(mode,share,text,signature),false)
})
test('malformed URL fragments fall back instead of crashing the page',()=>{
  assert.equal(readRouteHash('#%E0%A4%A'),'story');assert.equal(readRouteHash('#gallery'),'gallery')
})
test('duplicate signed quote designs are grouped while signatures and retries do not inflate counts',async()=>{
  const server=backend(),quote=researchQuotes[1]
  const fields={kind:'quote',story:quote.quote,quoteReference:quote.reference}
  const first=await server.handle(request(fields,1));assert.equal(first.status,201)
  const same=await server.handle(request({...fields,id:crypto.randomUUID()},1));assert.equal(same.status,201)
  assert.equal(server.groups.size,1);assert.equal([...server.groups.values()][0].count,1)
  const other=await server.handle(request({...fields,id:crypto.randomUUID(),signature:'Kai'},1));assert.equal(other.status,201)
  assert.equal(server.groups.size,1);assert.equal([...server.groups.values()][0].count,2)
  assert.equal(server.removed.length,2)
  const variation=await server.handle(request({...fields,id:crypto.randomUUID(),light:'false'},1));assert.equal(variation.status,201);assert.equal(server.groups.size,2)
})
test('server rejects unsigned or fabricated research quotes and stock solidarity uploads',async()=>{
  const server=backend(),quote=researchQuotes[1]
  for(const fields of [{kind:'solidarity'},{kind:'quote',quoteReference:quote.reference,story:quote.quote,signature:' '},{kind:'quote',quoteReference:quote.reference,story:'invented quote'}])assert.equal((await server.handle(request(fields,1))).status,400)
  assert.equal(server.uploads.length,0)
})
test('a multi-page submission publishes all PNGs together and hashes the connection address',async()=>{
  const server=backend();const result=await server.handle(request())
  assert.equal(result.status,201);assert.equal((await result.json()).id,id)
  assert.equal(server.rows.get(id).image_paths.length,2);assert.equal(server.uploads.length,2)
  assert.equal(server.rows.get(id).consent_version,'public-gallery-v2')
  assert.match(server.rates[0].visitor_hash,/^[0-9a-f]{64}$/)
  assert.ok(!JSON.stringify(server.rows.get(id)).includes('192.0.2.1'))
})
test('retry after an uncertain response returns the original publication, without reuploading',async()=>{
  const server=backend();await server.handle(request());const retry=await server.handle(request())
  assert.equal(retry.status,200);assert.equal(server.uploads.length,2);assert.equal(server.rates.length,1)
  const changed=await server.handle(request({story:'A changed story'}))
  assert.equal(changed.status,409);assert.equal(server.uploads.length,2)
})
test('an uncertain committed upload keeps its images and can be retried safely',async()=>{
  const server=backend({uncertainCommit:true});assert.equal((await server.handle(request())).status,503)
  assert.equal(server.removed.length,0);assert.equal(server.rows.size,1)
  assert.equal((await server.handle(request())).status,200);assert.equal(server.uploads.length,2)
})
test('a partial upload failure removes its earlier files and never publishes a row',async()=>{
  const server=backend({failUpload:2});const result=await server.handle(request())
  assert.equal(result.status,503);assert.equal(server.rows.size,0);assert.equal(server.removed.length,1)
})
test('a database failure removes all uploaded poster pages',async()=>{
  const server=backend({failInsert:true});assert.equal((await server.handle(request())).status,503)
  assert.equal(server.rows.size,0);assert.equal(server.removed.length,2)
})
test('canonical research quote data stays identical in the server validator',async()=>{
  assert.equal(await readFile(new URL('../src/lib/researchQuotes.js',import.meta.url),'utf8'),await readFile(new URL('../supabase/functions/_shared/researchQuotes.js',import.meta.url),'utf8'))
})
test('no consent, empty story, oversized request or invalid image cannot upload',async()=>{
  const server=backend()
  for(const fields of [{consent:''},{story:' '},{signature:'x'.repeat(41)},{story:'x'.repeat(12001)}])assert.equal((await server.handle(request(fields))).status,400)
  const big=request();big.headers.set('content-length',String(maxRequestBytes+1))
  assert.equal((await server.handle(big)).status,413)
  assert.throws(()=>validatePng(png(100,100)))
  assert.throws(()=>validatePng(new TextEncoder().encode('<svg>not a png</svg>')))
  assert.equal(server.uploads.length,0)
})
test('limits reject uploads before any file or database write',async()=>{
  const server=backend({allowed:false});assert.equal((await server.handle(request())).status,429)
  assert.equal(server.uploads.length,0);assert.equal(server.rows.size,0)
})
test('browser preflight works and unsupported origins are rejected',async()=>{
  const server=backend()
  const options=await server.handle(new Request('https://project.supabase.co/',{method:'OPTIONS',headers:{origin:'https://xiaolinjiang-design.github.io'}}))
  assert.equal(options.status,204);assert.equal(options.headers.get('access-control-allow-origin'),'https://xiaolinjiang-design.github.io')
  assert.ok(options.headers.get('access-control-allow-headers').split(', ').includes('x-region'))
  const invalid=request();invalid.headers.set('origin','https://unrelated.example')
  assert.equal((await server.handle(invalid)).status,403)
})
test('Postgres migration enforces public read-only access and atomic submission limits',async()=>{
  const db=new PGlite()
  try {
    await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;
      create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);`)
    await db.exec(await readFile(new URL('../supabase/migrations/20261216095901_community_gallery.sql',import.meta.url),'utf8'))
    const publish = async (submission, group, contributor, paths=['one.png']) => (await db.query(`select publish_community_poster($1,$2,$3,$4,'quote','Hello','Lin','Response 1b',$5) as result`,[submission,'a'.repeat(64),group,contributor,paths])).rows[0].result
    const first=await publish(id,'b'.repeat(64),'c'.repeat(64))
    assert.equal(first.kept_images,true)
    const retry=await publish(id,'b'.repeat(64),'c'.repeat(64));assert.equal(retry.id,first.id);assert.equal(retry.kept_images,false)
    await publish(crypto.randomUUID(),'b'.repeat(64),'c'.repeat(64))
    await publish(crypto.randomUUID(),'b'.repeat(64),'d'.repeat(64))
    assert.equal((await db.query('select contribution_count from community_posters')).rows[0].contribution_count,2)
    assert.equal((await db.query('select count(*)::int as n from community_posters')).rows[0].n,1)
    await db.exec('set role anon')
    assert.equal((await db.query('select id,kind,story,signature,image_paths,created_at,contribution_count from community_posters')).rows.length,1)
    await assert.rejects(db.query('select group_hash from community_posters'),/permission denied/)
    await assert.rejects(db.query('select * from community_submissions'),/permission denied/)
    await assert.rejects(db.query("insert into community_posters(group_hash,kind,story,image_paths) values(repeat('a',64),'story','bad',array['x'])"),/permission denied/)
    await assert.rejects(db.query('delete from community_posters'),/permission denied/)
    await assert.rejects(db.query('select * from community_submission_limits'),/permission denied/)
    await assert.rejects(db.query(`select reserve_community_submission(repeat('a',64))`),/permission denied/)
    await assert.rejects(publish(crypto.randomUUID(),'e'.repeat(64),'f'.repeat(64)),/permission denied/)
    await db.exec('reset role;set role service_role')
    for(let i=0;i<5;i++)assert.equal((await db.query('select reserve_community_submission($1) as allowed',['a'.repeat(64)])).rows[0].allowed,true)
    assert.equal((await db.query('select reserve_community_submission($1) as allowed',['a'.repeat(64)])).rows[0].allowed,false)
    await db.exec('reset role')
    await db.query("update community_submission_limits set attempts=500 where scope='all'")
    await db.exec('set role service_role')
    assert.equal((await db.query('select reserve_community_submission($1) as allowed',['b'.repeat(64)])).rows[0].allowed,false)
  } finally {await db.close()}
})
