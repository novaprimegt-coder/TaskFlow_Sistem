import {createClient} from 'npm:@supabase/supabase-js@2.57.0';
import {createRemoteJWKSet,jwtVerify} from 'npm:jose@6.1.0';
import {createDriveStorage} from './drive-client.mjs';
import postgres from 'npm:postgres@3.4.7';
const ROOT='https://vgjpzvkfzahziwzwwkbx.supabase.co/functions/v1/taskflow-ads-rendition-v1215';
const STANDARD='taskflow_ads_video_renditions_v1',LOW='taskflow_ads_video_renditions_low_v1', ID=/^[A-Za-z0-9_-]{3,128}$/, MAX=8*1024*1024;
const PLAY='https://vgjpzvkfzahziwzwwkbx.supabase.co/functions/v1/taskflow-ads-media-drive-v1212/play/';
const GH='https://token.actions.githubusercontent.com',BRANCH='refs/heads/main';
const keys=createRemoteJWKSet(new URL(GH+'/.well-known/jwks'));
let drive,connection;
function storage(){
 if(drive)return drive;
 const cfg={clientId:Deno.env.get('DRIVE_CLIENT_ID'),clientSecret:Deno.env.get('DRIVE_CLIENT_SECRET'),
  refreshToken:Deno.env.get('DRIVE_REFRESH_TOKEN'),folderId:Deno.env.get('DRIVE_FOLDER_ID')};
 // Same bound, read-only grant as the original upload service. No OAuth mutation.
 const loadRefreshToken=async()=>{
  connection??=postgres(Deno.env.get('SUPABASE_DB_URL'),{max:1,prepare:false,ssl:'verify-full',idle_timeout:15,connect_timeout:6});
  const [row]=await connection`select decrypted_secret as value from vault.decrypted_secrets where name='taskflow_ads_drive_grant_v1'`;
  const saved=row&&JSON.parse(row.value);
  const binding=await hash(new TextEncoder().encode([cfg.clientId,cfg.folderId,cfg.refreshToken].join('|')));
  return saved?.binding===binding&&typeof saved.refreshToken==='string'&&saved.refreshToken?saved.refreshToken:cfg.refreshToken;
 };
 return drive=createDriveStorage({...cfg,loadRefreshToken});
}
function db(){let k=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')||'';if(!k){const x=JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')||'{}');k=x.service_role||x.default||''}if(!k)throw Error('NOT_READY');return createClient(Deno.env.get('SUPABASE_URL'),k,{auth:{persistSession:false,autoRefreshToken:false}})}
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET, HEAD, OPTIONS','Access-Control-Allow-Headers':'Range','Access-Control-Expose-Headers':'Content-Range, Content-Length, Accept-Ranges, ETag','X-Content-Type-Options':'nosniff','Cache-Control':'no-store'};
function json(x,status=200){return new Response(JSON.stringify(x),{status,headers:{...cors,'Content-Type':'application/json'}})}
function check(ok,code){if(!ok)throw Error(code)}
function unpack(v){if('stringValue'in v)return v.stringValue;if('doubleValue'in v)return v.doubleValue;if('integerValue'in v)return Number(v.integerValue);if('booleanValue'in v)return v.booleanValue;if('arrayValue'in v)return (v.arrayValue.values||[]).map(unpack);if('mapValue'in v)return Object.fromEntries(Object.entries(v.mapValue.fields||{}).map(([k,x])=>[k,unpack(x)]));return null}
async function approved(client,cid,aid){
 check(ID.test(cid)&&ID.test(aid),'NOT_FOUND');
 const {data:r,error}=await client.from('taskflow_ads_delivery_campaigns').select('owner_uid,is_eligible,goal_suspended,billing_state,billing_trial_expires_at,billing_last_checked_at,creative_ids,creative_hashes,start_date,end_date,impression_goal,goal_delivered,creative_placements,placement').eq('campaign_id',cid).maybeSingle();
 check(!error&&r?.is_eligible&&!r.goal_suspended&&r.creative_ids?.includes(aid),'NOT_FOUND');
 const day=date=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Guatemala',year:'numeric',month:'2-digit',day:'2-digit'}).format(date);
 const today=day(new Date());
 check((!r.start_date||r.start_date<=today)&&(!r.end_date||r.end_date>=today)&&(!r.impression_goal||Number(r.goal_delivered)<Number(r.impression_goal)),'NOT_FOUND');
 check(['paid','trial','promotional','legacy','complimentary'].includes(r.billing_state),'NOT_FOUND');
 if(r.billing_state==='paid')check(r.billing_last_checked_at&&day(new Date(r.billing_last_checked_at))===today,'NOT_FOUND');
 if(r.billing_state==='trial')check(Date.parse(r.billing_trial_expires_at)>Date.now(),'NOT_FOUND');
 const response=await fetch('https://firestore.googleapis.com/v1/projects/taskflow-b0ece/databases/(default)/documents/adsPublicCampaigns/'+cid,{signal:AbortSignal.timeout(7000),cache:'no-store'});
 check(response.ok,'NOT_FOUND');const x=await response.json();
 const campaign=Object.fromEntries(Object.entries(x.fields||{}).map(([k,v])=>[k,unpack(v)]));
 const ad=campaign.ads?.find(a=>a.id===aid);
 check(campaign.status==='active'&&campaign.approvalStatus==='approved'&&ad?.type==='video'&&typeof ad.src==='string'&&ad.src.startsWith('https://')&&Number(ad.duration)>=9.95&&Number(ad.duration)<=180.05,'NOT_FOUND');
 const slot=ad.placement??campaign.placement;
 check(campaign.campaignId===cid&&['entry','interaction'].includes(slot)&&slot===(r.creative_placements?.[aid]??r.placement),'NOT_FOUND');
 return {owner:r.owner_uid,ad,originalHash:r.creative_hashes?.[aid]};
}
function internalVideo(ad,cid,aid){
 const prefix=PLAY+cid+'/'+aid+'/';
 return ad.src.startsWith(prefix)&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(ad.src.slice(prefix.length));

}
async function worker(req){
 const t=(req.headers.get('authorization')||'').match(/^Bearer ([^\s]+)$/)?.[1];check(t,'AUTH');
 let x;try{x=(await jwtVerify(t,keys,{issuer:GH,audience:'taskflow-ads-rendition-v1215',algorithms:['RS256'],maxTokenAge:'5 minutes'})).payload}catch{throw Error('AUTH')}
 check(x.repository==='novaprimegt-coder/TaskFlow_Sistem'&&String(x.repository_id)==='1421211804'&&String(x.repository_owner_id)==='229400361'&&x.ref===BRANCH&&['push','schedule','workflow_dispatch'].includes(x.event_name)&&x.workflow_ref==='novaprimegt-coder/TaskFlow_Sistem/.github/workflows/taskflow-ads-rendition-v1215.yml@'+BRANCH,'AUTH');
}
const hash=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
async function bounded(req){
 const n=Number(req.headers.get('content-length'));check(Number.isSafeInteger(n)&&n>0&&n<=MAX,'INPUT');
 const reader=req.body?.getReader();check(reader,'INPUT');let total=0;const chunks=[];
 try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;check(total<=MAX,'INPUT');chunks.push(value)}}finally{try{await reader.cancel()}catch{}}
 check(n===total,'INPUT');const bytes=new Uint8Array(total);let i=0;for(const part of chunks){bytes.set(part,i);i+=part.length}return bytes;
}
const coords=(owner,cid,aid,low)=>({uid:owner,campaignId:cid,adId:aid+(low?'_compact_v1':'_rendition_v1')});
Deno.serve(async req=>{
 try{
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
  const u=new URL(req.url),parts=u.pathname.split('/').filter(Boolean),action=parts.at(-3),cid=parts.at(-2)||'',aid=parts.at(-1)||'';
  const low=['compact','compact-info','save-compact'].includes(action),TABLE=low?LOW:STANDARD;
  check(['manifest','media','ingest','source','compact','compact-info','save-compact'].includes(action)&&ID.test(cid)&&ID.test(aid),'NOT_FOUND');
  const client=db();
  if(action==='ingest'||action==='source'||action==='save-compact'){
   check(req.method==='POST','NOT_FOUND');await worker(req);
   const {owner,ad,originalHash}=await approved(client,cid,aid);
   check(internalVideo(ad,cid,aid),'NOT_FOUND');
   if(action==='source')return json({source:ad.src,duration:Number(ad.duration),hash:originalHash||null});
   if(low){
    const {data:primary,error}=await client.from(STANDARD).select('sha256,owner_uid,original_src,byte_size').eq('campaign_id',cid).eq('creative_id',aid).maybeSingle();
    check(!error&&primary?.owner_uid===owner&&primary.original_src===ad.src&&primary.sha256===req.headers.get('X-Input-SHA256')&&Number(req.headers.get('content-length'))<primary.byte_size,'SOURCE_MISMATCH');
   }else if(originalHash)check(req.headers.get('X-Input-SHA256')===originalHash,'SOURCE_MISMATCH');
   check(req.headers.get('X-Original-Source')===ad.src,'SOURCE_MISMATCH');
   const duration=Number(req.headers.get('X-Duration')),digest=req.headers.get('X-SHA256')||'';
   check(req.headers.get('content-type')==='video/mp4'&&req.headers.get('X-Width')==='1080'&&req.headers.get('X-Height')==='1920'&&Number.isFinite(duration)&&Math.abs(duration-Number(ad.duration))<=.25&&/^[0-9a-f]{64}$/.test(digest),'INPUT');
   const {data:old,error}=await client.from(TABLE).select('*').eq('campaign_id',cid).eq('creative_id',aid).maybeSingle();
   check(!error,'STORE');
   if(old?.owner_uid===owner&&old.original_src===ad.src&&old.sha256===digest)return json({ok:true,size:old.byte_size,reused:true});
   const bytes=await bounded(req);check(String.fromCharCode(...bytes.subarray(4,8))==='ftyp'&&await hash(bytes)===digest,'INPUT');
   const c=coords(owner,cid,aid,low),a={mime:'video/mp4',size:bytes.length};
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
   const current=await approved(client,cid,aid);check(current.owner===owner&&current.ad.src===ad.src&&current.originalHash===originalHash,'SOURCE_MISMATCH');
   const stored=await client.from(TABLE).upsert({campaign_id:cid,creative_id:aid,owner_uid:owner,original_src:ad.src,drive_file_id:result.id,byte_size:bytes.length,duration,width:1080,height:1920,sha256:digest});
   check(!stored.error,'STORE');return json({ok:true,size:bytes.length,verified:true});
  }
  check(['GET','HEAD'].includes(req.method),'NOT_FOUND');
  const {data:row,error}=await client.from(TABLE).select('*').eq('campaign_id',cid).eq('creative_id',aid).maybeSingle();
  check(!error&&row,'NOT_FOUND');
  const {owner,ad}=await approved(client,cid,aid);check(owner===row.owner_uid&&ad.src===row.original_src,'NOT_FOUND');
  if(action==='manifest'||action==='compact-info')return json({source:row.original_src,url:ROOT+(low?'/compact/':'/media/')+cid+'/'+aid,width:row.width,height:row.height,duration:Number(row.duration),bytes:row.byte_size});
  const range=req.headers.get('range');check(!range||/^bytes=(?:[0-9]+-[0-9]*|-[0-9]+)$/.test(range)&&range.length<=60,'INPUT');
  if(req.method==='HEAD')return new Response(null,{status:200,headers:{...cors,'Content-Type':'video/mp4','Content-Length':String(row.byte_size),'Accept-Ranges':'bytes'}});
  const response=await storage().read(row.drive_file_id,coords(owner,cid,aid,low),{mime:'video/mp4',size:row.byte_size},range);
  const headers=new Headers(response.headers);for(const [k,v] of Object.entries(cors))headers.set(k,v);
  headers.set('Cache-Control','private, no-store');return new Response(response.body,{status:response.status,headers});
 }catch(e){const c=e instanceof Error?e.message:'UNKNOWN';return json({ok:false,code:c==='AUTH'?'AUTH':c==='INPUT'?'INPUT':c==='NOT_FOUND'?'NOT_FOUND':'UNAVAILABLE'},c==='AUTH'?403:c==='INPUT'?400:c==='NOT_FOUND'?404:503)}
});