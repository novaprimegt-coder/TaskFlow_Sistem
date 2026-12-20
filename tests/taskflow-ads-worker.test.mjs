import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const src=readFileSync(new URL('../services/ads-renditions/index.ts',import.meta.url),'utf8')
const url='https://vgjpzvkfzahziwzwwkbx.supabase.co/functions/v1/taskflow-ads-media-drive-v1212/play/cmp_one/ad_one/11111111-1234-4567-8765-111111111111'
function execute(options={}){
 const data={owner_uid:'demo',creative_ids:['ad_one'],creative_hashes:{ad_one:'a'.repeat(64)},is_eligible:true,placement:'entry',billing_state:'promotional',...options.row}
 const db={from:()=>({select(){return this},eq(){return this},maybeSingle:async()=>({data})})}
 const ctx={URL,Request,Response,AbortSignal,TextEncoder,crypto,createRemoteJWKSet:()=>({}),Deno:{env:{get:()=>''},serve(fn){ctx.handle=fn}},createClient:()=>db}
 ctx.jwtVerify=async()=>({payload:{repository:'novaprimegt-coder/TaskFlow_Sistem',repository_id:1421211804,repository_owner_id:229400361,ref:'refs/heads/main',event_name:'schedule',
  workflow_ref:'novaprimegt-coder/TaskFlow_Sistem/.github/workflows/taskflow-ads-rendition-v1215.yml@refs/heads/main',...options.job}})
 const encode=x=>typeof x==='string'?{stringValue:x}:typeof x==='number'?{doubleValue:x}:Array.isArray(x)?{arrayValue:{values:x.map(encode)}}:{mapValue:{fields:Object.fromEntries(Object.entries(x).map(([k,v])=>[k,encode(v)]))}}
 ctx.fetch=async()=>Response.json(encode({campaignId:'cmp_one',status:'active',approvalStatus:'approved',ads:[{id:'ad_one',type:'video',placement:'entry',src:options.src||url,duration:23}],...options.public}).mapValue)
 ctx.Deno.env.get=()=> 'local'
 runInNewContext(src.replace(/^import .*$/gm,''),ctx)
 return (headers={Authorization:'Bearer unit-test'},op='source')=>ctx.handle(new Request('https://local.invalid/'+op+'/cmp_one/ad_one',{method:'POST',headers}))
}
test('Solo el proceso autorizado de main procesa una pieza activa y aprobada',async()=>{
 const h=execute()
 assert.equal((await h({})).status,403)
 assert.equal((await h()).status,200)
 for(const job of [{ref:'refs/heads/other'},{repository_id:22},{event_name:'pull_request'},{workflow_ref:'other'}])
  assert.equal((await execute({job})()).status,403)
 for(const x of [{row:{is_eligible:false}},{row:{goal_suspended:true}},{row:{billing_state:'expired'}},{row:{end_date:'2024-01-01'}},{public:{approvalStatus:'pending'}},{public:{status:'paused'}},{src:'https://other.invalid/test.mp4'}])
  assert.equal((await execute(x)()).status,404)
})
test('Un archivo distinto no recibe una copia autorizada',async()=>{
 const h=execute()
 assert.notEqual((await h({Authorization:'Bearer unit-test','X-Original-Source':url,'X-Input-SHA256':'d'.repeat(64)},'ingest')).status,200)
})
