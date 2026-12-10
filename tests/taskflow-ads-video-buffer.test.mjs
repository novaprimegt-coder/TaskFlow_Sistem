import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const src=read('taskflow-ads-runtime-v157.js');
const bridge=read('taskflow-ads-bridge.js');
const extract=(from,to)=>src.slice(src.indexOf(from),src.indexOf(to,src.indexOf(from)));
class FakeVideo {
 constructor(){this.readyState=0;this.duration=30;this.videoWidth=1080;this.videoHeight=1920;this.ranges=[];this.events=new Map();this.dataset={};this.paused=true;this.ended=false;this.currentTime=0;this.src='';}
 get buffered(){return {length:this.ranges.length,start:i=>this.ranges[i][0],end:i=>this.ranges[i][1]};}
 setAttribute(){} removeAttribute(k){if(k==='src')this.src='';} load(){} pause(){this.paused=true;}
 addEventListener(k,f){this.events.set(k,f);} removeEventListener(k,f){if(this.events.get(k)===f)this.events.delete(k);} fire(k){this.events.get(k)?.();}
}
function harness(){
 let node,tick=0,seq=0;const timers=new Map();
 const context={HTMLVideoElement:FakeVideo,document:{createElement(){return node=new FakeVideo()}},Image:class{},releaseAdAudio(){},
 setTimeout(fn,ms){const id=++seq;timers.set(id,fn);fn.delay=ms;return id;},clearTimeout:id=>timers.delete(id),
 setInterval(fn){const id=++seq;timers.set(id,fn);return id;},clearInterval:id=>timers.delete(id),queueMicrotask,
 WIDTH:1080,HEIGHT:1920,HOLD_MS:10000,VIDEO_MAX_SECONDS:180,VIDEO_TOLERANCE:.05,VIDEO_BUFFER_SECONDS:12,VIDEO_BUFFER_GRACE_MS:1200,VIDEO_PREPARE_MS:26000};
 runInNewContext(extract('function exactImage','function releaseAdAudio')+'\nthis.load=loadMedia;this.ready=videoBufferReady;',context);
 return {context,get node(){return node},timers,runDelay(ms){const item=[...timers.entries()].find(([,f])=>f.delay===ms);assert.ok(item,'Missing timeout '+ms);timers.delete(item[0]);item[1]();}};
}
const creative={type:'video',src:'https://example.test/video.mp4',mediaWidth:1080,mediaHeight:1920};
test('prefiere reserva continua sin bloquear indefinidamente el primer fotograma',async()=>{
 const h=harness();let resolved=false;const p=h.context.load(creative).then(n=>{resolved=true;return n});
 const n=h.node;n.readyState=2;n.ranges=[[0,1]];n.fire('loadeddata');await Promise.resolve();assert.equal(resolved,false);
 n.readyState=4;n.ranges=[[0,4],[8,20]];n.fire('progress');await Promise.resolve();assert.equal(resolved,false);
 n.ranges=[[0,12]];n.fire('progress');assert.equal(await p,n);assert.equal(h.timers.size,0);assert.equal(n.preload,'auto');
});
test('video reproducible con reserva corta se entrega al anuncio inicial',async()=>{
 const h=harness(),p=h.context.load(creative),n=h.node;n.readyState=2;n.ranges=[[0,.25]];n.fire('loadeddata');
 h.runDelay(1200);assert.equal(await p,n);assert.equal(h.timers.size,0);assert.equal(n.src,creative.src);
});
test('video de diez segundos usa duración real y conserva HD autorizado',async()=>{
 const h=harness(),p=h.context.load({...creative,mediaWidth:2160,mediaHeight:3840});
 const n=h.node;n.duration=9.98;n.videoWidth=2160;n.videoHeight=3840;n.readyState=3;n.ranges=[[0,9.98]];n.fire('canplay');assert.equal(await p,n);
});
test('error, cancelación y contenido incompleto liberan el reproductor',async()=>{
 for(const mode of ['error','abort','timeout']){
  const h=harness(),ctrl=new AbortController(),p=h.context.load(creative,ctrl.signal),n=h.node;
  if(mode==='error')n.fire('error');else if(mode==='abort')ctrl.abort();else [...h.timers.values()][0]();
  assert.equal(await p,null);assert.equal(n.src,'');assert.equal(h.timers.size,0);
 }
});
test('formato o dimensiones ajenas se rechazan',async()=>{
 const h=harness(),p=h.context.load(creative),n=h.node;n.videoWidth=720;n.readyState=3;n.ranges=[[0,30]];n.fire('loadedmetadata');assert.equal(await p,null);
});
test('contador solo avanza con video real; bloqueo prolongado libera interfaz',()=>{
 const v=new FakeVideo();v.readyState=4;v.paused=false;
 let now=0,closed=0;const events=[];
 const c={media:v,HTMLVideoElement:FakeVideo,performance:{now:()=>now},document:{hidden:false,documentElement:{classList:{contains:()=>false}},dispatchEvent:e=>events.push(e)},permissionsOpen:()=>false,
 clearTimeout(){},setTimeout(){return 1},timer:0,clockActive:false,elapsed:0,lastTick:0,lastVideoTime:0,stalledFor:0,reportedVisible:false,showingPromo:false,HOLD_MS:10000,VIDEO_STALL_MS:8000,playingCreative:creative,placement:'entry',entryShown:true,entrySponsoredShown:true,updateClock(){},close(){closed++;c.media=null},CustomEvent:class{constructor(type,opts){this.type=type;this.detail=opts.detail}}};
 runInNewContext(extract('  function advanceClock()','  function fitMedia()')+'\nthis.tick=advanceClock;',c);
 c.tick();
 for(let i=0;i<10;i++){now+=100;v.currentTime+=.1;c.tick();}
 assert.ok(c.elapsed>=999&&c.elapsed<=1000.01);assert.equal(events.filter(e=>e.type==='taskflow:ads-media-visible').length,1);
 for(let i=0;i<20;i++){now+=100;c.tick();}assert.ok(c.elapsed<=1000.01);assert.equal(closed,0);
 v.currentTime+=.1;now+=100;c.tick();assert.equal(c.stalledFor,0);
 for(let i=0;i<81;i++){now+=100;c.tick();}assert.equal(closed,1);assert.equal(events.at(-1).type,'taskflow:ad-media-rejected');assert.equal(c.entryShown,false);assert.equal(c.entrySponsoredShown,false);
});
test('impresión requiere medio realmente listo y video iniciado',()=>{
 const start=bridge.indexOf('function adMediaPlaying('),end=bridge.indexOf('function recordVisibleAd',start),c={};
 runInNewContext(bridge.slice(start,end)+'\nthis.check=adMediaPlaying;',c);
 assert.equal(c.check({tagName:'VIDEO',paused:false,ended:false,readyState:1,currentTime:0}),false);
 assert.equal(c.check({tagName:'VIDEO',paused:true,ended:false,readyState:4,currentTime:2}),false);
 assert.equal(c.check({tagName:'VIDEO',paused:false,ended:false,readyState:3,currentTime:2}),true);
 assert.equal(c.check({tagName:'IMG',complete:true,naturalWidth:1080}),true);
 assert.ok(read('index.html').includes('video-buffer-v12-9'));
});

test('ingreso abre el video validado aun si el navegador limita la reserva y conserva la prioridad',async()=>{
 const code=extract('  async function start(canStart)','  function close(force = false)');
 const h=harness();const opened=[],events=[];
 const c={creative,media:null,prepared:null,starting:false,placement:'entry',promosEnabled:true,promoReady:new Set(),window:{TaskFlowNoAds:{waitForStatus:async()=>{}}},document:{dispatchEvent:e=>events.push(e)},CustomEvent:class{constructor(type,opts){this.type=type;this.detail=opts.detail}},prepareVideo(selected){return {selected,promise:h.context.load(selected)}},loadMedia:h.context.load,disposeMedia(){},showMedia(node,selected){opened.push({node,selected});c.media=node}};
 runInNewContext(code+'\nthis.start=start;',c);
 const p=c.start(()=>true);await new Promise(resolve=>setImmediate(resolve));const n=h.node;assert.ok(n);
 n.readyState=2;n.ranges=[[0,.5]];n.fire('loadeddata');h.runDelay(1200);
 assert.equal(await p,true);assert.equal(opened.length,1);assert.equal(opened[0].node,n);assert.equal(opened[0].selected,creative);assert.equal(events.length,0);
 assert.equal(await c.start(()=>true),false,'Sin diálogo duplicado');
 const selection=extract('const entryOpportunity =','window.TaskFlowEntryAdV56 =');
 const q=[];let entryCalls=0,interactionCalls=0;
 const scheduler={entryShown:false,entrySponsoredShown:false,interactionArmed:true,showTimer:0,entry:{getCreative:()=>creative,isRunning:()=>false,start:async()=>{entryCalls++;return true},isSponsored:()=>true},interaction:{isOpen:()=>false,start:async()=>{interactionCalls++;return true}},canPresent:()=>true,choosing:()=>false,readCount:()=>10,REQUIRED_TAPS:10,setCount(){},promoReady:new Set(),setTimeout:fn=>{q.push(fn);return 1}};
 runInNewContext(selection+'\nthis.schedule=scheduleVerticalAds;',scheduler);
 scheduler.schedule();q.shift()();await new Promise(resolve=>setImmediate(resolve));assert.equal(entryCalls,1);assert.equal(interactionCalls,0);assert.equal(scheduler.entrySponsoredShown,true);
});
