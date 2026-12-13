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
const creative={type:'video',src:'https://example.test/video.mp4',mediaWidth:1080,mediaHeight:1920};
function harness(){
 let node,seq=0;const timers=new Map();
 const context={HTMLVideoElement:FakeVideo,document:{createElement(){return node=new FakeVideo()}},Image:class{},releaseAdAudio(){},navigator:{connection:{effectiveType:'4g'}},fetchCompleteAdFile:async()=>null,setLocalAdSource:(node,blob,src)=>{node.src=src},releaseAdObjectURL(){},setTimeout(fn){const id=++seq;timers.set(id,fn);return id;},clearTimeout:id=>timers.delete(id),setInterval(fn){const id=++seq;timers.set(id,fn);return id;},clearInterval:id=>timers.delete(id),WIDTH:1080,HEIGHT:1920,HOLD_MS:10000,VIDEO_MAX_SECONDS:180,VIDEO_TOLERANCE:.05};
 runInNewContext(extract('function exactImage','// Download complete public media once')+extract('const VIDEO_PRELOAD_LIMIT_MS','function prepareAdImage')+'\nthis.prepare=prepareAdVideo;this.progressive=prepareAdVideoSource;',context);
 return {context,get node(){return node},timers};
}
test('primer fotograma no abre anuncio; exige reserva continua',async()=>{
 const h=harness();let resolved=false;const job=h.context.prepare(creative);const p=job.promise.then(n=>{resolved=true;return n});await Promise.resolve();
 const n=h.node;n.readyState=2;n.ranges=[[0,1]];n.fire('loadeddata');await Promise.resolve();assert.equal(resolved,false);
 n.readyState=4;n.ranges=[[0,1],[8,20]];n.fire('progress');await Promise.resolve();assert.equal(resolved,false);
 n.ranges=[[0,2.5]];n.fire('progress');assert.equal(await p,n);assert.equal(h.timers.size,0);assert.equal(n.preload,'auto');
});
test('video de diez segundos usa duración real y conserva HD autorizado',async()=>{
 const h=harness(),job=h.context.prepare({...creative,mediaWidth:2160,mediaHeight:3840});await Promise.resolve();
 const n=h.node;n.duration=9.98;n.videoWidth=2160;n.videoHeight=3840;n.readyState=3;n.ranges=[[0,9.98]];n.fire('canplay');assert.equal(await job.promise,n);
});
test('error, cancelación y contenido incompleto liberan el reproductor',async()=>{
 for(const mode of ['error','abort','timeout']){
  const h=harness(),job=h.context.prepare(creative);await new Promise(resolve=>setImmediate(resolve));const n=h.node;
  if(mode==='error')n.fire('error');else if(mode==='abort')job.cancel();else {assert.equal(h.timers.size,2);[...h.timers.values()].at(-1)();}
  assert.equal(await job.promise,null);assert.equal(n.src,'');assert.equal(h.timers.size,0);
 }
});
test('formato o dimensiones ajenas se rechazan',async()=>{
 const h=harness(),job=h.context.prepare(creative);await new Promise(resolve=>setImmediate(resolve));const n=h.node;n.videoWidth=720;n.readyState=3;n.ranges=[[0,30]];n.fire('loadedmetadata');assert.equal(await job.promise,null);
});
test('contador solo avanza con video real; bloqueo prolongado libera interfaz',()=>{
 const v=new FakeVideo();v.readyState=4;v.paused=false;
 let now=0,closed=0;const events=[];
 const c={media:v,HTMLVideoElement:FakeVideo,performance:{now:()=>now},document:{hidden:false,documentElement:{classList:{contains:()=>false}},dispatchEvent:e=>events.push(e)},permissionsOpen:()=>false,
 clearTimeout(){},setTimeout(){return 1},timer:0,clockActive:false,elapsed:0,lastTick:0,lastVideoTime:0,stalledFor:0,reportedVisible:false,showingPromo:false,HOLD_MS:10000,VIDEO_STALL_MS:8000,playingCreative:creative,placement:'entry',updateClock(){},close(){closed++;c.media=null},CustomEvent:class{constructor(type,opts){this.type=type;this.detail=opts.detail}}};
 runInNewContext(extract('  function advanceClock()','  function fitMedia()')+'\nthis.tick=advanceClock;',c);
 c.tick();
 for(let i=0;i<10;i++){now+=100;v.currentTime+=.1;c.tick();}
 assert.ok(c.elapsed>=999&&c.elapsed<=1000.01);assert.equal(events.filter(e=>e.type==='taskflow:ads-media-visible').length,1);
 for(let i=0;i<20;i++){now+=100;c.tick();}assert.ok(c.elapsed<=1000.01);assert.equal(closed,0);
 v.currentTime+=.1;now+=100;c.tick();assert.equal(c.stalledFor,0);
 for(let i=0;i<81;i++){now+=100;c.tick();}assert.equal(closed,1);assert.equal(events.at(-1).type,'taskflow:ad-media-rejected');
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

test('una copia ligera verificada puede iniciar con HAVE_ENOUGH_DATA sin esperar una reserva artificial',async()=>{
 const h=harness(),job=h.context.progressive(creative,true);
 await Promise.resolve();
 const n=h.node;n.readyState=2;n.ranges=[[0,.1]];n.fire('loadeddata');
 let resolved=false;job.promise.then(()=>{resolved=true});await Promise.resolve();assert.equal(resolved,false);
 n.readyState=4;n.ranges=[[0,.8]];n.fire('canplaythrough');assert.equal(await job.promise,n);
});

test('un original del archivo ADS inicia por rangos, sin descargar dos veces ni reducir la resolución',async()=>{
 const h=harness(),src='https://vgjpzvkfzahziwzwwkbx.supabase.co/functions/v1/taskflow-ads-media-drive-v1212/play/cmp_test/ad_test/12345678-abcd-1234-1234-123456789abc';
 let downloads=0;h.context.fetchCompleteAdFile=async()=>{downloads++;return null};
 const job=h.context.prepare({...creative,src});await Promise.resolve();
 const n=h.node;assert.equal(n.src,src);assert.equal(downloads,0);
 n.readyState=3;n.ranges=[[0,2.5]];n.fire('canplay');
 assert.equal(await job.promise,n);assert.equal(n.videoWidth,1080);assert.equal(n.videoHeight,1920);
});
