import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const sw=read('taskflow-offline-sw.js');
const aud=read('taskflow-ads-audience-v178.js');
const base='https://example.test/TaskFlow_Sistem/';
function harness(network=async()=>{throw Error('offline')}){
 const events={},stored=new Map();
 const cache={match:async key=>stored.get(String(key))?.clone(),put:async(key,v)=>stored.set(String(key),v.clone())};
 const context={URL,Request,Response,Headers,AbortController,setTimeout,clearTimeout,console,fetch:network,caches:{open:async()=>cache,keys:async()=>[]},self:{registration:{scope:base},location:{origin:new URL(base).origin},addEventListener:(name,fn)=>events[name]=fn}};
 vm.runInNewContext(sw,context);
 return {stored,dispatch(path,mode='navigate',headers={}){
   let reply;
   events.fetch({request:{url:new URL(path,base).href,method:'GET',mode,headers:new Headers(headers)},respondWith(p){reply=p},waitUntil(){}});
   return reply;
 }};
}
test('Las páginas auxiliares no contaminan el arranque offline',async()=>{
 const h=harness(async()=>new Response('auxiliar'));
 assert.equal(h.dispatch('ads-diagnostico.html'),undefined);
 assert.equal(h.stored.size,0);
 const response=await h.dispatch('index.html');
 assert.equal(await response.text(),'auxiliar');
 assert.ok(h.stored.has(base+'index.html'));
});
test('Offline conserva el inicio y el cargador no reintenta indefinidamente',async()=>{
 let requests=0;const h=harness(async()=>{requests++;throw Error('offline')});
 h.stored.set(base+'index.html',new Response('TaskFlow'));
 assert.equal(await (await h.dispatch('')).text(),'TaskFlow');
 const result=await h.dispatch('taskflow-loader-v102.html','cors');
 assert.equal(result.type,'error');assert.equal(requests,2);
});
test('Se incluyen los recursos de consentimiento y no se interceptan servicios remotos',()=>{
 for(const p of ['taskflow-ads-audience-v178.js','taskflow-ads-audience-v178.css'])assert.ok(sw.includes('"'+p+'"'));
 const h=harness();
 assert.equal(h.dispatch('https://api.example.test/private','cors'),undefined);
});
test('La caché de medios rechaza rangos vacíos y no guarda una respuesta parcial',async()=>{
 const path='audio/notificaciones/SONIDO DE NOTIFICACIONES.mp3',key=new URL(path,base).href;
 const h=harness(async()=>new Response('12',{status:206}));
 const partial=await h.dispatch(path,'cors',{'Range':'bytes=0-1'});
 assert.equal(partial.status,206);assert.equal(h.stored.size,0);
 h.stored.set(key,new Response('12345'));
 assert.equal((await h.dispatch(path,'cors',{'Range':'bytes=-0'})).status,416);
 assert.equal((await h.dispatch(path,'cors',{'Range':'bytes=-'})).status,416);
 const ok=await h.dispatch(path,'cors',{'Range':'bytes=1-3'});
 assert.equal(ok.status,206);assert.equal(await ok.text(),'234');
});
function audienceHarness(network){
 let uid='a';
 const window={TaskFlowFirebase:{getUser:()=>({uid}),getIdToken:async()=>'token'}};
 const document={readyState:'loading',addEventListener(){}};
 const changed=aud.replace('Object.freeze({refresh:load})','Object.freeze({refresh:load,request})');
 assert.notEqual(changed,aud);
 vm.runInNewContext(changed,{window,document,AbortController,setTimeout,clearTimeout,fetch:network});
 return {request:window.TaskFlowAdsAudienceV178.request,switchAccount(){uid='b'}};
}
test('Una respuesta de consentimiento de otra cuenta se rechaza',async()=>{
 let resolve,started;const ready=new Promise(r=>started=r);
 const h=audienceHarness(()=>new Promise(r=>{resolve=r;started()}));
 const request=h.request('profile');await ready;
 h.switchAccount();resolve(new Response(JSON.stringify({adultEligible:true,activityConsent:true})));
 await assert.rejects(request,/ACCOUNT_CHANGED/);
});
test('Respuesta HTTP exitosa pero inválida no se acepta como autorización',async()=>{
 const h=audienceHarness(async()=>new Response('HTML de proxy'));
 await assert.rejects(h.request('profile'),/INVALID_RESPONSE/);
});
