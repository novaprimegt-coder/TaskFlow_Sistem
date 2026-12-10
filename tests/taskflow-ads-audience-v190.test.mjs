import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {Script,runInNewContext} from "node:vm";
import {webcrypto} from "node:crypto";

const read=file=>readFileSync(new URL("../"+file,import.meta.url),"utf8");
const index=read("index.html");
const runtime=read("t57/runtime-19.txt");
const audience=read("taskflow-ads-audience-v178.js");
const policies=read("taskflow-policies-v161.js");
const css=read("taskflow-ads-audience-v178.css");

test("Sintaxis de controles y políticas",()=>{
 new Script(audience,{filename:"taskflow-ads-audience-v178.js"});
 new Script(policies,{filename:"taskflow-policies-v161.js"});
 assert.ok(css.includes("#tfAudienceV178"));
});
test("Preservar versión de pagos y actualizar solamente el recurso de audiencia",()=>{
 assert.match(index,/v=(?:189-ads-vertical-fallback|192-rutinas-reloj-cierre)/);
 assert.match(index,/v=(?:191-ads-audience-reliability|193-iconografia-unificada|194-iconografia-unificada|195-iconos-precision)/);
 assert.match(index,/runtime-19\.txt/);
});
test("Cargar el consentimiento después del puente existente",()=>{
 const bridge=runtime.indexOf("taskflow-ads-bridge.js");
 const style=runtime.indexOf("taskflow-ads-audience-v178.css");
 const script=runtime.indexOf("taskflow-ads-audience-v178.js");
 assert.ok(bridge>=0&&style>bridge&&script>style);
});
test("Solicitudes privadas y sin secretos en frontend",()=>{
 assert.ok(audience.includes("window.TaskFlowFirebase.getIdToken(false)"));
 assert.ok(audience.includes("Authorization"));
 assert.ok(!/SUPABASE_SERVICE_ROLE_KEY|SUPABASE_SECRET_KEYS|TF_ADS_ACTIVITY_HASH_KEY/.test(audience));
});
test("Medición solo para adultos autorizados y app visible",()=>{
 for(const s of ["!loaded||!enabled||!eligible","document.visibilityState!=='visible'","window.TaskFlowNoAds?.isActive?.()===true","Date.now()-lastInput>120000"]){
  assert.ok(audience.includes(s),s);
 }
});
test("Consentimientos independientes y política explicativa",()=>{
 assert.ok(audience.includes("activityConsent"));
 assert.ok(audience.includes("areaConsent"));
 assert.ok(policies.includes("Analítica de actividad opcional."));
 assert.ok(policies.includes("90 días"));
});
test("Compatibilidad de región y recuperación sin randomUUID en WebViews",()=>{
 assert.ok(audience.includes(".normalize('NFC')"));
 assert.ok(audience.includes("function secureSessionId()"));
 assert.ok(audience.includes("getRandomValues(new Uint8Array(16))"));
 assert.ok(!audience.includes("Math.random"));
 assert.ok(audience.includes("lastHiddenAt>=15*60*1000"));
 assert.ok(audience.includes("result?.recorded===false)void load()"));
 assert.ok(audience.includes("user()?.uid!==nowUid"));
});
function syntheticSession({randomUUID,getRandomValues}={}){
 const window={};
 const exported=audience.replace(
  "window.TaskFlowAdsAudienceV178=Object.freeze({refresh:load});",
  "window.TaskFlowAdsAudienceV178=Object.freeze({refresh:load,secureSessionId});"
 );
 assert.notEqual(exported,audience,"Test hook not found");
 const crypto={};
 if(randomUUID)crypto.randomUUID=randomUUID;
 if(getRandomValues)crypto.getRandomValues=getRandomValues;
 runInNewContext(exported,{window,crypto,document:{readyState:"loading",addEventListener(){}}});
 return window.TaskFlowAdsAudienceV178.secureSessionId();
}
test("UUID criptográfico compatible con navegadores sin crypto.randomUUID",()=>{
 const c=webcrypto;
 const id=syntheticSession({getRandomValues:c.getRandomValues.bind(c)});
 assert.match(id,/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/);
});
test("Nunca envía una sesión generada con aleatoriedad insegura",()=>{
 assert.equal(syntheticSession({}),"");
});
test("Prioriza UUID nativo en navegadores compatibles",()=>{
 const known="a5b682d1-16bc-4949-98ff-2bc3ad1bb171";
 assert.equal(syntheticSession({randomUUID:()=>known}),known);
});

test("TaskFlow interpreta los tres formatos por creativo y conserva campañas históricas",()=>{
 const bridge=read("taskflow-ads-bridge.js");
 new Script(bridge);
 const start=bridge.indexOf("function normalizeCampaign(c){"),end=bridge.indexOf("const bannerFailures",start);
 const context={dateEligible:()=>true,validHTTPS:v=>v,ctaForObjective:()=>"Conocer la marca"};
 runInNewContext(bridge.slice(start,end),context);
 const c={id:"cmp1",campaignId:"cmp1",status:"active",approvalStatus:"approved",placement:"banner",ads:[
  {id:"b",placement:"banner",type:"gif",src:"https://example.test/b.gif",width:1200,height:180},
  {id:"e",placement:"entry",type:"video",src:"https://example.test/e.mp4",width:1080,height:1920,duration:10},
  {id:"i",placement:"interaction",type:"image",src:"https://example.test/i.png",width:1080,height:1920},
  {id:"bad",placement:"banner",type:"video",src:"https://example.test/bad.mp4",width:1080,height:1920,duration:10}
 ]};
 assert.equal(context.normalizeCampaign(c).map(a=>a.placement).join(","),"banner,entry,interaction");
 assert.equal(context.normalizeCampaign({...c,ads:[{...c.ads[0],placement:undefined}]}).map(a=>a.placement).join(","),"banner");
 assert.equal(context.normalizeCampaign({...c,ads:[{...c.ads[1],placement:"invalid"}]}).length,0);
});

test("la promoción local no consume la oportunidad del anuncio patrocinado de inicio",async()=>{
 const src=read("taskflow-ads-runtime-v157.js");
 new Script(src);
 const start=src.indexOf("const entryOpportunity ="),end=src.indexOf("async function showInteraction()",start);
 assert.ok(start>=0&&end>start);
 let creative=null,sponsored=false;
 const context={entryShown:false,entrySponsoredShown:false,entry:{getCreative:()=>creative,start:async can=>can(),isSponsored:()=>sponsored},interaction:{isOpen:()=>false},canPresent:()=>true,choosing:()=>false};
 runInNewContext(src.slice(start,end),context);
 assert.equal(await context.showEntry(),true);assert.equal(context.entryShown,true);assert.equal(context.entrySponsoredShown,false);
 assert.equal(await context.showEntry(),false);
 creative={src:"https://example.test/ad.jpg"};sponsored=true;
 assert.equal(await context.showEntry(),true);assert.equal(context.entrySponsoredShown,true);
 assert.equal(await context.showEntry(),false);
});
test("el catálogo se verifica por REST aunque el canal realtime parezca conectado",()=>{
 const src=read("taskflow-ads-bridge.js");new Script(src);
 assert.match(src,/Date\.now\(\)-lastServerCheck<30000/);
 assert.match(src,/lastServerCheck=Date\.now\(\)/);
 assert.match(src,/visibilitychange', \(\) => \{[\s\S]*?void refresh\(true\)/);
 assert.match(src,/!verticalApi\('entry'\)\?\.hasShown\?\.\(\)/);
});

test("precarga exige reserva contigua de video y no solo el primer fotograma",()=>{
 const src=read("taskflow-ads-runtime-v157.js");new Script(src);
 const a=src.indexOf("function bufferedVideoSeconds("),b=src.indexOf("function createAdVideo(",a);
 const ctx={};runInNewContext(src.slice(a,b),ctx);
 const video={currentTime:0,duration:23.17,readyState:2,buffered:{length:1,start:()=>0,end:()=>.1}};
 assert.equal(ctx.videoStartBuffer(video,{effectiveType:"3g"}),3);
 assert.equal(ctx.videoStartBuffer(video,{effectiveType:"4g",downlink:5}),2);
 assert.equal(ctx.videoBufferReady(video,10),false);
 video.readyState=4;video.buffered.end=()=>10;
 assert.equal(ctx.videoBufferReady(video,10),true);
 assert.equal(ctx.videoBufferReady(video,15),false);
 video.currentTime=8;assert.equal(ctx.bufferedVideoSeconds(video),2);
 video.buffered={length:2,start:i=>i===0?0:12,end:i=>i===0?9:23};
 assert.equal(ctx.bufferedVideoSeconds(video),1);
 video.duration=10;assert.equal(ctx.videoStartBuffer(video,{saveData:true}),3);
});
test("el reproductor reutiliza la precarga y cancela al reemplazar o retirar el creativo",()=>{
 const src=read("taskflow-ads-runtime-v157.js");
 assert.match(src,/const selected=creative,pending=prepareAdMedia\(selected,true\)/);
 assert.match(src,/preparedMedia\|\|prepareAdMedia\(selected,placement==='entry'\)/);
 assert.match(src,/preparedMedia\?\.cancel\(\);preparedMedia=null/);
 assert.match(src,/VIDEO_PRELOAD_LIMIT_MS = 45000/);
 assert.match(src,/if\(!valid\)disposeMedia\(node\)/);
 assert.match(src,/onFailure:\(\)=>\{if\(media===node\)close\(true,selected\.src\)\}/);
});
test("una interrupción se recupera con reserva suficiente o termina sin bloquear la app",async()=>{
 const src=read("taskflow-ads-runtime-v157.js");
 const a=src.indexOf("function watchAdVideo("),b=src.indexOf("function releaseAdAudio(",a);
 let now=0,poll,paused=0,played=0,failures=0,cleared=0,buffer=0,states=[];
 const listeners=new Map(),document={hidden:false,addEventListener(){},removeEventListener(){}};
 const video={currentTime:3,duration:24,readyState:2,ended:false,pause(){paused++},play(){played++;return Promise.resolve()},addEventListener(n,fn){listeners.set(n,fn)},removeEventListener(n){listeners.delete(n)}};
 const ctx={performance:{now:()=>now},document,setInterval:fn=>(poll=fn,1),clearInterval:()=>cleared++,VIDEO_RECOVERY_LIMIT_MS:12000,videoBufferReady:(_,seconds)=>buffer>=seconds};
 runInNewContext(src.slice(a,b),ctx);
 ctx.watchAdVideo(video,{onRecovery:v=>states.push(v),onPlaying(){},onFailure:()=>failures++});
 listeners.get("waiting")({type:"waiting"});assert.equal(paused,1);assert.deepEqual(states,[true]);
 now=400;poll();await Promise.resolve();assert.equal(played,0);
 buffer=4;now=800;poll();await new Promise(resolve=>setImmediate(resolve));assert.equal(played,1);
 listeners.get("playing")({type:"playing"});assert.deepEqual(states,[true,false]);
 buffer=0;now=1000;listeners.get("waiting")({type:"waiting"});assert.equal(paused,2);
 now=13001;poll();assert.equal(failures,1);assert.equal(cleared,1);assert.equal(listeners.size,0);
});

test("caché multimedia completa, acotada, compartida y sin alterar originales",async()=>{
 const src=read("taskflow-ads-runtime-v157.js");
 const start=src.indexOf("const AD_LOCAL_FILE_LIMIT="),end=src.indexOf("function setLocalAdSource(",start);
 let requests=0,mode="ok";
 const ctx={Blob,AbortController,Date,setTimeout,clearTimeout,fetch:async()=>{
  requests++;
  if(mode==="cors")throw Error("CORS");
  return new Response(new Uint8Array([1,2,3,4]),{headers:{"Content-Type":"image/gif","Content-Length":mode==="oversize"?String(40*1024*1024):mode==="partial"?"9":"4"}});
 }};
 runInNewContext(src.slice(start,end),ctx);
 const [a,b]=await Promise.all([ctx.fetchCompleteAdFile("https://example.test/one.gif","gif"),ctx.fetchCompleteAdFile("https://example.test/one.gif","gif")]);
 assert.equal(a.size,4);assert.equal(a,b);assert.equal(requests,1);
 assert.equal(await ctx.fetchCompleteAdFile("https://example.test/one.gif","gif"),a);assert.equal(requests,1);
 for(const type of ["cors","oversize","partial"]){mode=type;assert.equal(await ctx.fetchCompleteAdFile("https://example.test/"+type+".gif","gif"),null)}
 assert.match(src,/releaseAdObjectURL/);
 assert.match(read("taskflow-ads-bridge.js"),/TaskFlowAdsV50\.prepareBanner\(ad\)/);
});

test("prioridad del anuncio patrocinado durante la espera y promoción interna",()=>{
 const src=read("taskflow-ads-runtime-v157.js"),bridge=read("taskflow-ads-bridge.js");
 new Script(src);new Script(bridge);
 const start=src.indexOf("let entryFallbackAt"),end=src.indexOf("function armEntryFallback",start);
 let scheduled=0;
 const ctx={Date,ENTRY_AD_GRACE_MS:0,entryShown:false,window:{TaskFlowAdsV50:{}},scheduleVerticalAds:()=>scheduled++};
 runInNewContext(src.slice(start,end)+"\nthis.due=entryFallbackDue;",ctx);
 assert.equal(ctx.due(),true);
 ctx.setEntryInventoryPending(true);assert.equal(ctx.due(),false);
 ctx.setEntryInventoryPending(false);assert.equal(ctx.due(),true);assert.equal(scheduled,1);
 assert.match(src,/const node=await pending.promise/);
 assert.doesNotMatch(src,/waitForEntryCreative/);
 assert.match(src,/node&&media&&showingPromo&&!starting&&canShowAds\(\)&&!document.hidden\)close\(true\)/);
 assert.match(src,/detail:\{promo:wasPromo\}/);
 assert.match(bridge,/placement==='entry' && event.detail\?\.promo && activeVerticalAds.entry\)\{applyWhenReady\(\);return;\}/);
 assert.match(bridge,/api\?\.isPromo\?\.\(\)/);
 assert.match(bridge,/setEntryInventoryPending\?\.\(audienceIsCurrent\(\)&&\(!catalogChecked\|\|\(eligible&&!selectionChecked\)\)\)/);
 assert.match(bridge,/setTimeout\(\(\)=>\{verticalFailures.delete\(rejectedSrc\)/);
});
test("desconexión conserva únicamente el anuncio visible, aprobado y preparado de la misma cuenta",()=>{
 const src=read("taskflow-ads-bridge.js");
 const start=src.indexOf("function canPreserveOfflineVertical("),end=src.indexOf("function withdrawPreviousArea",start);
 const ad={placement:"entry",campaignId:"c1",id:"a1",renderRevision:"rev"};
 let permitted=true,account="u1",prepared=true,sponsored=true,closed=0,removed=0;
 const api={isSponsored:()=>sponsored,canFinishOffline:()=>prepared,setCreative:()=>removed++,close:()=>closed++};
 const ctx={navigator:{onLine:false},adsPermitted:()=>permitted,audienceState:"available",audienceKey:x=>x,signedInAccount:()=>account,audienceScope:"u1",catalog:[ad],adEligible:()=>true,
  entryStartupToken:null,recommendations:new Map(),checkedSlots:new Set(),bannerStatus:new Map(),bannerSlots:()=>[],window:{},VERTICAL_PLACEMENTS:["entry"],verticalApi:()=>api,activeVerticalAds:{entry:ad}};
 runInNewContext(src.slice(start,end),ctx);
 assert.equal(ctx.canPreserveOfflineVertical("entry",api,ad),true);ctx.clearSelections(true);
 assert.equal(ctx.activeVerticalAds.entry,ad);assert.equal(closed,0);assert.equal(removed,0);
 for(const setting of ["account","permission","prepared","approval","online"]){
  account="u1";permitted=true;prepared=true;ctx.catalog=[ad];ctx.navigator.onLine=false;
  if(setting==="account")account="u2";
  if(setting==="permission")permitted=false;
  if(setting==="prepared")prepared=false;
  if(setting==="approval")ctx.catalog=[];
  if(setting==="online")ctx.navigator.onLine=true;
  assert.equal(ctx.canPreserveOfflineVertical("entry",api,ad),false,setting);
 }
 account="u1";permitted=true;prepared=true;ctx.catalog=[ad];ctx.navigator.onLine=false;
 ctx.clearSelections();assert.equal(ctx.activeVerticalAds.entry,null);assert.equal(closed,1);
 assert.match(src,/clearSelections\(true\);\n lastError = 'Sin conexión'/);
 assert.match(src,/if\(canPreserveOfflineVertical\(placement,api,active\)\)continue;/);
});
test("sin conexión se exige medio real y reserva suficiente; no se eligen anuncios nuevos",()=>{
 const src=read("taskflow-ads-runtime-v157.js");
 const a=src.indexOf("function canFinishOfflineMedia("),b=src.indexOf("function sponsorLink(",a);
 class Video{}
 const ctx={HTMLVideoElement:Video,HOLD_MS:10000,bufferedVideoSeconds:v=>v.reserve};
 runInNewContext(src.slice(a,b),ctx);
 const v=Object.assign(new Video(),{src:"https://example.test/a.webm",readyState:3,reserve:4});
 assert.equal(ctx.canFinishOfflineMedia(v,0,false),false);
 assert.equal(ctx.canFinishOfflineMedia(v,7000,false),true);
 v.src="blob:test";assert.equal(ctx.canFinishOfflineMedia(v,0,false),true);
 assert.equal(ctx.canFinishOfflineMedia(v,0,true),false);
 assert.equal(ctx.canFinishOfflineMedia({tagName:"IMG",complete:true,naturalWidth:1080},0,false),true);
 assert.equal(ctx.canFinishOfflineMedia({tagName:"IMG",complete:false,naturalWidth:1080},0,false),false);
});

test("la copia de reproducción debe corresponder exactamente al creativo seleccionado",async()=>{
 const src=read("taskflow-ads-runtime-v157.js");
 const a=src.indexOf("const RENDITION_ROOT="),b=src.indexOf("function prepareAdVideoSource(",a);
 let response,requests=0;
 const ctx={AbortController,setTimeout,clearTimeout,encodeURIComponent,fetch:async()=>{requests++;return {ok:true,json:async()=>response}},prepareAdVideoSource:()=>({promise:Promise.resolve(null),cancel(){}})};
 runInNewContext(src.slice(a,b)+"\nthis.resolveVariant=resolveAdVideoRendition;",ctx);
 const creative={campaignId:"cmp123",creativeId:"ad123",duration:33.55,src:"https://example.test/original.mp4",mediaWidth:2160,mediaHeight:3840};
 const url="https://vgjpzvkfzahziwzwwkbx.supabase.co/functions/v1/taskflow-ads-rendition-v1215/media/cmp123/ad123";
 response={source:creative.src,url,width:1080,height:1920,duration:33.55,bytes:3000000};
 assert.equal((await ctx.resolveVariant(creative)).src,url);
 for(const invalid of [{source:"https://example.test/other.mp4"},{url:"https://example.test/other.mp4"},{width:720},{duration:20},{bytes:9000000}]){
  const prev=response;response={...response,...invalid};assert.equal(await ctx.resolveVariant(creative),null);response=prev;
 }
 const before=requests;assert.equal(await ctx.resolveVariant({...creative,campaignId:"../unsafe"}),null);assert.equal(requests,before);
 assert.match(src,/prepareAdVideoSource\(variant,true\)/);assert.match(src,/active=prepareAdVideoSource\(creative,false,0,fastEntry\)/);
});

test("calidad alta solo en conexión suficiente y sin ahorro de datos",()=>{
 const src=read("taskflow-ads-runtime-v157.js"),a=src.indexOf("function preferHighAdQuality("),b=src.indexOf("const renditionId=",a),ctx={};
 runInNewContext(src.slice(a,b),ctx);
 for(const c of [undefined,{}, {effectiveType:"3g",downlink:10},{saveData:true,downlink:10},{effectiveType:"4g",downlink:1}])assert.equal(ctx.preferHighAdQuality(c),false);
 assert.equal(ctx.preferHighAdQuality({effectiveType:"4g",downlink:5}),true);
 assert.match(src,/prepareAdVideoSource\(hq,true,6000\)/);
 assert.match(src,/const variant=await lightPromise/);
 assert.match(src,/else if\(banner\)releaseAdObjectURL\(node\)/);
});

test("inicio adelanta token sin reutilizarlo entre cuentas ni emitir selecciones sin permiso",async()=>{
 const src=read("taskflow-ads-bridge.js"),a=src.indexOf("let entryStartupToken=null;"),b=src.indexOf("const audienceKey",a);
 let uid="account-a",permitted=true,requests=0,resolve;
 const ctx={Date,signedInAccount:()=>uid,audienceIsCurrent:()=>permitted,verticalApi:()=>({hasShown:()=>false}),audienceScope:uid,deliveryToken:()=>{requests++;return new Promise(r=>{resolve=r})}};
 runInNewContext(src.slice(a,b),ctx);
 ctx.warmEntryStartupToken();ctx.warmEntryStartupToken();assert.equal(requests,1);
 const token=ctx.takeEntryStartupToken(uid);resolve("fixture");assert.equal(await token,"fixture");assert.equal(requests,1);
 ctx.warmEntryStartupToken();const pending=ctx.takeEntryStartupToken(uid);uid="account-b";ctx.audienceScope=uid;resolve("old");assert.equal(await pending,null);
 permitted=false;ctx.warmEntryStartupToken();assert.equal(requests,2);
 assert.match(src,/warmEntryStartupToken\(\);\n  if\(!refreshing\)void refresh\(\)/);
});
test("ingreso usa medio nativo directo sin esperar descarga completa ni alterar otros espacios",()=>{
 const src=read("taskflow-ads-runtime-v157.js");
 assert.match(src,/fastEntry\?cachedEntryMedia\(creative.src,'video'\):await fetchCompleteAdFile/);
 assert.match(src,/fastEntry\?cachedEntryMedia\(creative.src,creative.type\):await fetchCompleteAdFile/);
 assert.match(src,/function prepareAdMedia\(creative,fastEntry=false\)/);
 assert.match(src,/window.TaskFlowAdsV50.prepareBanner=creative=>prepareAdImage\(creative,\{banner:true\}\)/);
 assert.match(src,/placement === 'entry' && window.TaskFlowNoAds\?\.canShowAds\?\.\(\)!==true/);
 assert.match(src,/if \(!canStart\(\)\) return false/);
 assert.match(index,/link.rel='preconnect'/);
 assert.match(index,/const SPLASH_MS=10000/);
});

test("imagen o GIF de ingreso empieza la carga sin esperar el descargador completo",async()=>{
 const src=read("taskflow-ads-runtime-v157.js");
 const a=src.indexOf("function prepareAdImage("),b=src.indexOf("function prepareAdMedia(",a);
 let completeDownloads=0,node;
 class FakeImage{
  constructor(){node=this;this.events=new Map();this.style={};this.dataset={};this.complete=false;this.naturalWidth=1080;this.naturalHeight=1920}
  addEventListener(n,f){this.events.set(n,f)}
  removeEventListener(n){this.events.delete(n)}
  async decode(){}
 }
 const context={Image:FakeImage,exactImage:()=>true,pruneAdLocalFiles(){},adLocalFiles:new Map(),fetchCompleteAdFile:()=>{completeDownloads++;return new Promise(()=>{})},setLocalAdSource:(n,b,s)=>{n.src=s},setTimeout:()=>1,clearTimeout(){},queueMicrotask,disposeMedia(){},releaseAdObjectURL(){}};
 runInNewContext(src.slice(a,b),context);
 for(const type of ["image","gif"]){
  const job=context.prepareAdImage({type,src:"https://example.test/"+type,mediaWidth:1080,mediaHeight:1920},{fastEntry:true});
  assert.equal(node.src,"https://example.test/"+type);
  node.complete=true;await node.events.get("load")();
  assert.equal(await job.promise,node);
 }
 assert.equal(completeDownloads,0);
 const other=context.prepareAdImage({type:"image",src:"https://example.test/other",mediaWidth:1080,mediaHeight:1920});
 assert.equal(completeDownloads,1);other.cancel();assert.equal(await other.promise,null);
});
