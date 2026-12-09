import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const runtime=read('t57/runtime-19.txt');
const code=JSON.parse(runtime.split('\n').find(l=>l.startsWith('const TF_T52_PERMISSION_JS=')).slice('const TF_T52_PERMISSION_JS='.length,-1));
const css=read('taskflow-onboarding-v161.css');
assert.ok(read('index.html').includes('location214-monitor215')&&read('index.html').includes('taskflow-onboarding-v161.css?v=215'));
assert.ok(read('taskflow-offline-sw.js').includes('registro-v216'));
async function scenario({decision='granted',permissionState='granted',available=true,delay=false,errorCode=1,unsupported=false,noPermissions=false}={}){
 let permission=permissionState,enabled=available,listener,interval,intervalMs,lookups=0,late=null,html='',shows=0,callbacks=[];
 const handlers={},events={},winEvents={},status={hidden:true,textContent:''};
 const button={disabled:false,textContent:'',addEventListener:(k,f)=>handlers.primary=f};
 const secondary={disabled:false,addEventListener:(k,f)=>handlers.secondary=f};
 const gate={hidden:true,get innerHTML(){return html},set innerHTML(v){html=v;shows++;button.disabled=false;secondary.disabled=false;status.hidden=true},replaceChildren(){html=''},querySelector(s){return s==='h2'?{focus(){}}:s==='.tf161-primary'?button:s==='.tf161-secondary'?secondary:status}};
 const mem=new Map([['taskflow_permissions_intro_v53','done'],['taskflow_location_decision_v52',decision],['taskflow_location_v52',JSON.stringify({latitude:15,longitude:-91,timestamp:1})]]);
 const localStorage={getItem:k=>mem.get(k)||null,setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)};
 const document={hidden:false,getElementById:()=>gate,dispatchEvent(){},addEventListener:(name,fn)=>events[name]=fn};
 const window={isSecureContext:true,TaskFlowPoliciesV161:{isAccepted:()=>true},addEventListener:(name,fn)=>winEvents[name]=fn};
 const navigator={permissions:{query:async()=>({get state(){return permission},addEventListener:(k,fn)=>listener=fn})},geolocation:{getCurrentPosition(ok,fail,options){lookups++;assert.equal(options.maximumAge,0);assert.equal(options.enableHighAccuracy,false);const resolve=()=>enabled?ok({coords:{latitude:15,longitude:-91,accuracy:100},timestamp:Date.now()}):fail({code:errorCode});if(delay){late=resolve;callbacks.push(resolve)}else resolve()}}};
 if(unsupported)delete navigator.geolocation;
 if(noPermissions)delete navigator.permissions;
 vm.runInNewContext(code,{window,document,navigator,localStorage,CustomEvent:class{},setTimeout,clearTimeout,setInterval:(f,ms)=>{interval=f;intervalMs=ms},Date,Promise});
 const settle=()=>new Promise(resolve=>setImmediate(resolve));await settle();
 return {gate,window,document,events,winEvents,handlers,mem,status,settle,button,get lookups(){return lookups},get shows(){return shows},intervalMs,tick:()=>interval(),disable(code=1){enabled=false;errorCode=code},enable(){enabled=true},change(v){permission=v;listener?.()},complete(){late?.()},completeAt(i){callbacks[i]?.()}};
}
// True initial state, never a stale stored choice, decides visibility.
for(const decision of ['granted','denied','prompt',null]){
 const active=await scenario({decision});assert.equal(active.gate.hidden,true);assert.equal(active.shows,0,'No falso aviso inicial: '+decision);
 assert.equal(active.lookups,1);
}
const prior=await scenario({decision:'device-timezone'});assert.equal(prior.gate.hidden,true);assert.equal(prior.lookups,0,'Respetar elección local');
const first=await scenario({decision:null,permissionState:'prompt'});assert.equal(first.gate.hidden,true);assert.equal(first.shows,0,'Primer permiso no muestra alerta propia');
const live=await scenario();assert.equal(live.intervalMs,20000);assert.equal(live.gate.hidden,true);assert.equal(live.lookups,1);
live.disable();live.tick();await live.settle();assert.equal(live.gate.hidden,false);assert.equal(live.mem.has('taskflow_location_v52'),false);
const calls=live.lookups;live.tick();await live.settle();assert.equal(live.lookups,calls+1,'Continuar verificando con aviso abierto');assert.equal(live.shows,1,'No duplicar aviso');
live.handlers.primary();await live.settle();assert.equal(live.gate.hidden,false);assert.equal(live.status.hidden,false);assert.equal(live.button.disabled,false);
live.enable();live.tick();await live.settle();assert.equal(live.gate.hidden,true,'Cerrar automáticamente sin pulsar');
live.document.hidden=true;const count=live.lookups;live.tick();await live.settle();assert.equal(live.lookups,count,'No comprobar en segundo plano');
live.disable();live.document.hidden=false;live.events.visibilitychange();await live.settle();assert.equal(live.gate.hidden,false);
live.enable();live.winEvents.focus();await live.settle();assert.equal(live.gate.hidden,true,'Cerrar al regresar de Ajustes');
live.disable();live.tick();await live.settle();assert.equal(live.gate.hidden,false,'Reabrir ante nueva desactivación');
live.handlers.secondary();assert.equal(live.gate.hidden,true);const fallback=live.lookups;live.tick();await live.settle();assert.equal(live.lookups,fallback,'Respetar alternativa local');
const revoked=await scenario();revoked.change('denied');assert.equal(revoked.gate.hidden,false);assert.equal(revoked.mem.has('taskflow_location_v52'),false);revoked.change('granted');await revoked.settle();assert.equal(revoked.gate.hidden,true,'Cerrar por cambio real de permiso');
const denied=await scenario({permissionState:'denied'});assert.equal(denied.gate.hidden,false);assert.equal(denied.lookups,0);
for(const errorCode of [2,3]){
 const signal=await scenario({available:false,errorCode});assert.equal(signal.gate.hidden,true,'Sin señal o timeout no prueba GPS desactivado');assert.equal(signal.shows,0);
 signal.tick();await signal.settle();assert.equal(signal.gate.hidden,true);
 signal.enable();signal.tick();await signal.settle();assert.equal(signal.gate.hidden,true);assert.equal(signal.shows,0);
}
const webview=await scenario({noPermissions:true});assert.equal(webview.gate.hidden,true);webview.disable();webview.tick();await webview.settle();assert.equal(webview.gate.hidden,false);webview.enable();webview.tick();await webview.settle();assert.equal(webview.gate.hidden,true,'Recuperación en WebView sin Permissions API con autorización previa');
const unsupported=await scenario({unsupported:true});assert.equal(unsupported.gate.hidden,true);assert.equal(unsupported.shows,0);
const stale=await scenario({delay:true});assert.equal(stale.gate.hidden,true,'Comprobando no es motivo de aviso');stale.change('denied');stale.complete();await stale.settle();assert.equal(stale.gate.hidden,false);assert.equal(stale.mem.has('taskflow_location_v52'),false);
stale.change('granted');await stale.settle();stale.complete();await stale.settle();assert.equal(stale.gate.hidden,true);
const slow=await scenario({delay:true});const pendingCalls=slow.lookups;slow.tick();slow.tick();assert.equal(slow.lookups,pendingCalls,'Sin sondas simultáneas');slow.complete();await slow.settle();assert.equal(slow.shows,0);
const markup=denied.gate.innerHTML;assert.ok(markup.includes('tf215-location-card')&&markup.includes('Activar o verificar ubicación'));
const chrome=['google-chrome','chromium','chromium-browser'].find(b=>spawnSync(b,['--version'],{encoding:'utf8'}).status===0);
assert.ok(chrome,'Chrome requerido');
const dir=mkdtempSync(join(tmpdir(),'tf-location215-'));
try{
 const file=join(dir,'fixture.html');
 const check='<script>try{const $=s=>document.querySelector(s),r=s=>$(s).getBoundingClientRect(),assert=(x,m)=>{if(!x)throw Error(m)},c=x=>[x.left+x.width/2,x.top+x.height/2];const a=c(r(".tf215-location-mark")),b=c(r(".tf215-location-mark svg"));assert(Math.abs(a[0]-b[0])<=1&&Math.abs(a[1]-b[1])<=1,"Icono centrado");const card=r(".tf215-location-card");assert(card.left>=0&&card.right<=innerWidth&&card.bottom<=innerHeight,"Tarjeta dentro de pantalla");const primary=r(".tf161-primary"),secondary=r(".tf161-secondary");assert(primary.width>=44&&primary.height>=44&&secondary.top>=primary.bottom,"Botones accesibles");$("#result").textContent="TF_LOCATION215_PASS"}catch(e){document.querySelector("#result").textContent="FAIL: "+e.message}</script>';
 writeFileSync(file,'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+css+'</style><div id="tfPermissionGateT52">'+markup+'</div><output id="result">PENDING</output>'+check);
 for(const size of ['360,640','1280,900']){
  const r=spawnSync(chrome,['--headless','--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--force-prefers-reduced-motion','--window-size='+size,'--user-data-dir='+join(dir,'chrome'),'--dump-dom','file://'+file],{encoding:'utf8',timeout:30000,maxBuffer:4*1024*1024});
  assert.equal(r.status,0,r.error?.message||r.stderr);
  assert.equal(r.stdout.match(/<output id="result">([^<]*)<\/output>/)?.[1],'TF_LOCATION215_PASS',size);
 }
}finally{rmSync(dir,{recursive:true,force:true})}
console.log('OK: alerta solo con denegación, inicio silencioso, recuperación automática, revocaciones repetidas, errores ambiguos, concurrencia, alternativa local y diseño en Chrome.');
