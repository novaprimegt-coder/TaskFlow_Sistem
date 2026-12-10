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
 assert.equal(ctx.videoStartBuffer(video,{effectiveType:"3g"}),15);
 assert.equal(ctx.videoStartBuffer(video,{effectiveType:"4g",downlink:5}),10);
 assert.equal(ctx.videoBufferReady(video,10),false);
 video.readyState=4;video.buffered.end=()=>10;
 assert.equal(ctx.videoBufferReady(video,10),true);
 assert.equal(ctx.videoBufferReady(video,15),false);
 video.currentTime=8;assert.equal(ctx.bufferedVideoSeconds(video),2);
 video.buffered={length:2,start:i=>i===0?0:12,end:i=>i===0?9:23};
 assert.equal(ctx.bufferedVideoSeconds(video),1);
 video.duration=10;assert.equal(ctx.videoStartBuffer(video,{saveData:true}),9.9);
});
test("el reproductor reutiliza la precarga y cancela al reemplazar o retirar el creativo",()=>{
 const src=read("taskflow-ads-runtime-v157.js");
 assert.match(src,/!preparedMedia[^\n]*\)preparedMedia=prepareAdMedia\(creative\)/);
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

test("anuncio de ingreso: espera acotada y promoción local sin consumir campaña",async()=>{
 const src=read("taskflow-ads-runtime-v157.js"), bridge=read("taskflow-ads-bridge.js");
 const a=src.indexOf("function waitForEntryCreative("),b=src.indexOf("let showTimer",a);
 let timeout,cleared=0;
 const ctx={ENTRY_AD_GRACE_MS:8000,setTimeout:(fn,ms)=>{assert.equal(ms,8000);timeout=fn;return 1},clearTimeout:()=>cleared++};
 runInNewContext(src.slice(a,b),ctx);
 const node={ready:true};
 assert.equal((await ctx.waitForEntryCreative(Promise.resolve(node))).node,node);
 assert.equal(cleared,1);
 let complete;
 const preparation=new Promise(resolve=>complete=resolve);
 const waiting=ctx.waitForEntryCreative(preparation);
 timeout();assert.equal((await waiting).timedOut,true);
 complete(node);assert.equal(await preparation,node);
 assert.match(src,/promoReady\.has\('entry'\) \|\| entryFallbackDue\(\)/);
 assert.match(src,/armEntryFallback\(\);scheduleVerticalAds\(\)/);
 assert.match(src,/if\(result\.timedOut\)\{[\s\S]*?showMedia\(promoLink\(placement\)/);
 assert.match(src,/detail:\{promo:wasPromo\}/);
 assert.match(bridge,/placement==='entry' && event\.detail\?\.promo && activeVerticalAds\.entry\)\{applyWhenReady\(\);return;\}/);
 assert.match(src,/const available = \(\) => promosEnabled && !document\.hidden && !permissionsOpen\(\) && canShowAds\(\)/);
 assert.match(bridge,/else \{ updateAudience\(\); void connectLiveCatalog\(\); void refresh\(\); void refreshRecommendations\(\); \}/);
});
