import {createClient} from 'npm:@supabase/supabase-js@2.57.0';
import {createRemoteJWKSet,jwtVerify} from 'npm:jose@6.1.0';
import {createDriveStorage} from './drive-client.mjs';
const ENABLE_INGEST=false, INGEST_END=Date.parse('2026-12-11T02:00:00Z');
const ROOT='https://vgjpzvkfzahziwzwwkbx.supabase.co/functions/v1/taskflow-ads-rendition-v1216';
const TABLE='taskflow_ads_video_renditions_hq_v1216', ID=/^[A-Za-z0-9_-]{3,128}$/, MAX=12*1024*1024;
const CAMPAIGN='cmp_mxi10mj2_tjzfdie',ALLOWED=new Set(['ad_mxi10mja_8ues5fv','ad_mxi15hgr_yzo1hnv']);
const GH='https://token.actions.githubusercontent.com',BRANCH='refs/heads/fix/ads-v12-16-media-quality';
const keys=createRemoteJWKSet(new URL(GH+'/.well-known/jwks'));
let drive;
const storage=()=>drive??=createDriveStorage({clientId:Deno.env.get('DRIVE_CLIENT_ID'),clientSecret:Deno.env.get('DRIVE_CLIENT_SECRET'),refreshToken:Deno.env.get('DRIVE_REFRESH_TOKEN'),folderId:Deno.env.get('DRIVE_FOLDER_ID')});
function db(){let k=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')||'';if(!k){const x=JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')||'{}');k=x.service_role||x.default||''}if(!k)throw Error('NOT_READY');return createClient(Deno.env.get('SUPABASE_URL'),k,{auth:{persistSession:false,autoRefreshToken:false}})}
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET, HEAD, OPTIONS','Access-Control-Allow-Headers':'Range','Access-Control-Expose-Headers':'Content-Range, Content-Length, Accept-Ranges, ETag','X-Content-Type-Options':'nosniff','Cache-Control':'no-store'};
function json(x,status=200){return new Response(JSON.stringify(x),{status,headers:{...cors,'Content-Type':'application/json'}})}
function check(ok,code){if(!ok)throw Error(code)}
function unpack(v){if('stringValue'in v)return v.stringValue;if('doubleValue'in v)return v.doubleValue;if('integerValue'in v)return Number(v.integerValue);if('booleanValue'in v)return v.booleanValue;if('arrayValue'in v)return (v.arrayValue.values||[]).map(unpack);if('mapValue'in v)return Object.fromEntries(Object.entries(v.mapValue.fields||{}).map(([k,x])=>[k,unpack(x)]));return null}
async function approved(client,cid,aid){
 check(ID.test(cid)&&ID.test(aid),'NOT_FOUND');
 const {data:r,error}=await client.from('taskflow_ads_delivery_campaigns').select('owner_uid,is_eligible,goal_suspended,billing_state,billing_trial_expires_at,creative_ids').eq('campaign_id',cid).maybeSingle();
 check(!error&&r?.is_eligible&&!r.goal_suspended&&r.creative_ids?.includes(aid),'NOT_FOUND');
 if(r.billing_state==='trial')check(Date.parse(r.billing_trial_expires_at)>Date.now(),'NOT_FOUND');
 const response=await fetch('https://firestore.googleapis.com/v1/projects/taskflow-b0ece/databases/(default)/documents/adsPublicCampaigns/'+cid,{signal:AbortSignal.timeout(7000),cache:'no-store'});
 check(response.ok,'NOT_FOUND');const x=await response.json();
 const campaign=Object.fromEntries(Object.entries(x.fields||{}).map(([k,v])=>[k,unpack(v)]));
 const ad=campaign.ads?.find(a=>a.id===aid);
 check(campaign.status==='active'&&campaign.approvalStatus==='approved'&&ad?.type==='video'&&typeof ad.src==='string'&&ad.src.startsWith('https://')&&Number(ad.duration)>=9.95&&Number(ad.duration)<=180.05,'NOT_FOUND');
 return {owner:r.owner_uid,ad};
}
async function worker(req){
 check(ENABLE_INGEST&&Date.now()<INGEST_END,'NOT_FOUND');
 const t=(req.headers.get('authorization')||'').match(/^Bearer ([^\s]+)$/)?.[1];check(t,'AUTH');
 let x;try{x=(await jwtVerify(t,keys,{issuer:GH,audience:'taskflow-ads-rendition-v1216',algorithms:['RS256'],maxTokenAge:'5 minutes'})).payload}catch{throw Error('AUTH')}
 check(x.repository==='novaprimegt-coder/TaskFlow_Sistem'&&String(x.repository_id)==='1421211804'&&String(x.repository_owner_id)==='229400361'&&x.ref===BRANCH&&x.event_name==='push'&&x.workflow_ref==='novaprimegt-coder/TaskFlow_Sistem/.github/workflows/taskflow-ads-rendition-v1216.yml@'+BRANCH,'AUTH');
}
const hash=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
async function bounded(req){
 const n=Number(req.headers.get('content-length'));check(Number.isSafeInteger(n)&&n>0&&n<=MAX,'INPUT');
 const reader=req.body?.getReader();check(reader,'INPUT');let total=0;const chunks=[];
 try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;check(total<=MAX,'INPUT');chunks.push(value)}}finally{try{await reader.cancel()}catch{}}
 check(n===total,'INPUT');const bytes=new Uint8Array(total);let i=0;for(const part of chunks){bytes.set(part,i);i+=part.length}return bytes;
}
const coords=(owner,cid,aid)=>({uid:owner,campaignId:cid,adId:aid+'_rendition_hq_v1216'});
Deno.serve(async req=>{
 try{
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
  const u=new URL(req.url),parts=u.pathname.split('/').filter(Boolean),action=parts.at(-3),cid=parts.at(-2)||'',aid=parts.at(-1)||'';
  check(['manifest','media','ingest'].includes(action),'NOT_FOUND');
  const client=db();
  if(action==='ingest'){
   check(req.method==='POST'&&cid===CAMPAIGN&&ALLOWED.has(aid),'NOT_FOUND');await worker(req);
   const {owner,ad}=await approved(client,cid,aid);
   check(req.headers.get('X-Original-Source')===ad.src,'SOURCE_MISMATCH');
   const duration=Number(req.headers.get('X-Duration')),digest=req.headers.get('X-SHA256')||'';
   check(req.headers.get('content-type')==='video/mp4'&&req.headers.get('X-Width')==='1080'&&req.headers.get('X-Height')==='1920'&&Number.isFinite(duration)&&Math.abs(duration-Number(ad.duration))<=.25&&/^[0-9a-f]{64}$/.test(digest),'INPUT');
   const {data:old,error}=await client.from(TABLE).select('*').eq('campaign_id',cid).eq('creative_id',aid).maybeSingle();
   check(!error,'STORE');
   if(old?.original_src===ad.src&&old.sha256===digest)return json({ok:true,size:old.byte_size,reused:true});
   const bytes=await bounded(req);check(String.fromCharCode(...bytes.subarray(4,8))==='ftyp'&&await hash(bytes)===digest,'INPUT');
   const c=coords(owner,cid,aid),a={mime:'video/mp4',size:bytes.length};
   const d=storage(),session=await d.begin(c,a);let result;
   for(let offset=0;offset<bytes.length;offset+=4*1024*1024){
    const end=Math.min(bytes.length,offset+4*1024*1024);
    result=await d.chunk(session.session,bytes.subarray(offset,end),offset,bytes.length);
    check(result.offset===end,'UPLOAD');
   }
   check(result.complete,'UPLOAD');
   await d.verify(result.id,c,a);
   const copy=await d.read(result.id,c,a);
   check(await hash(await copy.arrayBuffer())===digest,'INTEGRITY');
   const current=await approved(client,cid,aid);check(current.owner===owner&&current.ad.src===ad.src,'SOURCE_MISMATCH');
   const stored=await client.from(TABLE).upsert({campaign_id:cid,creative_id:aid,owner_uid:owner,original_src:ad.src,drive_file_id:result.id,byte_size:bytes.length,duration,width:1080,height:1920,sha256:digest});
   check(!stored.error,'STORE');return json({ok:true,size:bytes.length,verified:true});
  }
  check(['GET','HEAD'].includes(req.method),'NOT_FOUND');
  const {data:row,error}=await client.from(TABLE).select('*').eq('campaign_id',cid).eq('creative_id',aid).maybeSingle();
  check(!error&&row,'NOT_FOUND');
  const {owner,ad}=await approved(client,cid,aid);check(owner===row.owner_uid&&ad.src===row.original_src,'NOT_FOUND');
  if(action==='manifest')return json({source:row.original_src,url:ROOT+'/media/'+cid+'/'+aid,width:row.width,height:row.height,duration:Number(row.duration),bytes:row.byte_size});
  const range=req.headers.get('range');check(!range||/^bytes=(?:[0-9]+-[0-9]*|-[0-9]+)$/.test(range)&&range.length<=60,'INPUT');
  if(req.method==='HEAD')return new Response(null,{status:200,headers:{...cors,'Content-Type':'video/mp4','Content-Length':String(row.byte_size),'Accept-Ranges':'bytes'}});
  const response=await storage().read(row.drive_file_id,coords(owner,cid,aid),{mime:'video/mp4',size:row.byte_size},range);
  const headers=new Headers(response.headers);for(const [k,v] of Object.entries(cors))headers.set(k,v);
  headers.set('Cache-Control','public, max-age=30');return new Response(response.body,{status:response.status,headers});
 }catch(e){const c=e instanceof Error?e.message:'UNKNOWN';return json({ok:false,code:c==='AUTH'?'AUTH':c==='INPUT'?'INPUT':c==='NOT_FOUND'?'NOT_FOUND':'UNAVAILABLE'},c==='AUTH'?403:c==='INPUT'?400:c==='NOT_FOUND'?404:503)}
});