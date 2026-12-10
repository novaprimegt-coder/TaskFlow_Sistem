import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createServer} from 'node:http';
const base='https://vgjpzvkfzahziwzwwkbx.supabase.co/functions/v1/taskflow-ads-rendition-v1215';
const highBase=base.replace('v1215','v1216');
const cid='cmp_mxi10mj2_tjzfdie';
const catalog=await fetch('https://firestore.googleapis.com/v1/projects/taskflow-b0ece/databases/(default)/documents/adsPublicCampaigns/'+cid,{signal:AbortSignal.timeout(15000)});
assert.equal(catalog.status,200);
const fields=(await catalog.json()).fields;
assert.equal(fields.status.stringValue,'active');assert.equal(fields.approvalStatus.stringValue,'approved');
const entries=fields.ads.arrayValue.values.map(x=>x.mapValue.fields);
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
 await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:250,downloadThroughput:128000,uploadThroughput:32000,connectionType:'cellular3g'});
 await page.addScriptTag({content:'window.TaskFlowAdsV50={};'+source+';window.qa={prepareAdVideo,watchAdVideo,disposeMedia};'});
 for(const quality of ['high','light']){
  const high=quality==='high';
  await page.evaluate(high=>Object.defineProperty(navigator,'connection',{configurable:true,value:{effectiveType:high?'4g':'3g',downlink:high?8:1,saveData:false}}),high);
  await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:high?40:250,downloadThroughput:high?1000000:128000,uploadThroughput:32000,connectionType:high?'cellular4g':'cellular3g'});
 for(const aid of ['ad_mxi15hgr_yzo1hnv','ad_mxi10mja_8ues5fv']){
  const f=entries.find(x=>x.id.stringValue===aid);assert.ok(f);
  const manifest=await fetch((high?highBase:base)+'/manifest/'+cid+'/'+aid,{signal:AbortSignal.timeout(15000)});assert.equal(manifest.status,200);const m=await manifest.json();
  assert.equal(m.source,f.src.stringValue);assert.ok(high?m.bytes>7000000&&m.bytes<12582912:m.bytes<4000000);
  const creative={type:'video',campaignId:cid,creativeId:aid,src:f.src.stringValue,duration:Number(f.duration.doubleValue??f.duration.integerValue),mediaWidth:Number(f.width.integerValue??f.width.doubleValue),mediaHeight:Number(f.height.integerValue??f.height.doubleValue)};
  const result=await page.evaluate(async c=>{
   const t=performance.now(),v=await qa.prepareAdVideo(c).promise;
   if(!v)return {ready:false};
   window.qaVideo=v;window.qaStalls=0;window.qaFailed=0;
   document.body.append(v);
   window.qaStop=qa.watchAdVideo(v,{onRecovery:x=>{if(x)window.qaStalls++},onPlaying(){},onFailure:()=>window.qaFailed++});
   await v.play();
   return {ready:true,src:v.src,width:v.videoWidth,height:v.videoHeight,ms:Math.round(performance.now()-t)};
  },creative);
  assert.equal(result.ready,true);assert.equal(result.src,m.url,'Must use verified lightweight copy, not original');assert.equal(result.width,1080);assert.equal(result.height,1920);
  await page.waitForFunction(()=>window.qaVideo.currentTime>=10||window.qaVideo.ended,{},{timeout:35000});
  const playback=await page.evaluate(()=>{const v=window.qaVideo;const r={time:v.currentTime,stalls:window.qaStalls,failed:window.qaFailed};window.qaStop();qa.disposeMedia(v);v.remove();return r});
  assert.ok(playback.time>=10);assert.equal(playback.failed,0);assert.equal(playback.stalls,0,'No recovery needed at 1 Mbps');
  console.log('Quality '+quality+' '+f.placement.stringValue+': startup '+result.ms+'ms, playback '+playback.time.toFixed(2)+'s, '+playback.stalls+' recoveries.');
 }
 }
}finally{await browser?.close();await new Promise(r=>server.close(r))}
