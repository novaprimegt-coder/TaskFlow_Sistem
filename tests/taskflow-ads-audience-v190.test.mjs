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

test("el ingreso espera al final de la portada y solo abre un anuncio",async()=>{
 const src=read("taskflow-ads-runtime-v157.js");
 new Script(src);
 const start=src.indexOf("const entryOpportunity ="),end=src.indexOf("async function showInteraction()",start);
 assert.ok(start>=0&&end>start);
 let creative=null,sponsored=false;
 const context={splashPending:true,promoReady:new Set(),entryClosed:false,finishEntryWindow(){},entryShown:false,entrySponsoredShown:false,entry:{getCreative:()=>creative,start:async can=>can(),isSponsored:()=>sponsored},interaction:{isOpen:()=>false},canPresent:()=>true,choosing:()=>false};
 runInNewContext(src.slice(start,end),context);
 assert.equal(await context.showEntry(),false);assert.equal(context.entryShown,false);assert.equal(context.entrySponsoredShown,false);
 assert.equal(await context.showEntry(),false);
 creative={src:"https://example.test/ad.jpg"};sponsored=true;
 assert.equal(await context.showEntry(),false);context.splashPending=false;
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
 assert.match(src,/const selected=creative,pending=prepareAdMedia\(selected\)/);
 assert.match(src,/preparedMedia\|\|prepareAdMedia\(selected\)/);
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

test("Ingreso con promoción propia si falta inventario, sin bloquear interacción",()=>{
 const src=read("taskflow-ads-runtime-v157.js"),bridge=read("taskflow-ads-bridge.js");
 new Script(src);new Script(bridge);
 const start=src.indexOf("function setEntryInventoryPending("),end=src.indexOf("let showTimer",start);
 let scheduled=0;
 const ctx={entryClosed:false,entryInventoryPending:true,window:{TaskFlowAdsV50:{}},scheduleVerticalAds:()=>scheduled++};
 runInNewContext(src.slice(start,end)+"\nthis.pending=()=>entryInventoryPending;",ctx);
 assert.equal(ctx.pending(),true);
 ctx.setEntryInventoryPending(false);assert.equal(ctx.pending(),false);assert.equal(scheduled,1);
 assert.match(src,/promosEnabled && promoReady.has/);
 assert.match(src,/await pending.promise/);
 assert.match(src,/!splashPending && .*entry.getCreative.*promoReady.has/);
 assert.match(src,/entryShown \|\| !entryInventoryPending/);
 assert.doesNotMatch(src,/entryFallbackDue|ENTRY_AD_GRACE_MS/);
 assert.match(bridge,/recentCreativeKeys:\[\]/);
 assert.match(bridge,/rememberVisibleCreative\(ad,slot\)/);
 assert.match(bridge,/setPromoReady\('entry',!pending && !creative/);
});
test("desconexión conserva únicamente el anuncio visible, aprobado y preparado de la misma cuenta",()=>{
 const src=read("taskflow-ads-bridge.js");
 const start=src.indexOf("function canPreserveOfflineVertical("),end=src.indexOf("function withdrawPreviousArea",start);
 const ad={placement:"entry",campaignId:"c1",id:"a1",renderRevision:"rev"};
 let permitted=true,account="u1",prepared=true,sponsored=true,closed=0,removed=0;
 const api={isSponsored:()=>sponsored,canFinishOffline:()=>prepared,setCreative:()=>removed++,close:()=>closed++};
 const ctx={navigator:{onLine:false},adsPermitted:()=>permitted,audienceState:"available",audienceKey:x=>x,signedInAccount:()=>account,audienceScope:"u1",catalog:[ad],adEligible:()=>true,
  recommendations:new Map(),checkedSlots:new Set(),emptyChecks:new Map(),bannerStatus:new Map(),bannerSlots:()=>[],window:{},VERTICAL_PLACEMENTS:["entry"],verticalApi:()=>api,activeVerticalAds:{entry:ad}};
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
 assert.match(src,/prepareAdVideoSource\(variant,true\)/);assert.match(src,/active=prepareAdVideoSource\(creative\)/);
});

test("Full HD de alta calidad por defecto salvo ahorro de datos o red lenta",()=>{
 const src=read("taskflow-ads-runtime-v157.js"),a=src.indexOf("function preferHighAdQuality("),b=src.indexOf("const renditionId=",a),ctx={};
 runInNewContext(src.slice(a,b),ctx);
 for(const c of [undefined,{}])assert.equal(ctx.preferHighAdQuality(c),true);
 for(const c of [{effectiveType:"3g",downlink:10},{saveData:true,downlink:10},{effectiveType:"4g",downlink:1}])assert.equal(ctx.preferHighAdQuality(c),false);
 assert.equal(ctx.preferHighAdQuality({effectiveType:"4g",downlink:5}),true);
 assert.match(src,/prepareAdVideoSource\(hq,true,15000\)/);
 assert.match(src,/const variant=await lightPromise/);
 assert.match(src,/else if\(banner\)releaseAdObjectURL\(node\)/);
});

test("V12.21: no repetir último creativo al reabrir ni anuncios asignados a otros espacios",()=>{
 const src=read("taskflow-ads-bridge.js");
 const start=src.indexOf("const rotationMemory="),end=src.indexOf("function retryRecommendations",start);
 const storage=new Map(),recommendations=new Map(),completedSelections=new Set();
 const ctx={Date,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},recommendations,completedSelections,VERTICAL_PLACEMENTS:["entry","interaction"],audienceIsCurrent:()=>true,signedInAccount:()=>"user1"};
 runInNewContext(src.slice(start,end),ctx);
 ctx.rememberVisibleCreative({campaignId:"cmp_one",id:"ad_one"},"entry");
 assert.equal(ctx.rotationExclusions("user1","entry","entry").join(","),"cmp_one|ad_one");
 recommendations.set("banner1",{campaignId:"cmp_two",adId:"ad_two",expiresAt:Date.now()+10000,selectionToken:"t1"});
 assert.equal(ctx.rotationExclusions("user1","banner","banner2").join(","),"cmp_two|ad_two");
 assert.equal(ctx.rotationExclusions("user2","entry","entry").length,0);
 assert.ok(JSON.stringify(ctx.rotationRequest("entry","entry","session","user1")).length<3000);
});

test("La exclusión de una vista caduca y un anuncio fallido cede el turno",()=>{
 const src=read("taskflow-ads-bridge.js"),storage=new Map();
 let now=100000;
 const scope=()=>{const ctx={Date:{now:()=>now},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
  recommendations:new Map(),completedSelections:new Set(),VERTICAL_PLACEMENTS:["entry","interaction"],audienceIsCurrent:()=>true,signedInAccount:()=>"user1"};
  runInNewContext(src.slice(src.indexOf("const rotationMemory="),src.indexOf("function retryRecommendations")),ctx);
  return ctx;
 };
 const c=scope(),last=c.rotationStorageKey("user1","last:entry");
 storage.set(last,"cmp_one|ad_one");
 assert.equal(c.rotationExclusions("user1","entry","entry").length,0);
 c.rememberVisibleCreative({campaignId:"cmp_one",id:"ad_one"},"entry");
 now+=59000;
 assert.equal(scope().rotationExclusions("user1","entry","entry").length,1);
 now+=2000;
 const payload=scope().rotationRequest("entry","entry","session","user1",["cmp_two|ad_two"]);
 assert.deepEqual([...payload.excludedCreativeKeys],["cmp_two|ad_two"]);
 assert.deepEqual([...payload.recentCreativeKeys],["cmp_one|ad_one"]);
 assert.equal(payload.fullHD,true);
});

test("Copias de la selección solo corresponden al original exacto y al servicio oficial",async()=>{
 const source=read("taskflow-ads-runtime-v157.js");
 const ctx={crypto:webcrypto,TextEncoder,AbortController,setTimeout,clearTimeout,fetch:async()=>{throw Error("sin manifiesto")}};
 runInNewContext(source.slice(source.indexOf("const RENDITION_ROOT="),source.indexOf("function prepareAdVideo(")),ctx);
 const src="https://example.test/original.mp4";
 const sourceHash=Buffer.from(await webcrypto.subtle.digest("SHA-256",new TextEncoder().encode(src))).toString("hex");
 const ad={src,campaignId:"cmp123",creativeId:"ad123",duration:12,profiles:{sourceHash,hq:8100000,light:2800000}};
 const copy=await ctx.resolveAdVideoRendition(ad,true);
 assert.equal(copy.mediaWidth,1080);assert.equal(copy.mediaHeight,1920);
 const lite=await ctx.resolveAdVideoRendition({...ad,profiles:{sourceHash,light:3000000,compact:1400000}},false,true);
 assert.match(lite.src,/rendition-v1215\/compact\/cmp123\/ad123$/);
 assert.match(copy.src,/rendition-v1216\/media\/cmp123\/ad123$/);
 assert.equal(await ctx.resolveAdVideoRendition({...ad,src:"https://example.test/edited.mp4"},true),null);
 assert.equal(await ctx.resolveAdVideoRendition({...ad,profiles:{sourceHash,hq:0}},true),null);
});

test("Una reserva vigente de un archivo fallido cede el turno sin repetir la solicitud válida",async()=>{
 const src=read("taskflow-ads-bridge.js");
 const token="a5b682d1-16bc-4949-98ff-2bc3ad1bb171";
 const catalog=["bad","good"].map(id=>({id,campaignId:"cmp_"+id,src:"https://example.test/"+id,placement:"entry"}));
 const recommendations=new Map([["entry",{campaignId:"cmp_bad",adId:"bad",selectionToken:"previous",expiresAt:Date.now()+60000}]]);
 let calls=0;
 const ctx={catalog,recommendations,completedSelections:new Set(),checkedSlots:new Set(),emptyChecks:new Map(),
  verticalFailures:new Map([[catalog[0].src,Date.now()+60000]]),bannerFailures:new Map(),
  VERTICAL_PLACEMENTS:["entry"],catalogRevision:1,audienceScope:"owner",selectedTopic:"",
  adsPermitted:()=>true,audienceIsCurrent:()=>true,analyticsSessionId:()=>token,adEligible:()=>true,
  deliveryToken:async()=>"test",bannerSlots:()=>[],verticalApi:()=>({}),publicCreativeKey:(c,a)=>c+"|"+a,
  rotationRequest:(p,s,i,u,keys)=>({excludedCreativeKeys:keys}),rotationExclusions:()=>[],
  applyWhenReady(){},clearRecommendationRetry(){},AbortController,setTimeout,clearTimeout,SELECTION_URL:"https://example.test/choose",
  fetch:async(url,request)=>{
   calls++;assert.deepEqual(JSON.parse(request.body).excludedCreativeKeys,["cmp_bad|bad"]);
   return Response.json({campaignId:"cmp_good",adId:"good",selectionToken:token,adCode:"123456"});
  }};
 runInNewContext(src.slice(src.indexOf("async function loadRecommendations()"),src.indexOf("function settleUnavailable()"))+
  src.slice(src.indexOf("function selectedCreatives("),src.indexOf("function queueBanner(")),ctx);
 await ctx.loadRecommendations();
 assert.equal(recommendations.get("entry").adId,"good");
 await ctx.loadRecommendations();
 assert.equal(calls,1);
});

test("Una vez abierta la página, un ingreso tardío no bloquea ni desplaza el contenido",()=>{
 const src=read("taskflow-ads-runtime-v157.js");
 const start=src.indexOf("let entryClosed="),end=src.indexOf("let showTimer",start);
 let timer,reveals=0,creative={src:"mock"};
 const ctx={window:{TaskFlowAdsV50:{refresh(){}}},navigator:{onLine:true},paidNoAds:()=>false,
  entry:{isRunning:()=>false,isSponsored:()=>false,setCreative:c=>creative=c,getCreative:()=>creative},
  requestAnimationFrame:f=>f(),Event,document:{getElementById:id=>id==='tfEntryCover'?{remove:()=>reveals++}:null,addEventListener(){},dispatchEvent(){}},
  setTimeout:f=>{timer=f;return 1},clearTimeout(){},scheduleVerticalAds(){}};
 runInNewContext(src.slice(start,end)+src.slice(src.indexOf("const entryOpportunity ="),src.indexOf("const canEnter ="))+
  "\nthis.ready=entryOpportunity;this.pending=()=>entryInventoryPending;",ctx);
 assert.equal(ctx.ready(),true);timer();assert.equal(creative,null);
 creative={src:"late"};ctx.setEntryInventoryPending(true);timer();
 assert.equal(ctx.ready(),false);assert.equal(ctx.pending(),false);assert.equal(reveals,1);
});

test("La promoción de ingreso se muestra una sola vez y no es una impresión de cliente",async()=>{
 const src=read("taskflow-ads-runtime-v157.js");
 const context={splashPending:false,promoReady:new Set(['entry']),entryClosed:false,entryShown:false,
  entrySponsoredShown:false,entry:{getCreative:()=>null,start:async can=>can(),isSponsored:()=>false},
  interaction:{isOpen:()=>false},canPresent:()=>true,choosing:()=>false,finishEntryWindow(){}};
 runInNewContext(src.slice(src.indexOf("const entryOpportunity ="),src.indexOf("async function showInteraction()")),context);
 assert.equal(await context.showEntry(),true);
 assert.equal(context.entrySponsoredShown,false);
 assert.equal(await context.showEntry(),false);
 assert.match(src,/visible && playing && !showingPromo && !reportedVisible/);
});

test("La portada sobrevive al cambio de documento, muestra 100 y termina a los diez segundos",async()=>{
 const src=read("index.html");
 let now=0,frame,completeTime,mounted;
 const values=[];
 const bar={getAttribute:()=>String(values.at(-1)),setAttribute:(_,v)=>values.push(Number(v)),querySelector:()=>({style:{}})};
 const ctx={window:{TaskFlowEntryAdV56:{}},performance:{now:()=>now},
  document:{getElementById:()=>bar,addEventListener:(_,cb)=>mounted=cb},
  requestAnimationFrame:fn=>{frame=fn;return 1},cancelAnimationFrame(){},
  setTimeout:(fn,ms)=>{completeTime=now+ms;fn()}};
 runInNewContext(src.slice(src.indexOf('const SPLASH_MS='),src.indexOf('const warm=new Map()')),ctx);
 ctx.window.__tfPrepareEntry();
 now=4000;frame();mounted();
 now=8350;ctx.window.__tfProgress();assert.equal(values.at(-1),84);
 now=9500;frame();now=9890;frame();now=9906;frame();
 await ctx.window.__tfEntryReady;
 assert.equal(completeTime,10000);assert.equal(values.at(-1),100);
 assert.deepEqual(values,[...new Set(values)].sort((a,b)=>a-b));
});
