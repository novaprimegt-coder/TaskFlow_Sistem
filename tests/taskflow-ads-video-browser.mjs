import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFileSync,statSync,createReadStream} from 'node:fs';
import {createServer} from 'node:http';
const runtime=readFileSync(new URL('../taskflow-ads-runtime-v157.js',import.meta.url),'utf8');
const fixtures={'/video.webm':[process.argv[2],'video/webm'],'/banner.gif':[process.argv[3],'image/gif'],'/vertical.png':[process.argv[4],'image/png']};
const requests={};
const server=createServer((req,res)=>{
 const item=fixtures[req.url];
 if(!item){res.writeHead(200,{'Content-Type':'text/html'});res.end('<!doctype html><html><body></body></html>');return}
 requests[req.url]=(requests[req.url]||0)+1;
 const [file,type]=item,size=statSync(file).size,m=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');
 const start=m?Number(m[1]):0,end=m&&m[2]?Math.min(size-1,Number(m[2])):size-1;
 if(start>end){res.writeHead(416,{'Content-Range':'bytes */'+size});res.end();return}
 const headers={'Content-Type':type,'Content-Length':end-start+1,'Accept-Ranges':'bytes','Cache-Control':'no-store'};
 if(m)headers['Content-Range']='bytes '+start+'-'+end+'/'+size;
 res.writeHead(m?206:200,headers);
 const stream=createReadStream(file,{start,end});stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());stream.pipe(res);
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 browser=await chromium.launch({headless:true,args:['--autoplay-policy=no-user-gesture-required']});
 const page=await browser.newPage({viewport:{width:360,height:740}});
 page.on('pageerror',e=>console.log('Browser error:',e.message));
 await page.goto('http://127.0.0.1:'+server.address().port);
 const cdp=await page.context().newCDPSession(page);
 await cdp.send('Network.enable');
 await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:250,downloadThroughput:128000,uploadThroughput:32000,connectionType:'cellular3g'});
 const source=runtime.slice(runtime.indexOf('const WIDTH = 1080;'),runtime.indexOf('function sponsorLink('));
 await page.addScriptTag({content:'window.TaskFlowAdsV50={};'+source+';window.qa={prepareAdVideo,prepareAdImage,bufferedVideoSeconds,watchAdVideo,disposeMedia,canFinishOfflineMedia};'});
 const ready=await page.evaluate(async()=>{
  const node=await qa.prepareAdVideo({src:location.origin+'/video.webm',mediaWidth:1080,mediaHeight:1920,type:'video'}).promise;
  if(!node)return {ready:false};
  window.qaNode=node;
  if(!qa.canFinishOfflineMedia(node,0,false))throw Error('Prepared video cannot finish offline');
  const gifs=await Promise.all([1,2].map(()=>qa.prepareAdImage({src:location.origin+'/banner.gif',type:'gif',mediaWidth:1200,mediaHeight:180},{banner:true}).promise));
  const png=await qa.prepareAdImage({src:location.origin+'/vertical.png',type:'image',mediaWidth:1080,mediaHeight:1920}).promise;
  window.qaImages=[...gifs,png];
  return {ready:true,local:node.src.startsWith('blob:'),images:window.qaImages.every(x=>x?.complete&&x.naturalWidth>0)};
 });
 assert.equal(ready.ready,true,'Video fully prepared under throttling');
 assert.equal(ready.local,true,'Must use local complete video');
 assert.equal(ready.images,true,'Both GIF and image must be decoded');
 assert.equal(requests['/banner.gif'],1,'Two banners share one download');
 assert.equal(requests['/video.webm'],1,'One video download');
 await cdp.send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
 await page.evaluate(async()=>{
  const node=window.qaNode;window.qaStalls=0;window.qaFailed=0;
  document.body.append(node,...window.qaImages);
  window.qaStop=qa.watchAdVideo(node,{onRecovery:v=>{if(v)window.qaStalls++},onPlaying(){},onFailure:()=>window.qaFailed++});
  await node.play();
 });
 await page.waitForFunction(()=>window.qaNode.currentTime>=9||window.qaNode.ended,{},{timeout:22000});
 const result=await page.evaluate(()=>({played:window.qaNode.currentTime,stalls:window.qaStalls,failed:window.qaFailed,images:window.qaImages.every(x=>x.complete&&x.naturalWidth>0)}));
 assert.ok(result.played>=9);assert.equal(result.stalls,0);assert.equal(result.failed,0);assert.equal(result.images,true);
 console.log('Real video, GIF and PNG: complete downloads under 3G, one GIF download, playback '+result.played.toFixed(2)+'s offline without stalls.');
}finally{await browser?.close();await new Promise(r=>server.close(r))}
