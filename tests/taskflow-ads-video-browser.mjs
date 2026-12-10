import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFileSync,statSync,createReadStream} from 'node:fs';
import {createServer} from 'node:http';
const runtime=readFileSync(new URL('../taskflow-ads-runtime-v157.js',import.meta.url),'utf8');
const fixture=process.argv[2];
const size=statSync(fixture).size;
const server=createServer((req,res)=>{
 if(req.url!=='/video.webm'){res.writeHead(200,{'Content-Type':'text/html'});res.end('<!doctype html><html><body></body></html>');return}
 const m=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');
 const start=m?Number(m[1]):0,end=m&&m[2]?Math.min(size-1,Number(m[2])):size-1;
 if(start>end){res.writeHead(416,{'Content-Range':'bytes */'+size});res.end();return}
 const headers={'Content-Type':'video/webm','Content-Length':end-start+1,'Accept-Ranges':'bytes','Cache-Control':'no-store'};
 if(m)headers['Content-Range']='bytes '+start+'-'+end+'/'+size;
 res.writeHead(m?206:200,headers);
 const stream=createReadStream(fixture,{start,end});stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());stream.pipe(res);
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 browser=await chromium.launch({headless:true,args:['--autoplay-policy=no-user-gesture-required']});
 const page=await browser.newPage({viewport:{width:360,height:740}});
 await page.goto('http://127.0.0.1:'+server.address().port);
 const cdp=await page.context().newCDPSession(page);
 await cdp.send('Network.enable');
 await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:250,downloadThroughput:128000,uploadThroughput:32000,connectionType:'cellular3g'});
 const source=runtime.slice(runtime.indexOf('const WIDTH = 1080;'),runtime.indexOf('function sponsorLink('));
 await page.addScriptTag({content:source+';window.qa={prepareAdVideo,bufferedVideoSeconds,videoStartBuffer,watchAdVideo};'});
 const ready=await page.evaluate(async()=>{
  const node=await qa.prepareAdVideo({src:location.origin+'/video.webm',mediaWidth:1080,mediaHeight:1920,type:'video'}).promise;
  if(!node)return {ready:false};
  window.qaNode=node;
  return {ready:true,buffer:qa.bufferedVideoSeconds(node),duration:node.duration,required:qa.videoStartBuffer(node,{effectiveType:'3g'})};
 });
 assert.equal(ready.ready,true,'A real video must preload under throttled networking');
 assert.ok(ready.buffer+.15>=ready.required,'Video must have contiguous buffered content');
 await cdp.send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
 await page.evaluate(async()=>{
  const node=window.qaNode;window.qaStalls=0;window.qaFailed=0;
  document.body.append(node);
  window.qaStop=qa.watchAdVideo(node,{onRecovery:v=>{if(v)window.qaStalls++},onPlaying(){},onFailure:()=>window.qaFailed++});
  await node.play();
 });
 await page.waitForFunction(()=>window.qaNode.currentTime>=9||window.qaNode.ended,{},{timeout:22000});
 const result=await page.evaluate(()=>({played:window.qaNode.currentTime,stalls:window.qaStalls,failed:window.qaFailed}));
 assert.ok(result.played>=9);
 assert.equal(result.stalls,0);
 assert.equal(result.failed,0);
 console.log('Real video: initial buffer '+ready.buffer.toFixed(2)+'s; playback '+result.played.toFixed(2)+'s after disconnection; no recovery or failure.');
}finally{await browser?.close();await new Promise(r=>server.close(r))}
