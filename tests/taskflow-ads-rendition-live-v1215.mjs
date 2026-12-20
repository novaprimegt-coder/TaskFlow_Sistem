import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createServer} from 'node:http';
const base='https://vgjpzvkfzahziwzwwkbx.supabase.co/functions/v1/taskflow-ads-rendition-v1215';
// Solo se leen el catálogo, los manifiestos y los bytes. No pedir selecciones
// de pago ni emitir confirmaciones, impresiones o clics durante este ensayo.
import {createHash} from 'node:crypto';
const checked=new Map();
let token='';
do {
 const url=new URL('https://firestore.googleapis.com/v1/projects/taskflow-b0ece/databases/(default)/documents/adsPublicCampaigns');
 url.searchParams.set('pageSize','50');if(token)url.searchParams.set('pageToken',token);
 const catalog=await fetch(url,{signal:AbortSignal.timeout(15000)});assert.equal(catalog.status,200);
 const data=await catalog.json();token=data.nextPageToken;
 for(const doc of data.documents||[]){
  const fields=doc.fields,cid=fields.campaignId?.stringValue;
  if(!/^[A-Za-z0-9_-]{3,128}$/.test(cid||'')||fields.status?.stringValue!=='active'||fields.approvalStatus?.stringValue!=='approved')continue;
  for(const entry of fields.ads?.arrayValue?.values||[]){
   const f=entry.mapValue.fields,aid=f.id?.stringValue,slot=f.placement?.stringValue;
   if(!/^[A-Za-z0-9_-]{3,128}$/.test(aid||'')||f.type?.stringValue!=='video'||!['entry','interaction'].includes(slot)||checked.has(slot))continue;
   const manifest=await fetch(base+'/manifest/'+cid+'/'+aid,{signal:AbortSignal.timeout(15000)});
   if(manifest.status===404)continue;
   assert.equal(manifest.status,200);const m=await manifest.json();
   assert.equal(m.source,f.src.stringValue);assert.ok(m.bytes>0&&m.bytes<=8*1024*1024);
   assert.equal(m.url,base+'/media/'+cid+'/'+aid);
   checked.set(slot,{f,cid,aid,m});
  }
 }
}while(token&&checked.size<2);
assert.ok(checked.size,'No hay videos móviles aprobados para probar.');
const runtime=readFileSync(new URL('../taskflow-ads-runtime-v157.js',import.meta.url),'utf8');
const source=runtime.slice(runtime.indexOf('const WIDTH = 1080;'),runtime.indexOf('function sponsorLink(')).replace("function failed(){finish(false)}","function failed(){console.log('QA video failure:',node.error?.code||0,node.error?.message||'',node.readyState,node.videoWidth,node.videoHeight,node.duration,Array.from({length:node.buffered.length},(_,i)=>[node.buffered.start(i),node.buffered.end(i)]));finish(false)}");
assert.ok(source.includes('function prepareAdVideo('));
const server=createServer((_,res)=>{res.writeHead(200,{'Content-Type':'text/html'});res.end('<!doctype html><html><body></body></html>')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 browser=await chromium.launch({channel:'chrome',headless:true,args:['--autoplay-policy=no-user-gesture-required']});
 const page=await browser.newPage({viewport:{width:360,height:740}});
 page.on('console',m=>console.log('Browser:',m.text()));page.on('requestfailed',r=>console.log('Request failed:',r.resourceType(),r.failure()?.errorText));page.on('response',r=>{if(r.url().includes('rendition-v1215'))console.log('Media HTTP',r.status(),r.request().resourceType(),r.headers()['content-type'])});
 await page.goto('http://127.0.0.1:'+server.address().port);
 const codec=await page.evaluate(()=>document.createElement('video').canPlayType('video/mp4; codecs="avc1.640028, mp4a.40.2"'));assert.ok(codec,'Chrome must support H.264/AAC');console.log('H.264/AAC:',codec);
 const cdp=await page.context().newCDPSession(page);await cdp.send('Network.enable');
 await page.addScriptTag({content:'window.TaskFlowAdsV50={};'+source+';window.qa={prepareAdVideo,watchAdVideo,disposeMedia};'});
 await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
 for(const downlink of [4,1]){
 await page.evaluate(speed=>Object.defineProperty(navigator,'connection',{configurable:true,value:{effectiveType:speed>1?'4g':'3g',downlink:speed,saveData:false}}),downlink);
 await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:downlink>1?70:250,downloadThroughput:downlink*128000,uploadThroughput:32000,connectionType:downlink>1?'cellular4g':'cellular3g'});
 for(const {f,cid,aid,m} of checked.values()){
  const compact=await fetch(base+'/compact-info/'+cid+'/'+aid,{signal:AbortSignal.timeout(15000)});
  const small=compact.status===200?await compact.json():null;
  if(m.bytes*8/m.duration>=880000)assert(small?.bytes>0&&small.bytes<m.bytes&&small.source===m.source);
  const creative={type:'video',campaignId:cid,creativeId:aid,src:f.src.stringValue,duration:Number(f.duration.doubleValue??f.duration.integerValue),mediaWidth:Number(f.width.integerValue??f.width.doubleValue),mediaHeight:Number(f.height.integerValue??f.height.doubleValue),
   profiles:{sourceHash:createHash('sha256').update(m.source).digest('hex'),light:m.bytes,hq:0,compact:small?.bytes||0}};
  const result=await page.evaluate(async c=>{
   const t=performance.now(),v=await qa.prepareAdVideo(c).promise;
   if(!v)return {ready:false};
   window.qaVideo=v;window.qaStalls=0;window.qaFailed=0;
   document.body.append(v);
   window.qaStop=qa.watchAdVideo(v,{onRecovery:x=>{if(x)window.qaStalls++},onPlaying(){},onFailure:()=>window.qaFailed++});
   await v.play();
   return {ready:true,src:v.src,width:v.videoWidth,height:v.videoHeight,ms:Math.round(performance.now()-t)};
  },creative);
  assert.equal(result.ready,true);assert.equal(result.src,downlink===1&&small?small.url:m.url,'Must use verified variant for this connection');assert.equal(result.width,1080);assert.equal(result.height,1920);
  await page.waitForFunction(()=>window.qaVideo.currentTime>=10||window.qaVideo.ended,{},{timeout:35000});
  const playback=await page.evaluate(()=>{const v=window.qaVideo;const r={time:v.currentTime,stalls:window.qaStalls,failed:window.qaFailed};window.qaStop();qa.disposeMedia(v);v.remove();return r});
  console.log('Real '+f.placement.stringValue+' at '+downlink+' Mbps: startup '+result.ms+'ms, playback '+playback.time.toFixed(2)+'s, '+playback.stalls+' recoveries.');
  assert.ok(playback.time>=10);assert.equal(playback.failed,0);assert.equal(playback.stalls,0,'El anuncio necesitó recuperación');
 }
 }
}finally{await browser?.close();await new Promise(r=>server.close(r))}
