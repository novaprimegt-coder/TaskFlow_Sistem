import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const source=read('taskflow-age-v172.js');
function harness(network){
 let uid='userA';const refresh=[],storage=new Map();
 const elements={};
 for(const id of ['tfAgeValue','tfAgeConfirm','tfAgeError','tfAgeMinus','tfAgePlus','tfAgeAlternate','tfAgeOverlay','tfAgeTitle','tfAgeDescription','tfAgePreview','tfProfileAgeValue'])elements[id]={value:'',textContent:'',disabled:false,hidden:true,focus(){}};
 const document={readyState:'loading',addEventListener(){},getElementById:id=>elements[id]||null,body:{style:{}},dispatchEvent(){}};
 const window={TaskFlowFirebase:{getUser:()=>uid?{uid}:null,getIdToken:async fresh=>{refresh.push(fresh);return 'token'}}};
 const replaced=source.replace('window.TaskFlowAgeV172={requireAge,','window.TaskFlowAgeV172={cloudRequest,saveRemote,failureMessage,show,confirm,checkAccount,updateValue,requireAge,');
 assert.notEqual(replaced,source);
 vm.runInNewContext(replaced,{window,document,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},navigator:{onLine:true},AbortController,console:{warn(){}},fetch:network,setTimeout:(fn,ms)=>setTimeout(fn,ms<=1000?0:ms),clearTimeout,CustomEvent:class{}});
 return {api:window.TaskFlowAgeV172,elements,refresh,storage,switchAccount(){uid='userB'}};
}
const response=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json'}});
test('Recupera 503 temporal y renueva el token',async()=>{
 let calls=0;const h=harness(async()=>++calls===1?response({},503):response({age:25}));
 assert.equal((await h.api.cloudRequest('userA','get')).age,25);
 assert.deepEqual(h.refresh,[false,true]);assert.equal(calls,2);
});
test('Renueva sesión después de 401',async()=>{
 let calls=0;const h=harness(async()=>++calls===1?response({},401):response({age:null}));
 assert.equal((await h.api.cloudRequest('userA','get')).age,null);
 assert.deepEqual(h.refresh,[false,true]);
});
test('No interpreta HTML o JSON inválido como edad ausente',async()=>{
 const h=harness(async()=>new Response('<html>proxy</html>'));
 await assert.rejects(h.api.cloudRequest('userA','get'),/INVALID_RESPONSE/);
 assert.equal(h.storage.size,0);
});
test('Rechaza respuesta de una cuenta anterior',async()=>{
 let deliver,started;const ready=new Promise(r=>started=r);
 const h=harness(()=>new Promise(r=>{deliver=r;started()}));
 const request=h.api.cloudRequest('userA','get');await ready;h.switchAccount();deliver(response({age:24}));
 await assert.rejects(request,/ACCOUNT_CHANGED/);assert.equal(h.storage.size,0);
});
test('No activa consentimiento y exige persistencia confirmada',async()=>{
 const requests=[];const h=harness(async(url,opt)=>{
  requests.push(JSON.parse(opt.body));
  return requests.length===1?response({age:null,consentSaved:false}):requests.length===2?response({ok:true,age:16}):response({age:16});
 });
 await h.api.saveRemote('userA',16);
 assert.equal(requests[1].personalizationConsent,false);
 assert.equal(h.api.getVerifiedAge(),16);
});
test('No almacena una edad cuya escritura no se confirmó',async()=>{
 let calls=0;const h=harness(async()=>++calls===1?response({age:null}):calls===2?response({ok:true,age:21}):response({age:null}));
 await assert.rejects(h.api.saveRemote('userA',21),/AGE_NOT_PERSISTED/);
 assert.equal(h.storage.size,0);
});
test('Conserva edad durante error de servidor y permite guardarla al recuperar servicio',async()=>{
 let unavailable=true;const h=harness(async(url,opt)=>{
  if(unavailable)return response({},503);
  if(url.endsWith('/set'))return response({ok:true,age:26});
  return response({age:saved?26:null,consentSaved:false});
 });
 let saved=false;
 // Primera verificación falla y abre recuperación; la edad no se descarta.
 await h.api.checkAccount('userA');h.api.updateValue(26);
 assert.equal(h.elements.tfAgeConfirm.textContent,'Guardar y continuar');
 assert.equal(h.elements.tfAgeConfirm.disabled,false);
 await h.api.checkAccount('userA',true);
 assert.equal(h.elements.tfAgeValue.value,'26');
 assert.match(h.elements.tfAgeError.textContent,/servicio de verificación/);
 unavailable=false;
 await h.api.checkAccount('userA',true);
 assert.equal(h.elements.tfAgeValue.value,'26');
 assert.equal(h.elements.tfAgeConfirm.textContent,'Guardar y continuar');
});
test('El mensaje no atribuye a Internet un error del servidor',()=>{
 const h=harness(async()=>response({},503));
 assert.match(h.api.failureMessage({status:503}),/servicio de verificación/);
 assert.doesNotMatch(h.api.failureMessage({status:503}),/Conéctate a Internet/);
});
test('Cargador y caché entregan el módulo actualizado',()=>{
 assert.ok(read('t57/runtime-24.txt').includes('199-age-edit-sync'));
 assert.ok(read('index.html').includes('192-rutinas-reloj-cierre-age199'));
 assert.ok(read('taskflow-offline-sw.js').includes('t162-privacidad-avatar-v202'));
});

test('La caída del servicio permite continuar con edad declarada pendiente y sin publicidad',async()=>{
 let down=true,serverAge=null,write=null;
 const h=harness(async(url,opt)=>{
  if(down)return response({},503);
  if(url.endsWith('/set')){write=JSON.parse(opt.body);serverAge=write.age;return response({ok:true,age:serverAge})}
  return response({age:serverAge,consentSaved:true});
 });
 await h.api.checkAccount('userA');h.api.updateValue(16);
 await h.api.confirm();
 assert.equal(h.elements.tfAgeOverlay.hidden,true);
 assert.equal(h.api.getDeclaredAge(),16);
 assert.equal(h.api.getVerifiedAge(),null);
 assert.equal(h.api.isAgePending(),true);
 assert.equal(h.api.canUseAds(),false);
 assert.ok(h.storage.has('taskflow_pending_age_v198_userA'));
 down=false;await h.api.checkAccount('userA',true);
 assert.equal(write.age,16);assert.equal(write.personalizationConsent,false);
 assert.equal(h.api.isAgePending(),false);assert.equal(h.api.getVerifiedAge(),16);
 assert.equal(h.api.canUseAds(),true);assert.equal(h.storage.has('taskflow_pending_age_v198_userA'),false);
});
test('La edad provisional nunca se transfiere a otra cuenta',async()=>{
 const h=harness(async()=>response({},503));
 await h.api.checkAccount('userA');h.api.updateValue(23);await h.api.confirm();
 h.switchAccount();
 assert.equal(h.api.getDeclaredAge(),null);assert.equal(h.api.getVerifiedAge(),null);
 assert.equal(h.api.isAgePending(),false);assert.equal(h.api.canUseAds(),false);
});
test('Una autorización rechazada no admite registro provisional',async()=>{
 const h=harness(async()=>response({},403));
 await h.api.checkAccount('userA');h.api.updateValue(21);await h.api.confirm();
 assert.equal(h.api.isAgePending(),false);assert.equal(h.api.getVerifiedAge(),null);
 assert.equal(h.elements.tfAgeOverlay.hidden,false);
});
test('Los módulos publicitarios respetan el estado de edad',()=>{
 for(const path of ['taskflow-ads-runtime-v157.js','taskflow-ads-bridge.js','taskflow-ads-audience-v178.js']){
  const js=read(path);new vm.Script(js);
  assert.ok(js.includes('TaskFlowAgeV172?.canUseAds?.()'),path);
  assert.ok(js.includes('taskflow:age-updated'),path);
 }
});

test('Editar abre inmediatamente aunque una comprobación de edad esté en curso',async()=>{
 let down=true,serverAge=null,deliver,started;
 const h=harness(async(url,opt)=>{
  if(down)return response({},503);
  if(url.endsWith('/set')){serverAge=JSON.parse(opt.body).age;return response({ok:true,age:serverAge})}
  if(started){const signal=started;started=null;return new Promise(resolve=>{deliver=resolve;signal()})}
  return response({age:serverAge,consentSaved:false});
 });
 await h.api.checkAccount('userA');h.api.updateValue(21);await h.api.confirm();
 down=false;const ready=new Promise(r=>started=r);const syncing=h.api.checkAccount('userA');
 await ready;assert.equal(h.api.editAge(),true);
 assert.equal(h.elements.tfAgeTitle.textContent,'Editar edad');
 assert.equal(h.elements.tfAgeValue.value,'21');
 h.api.updateValue(22);
 deliver(response({age:null,consentSaved:false}));await syncing;
 assert.equal(h.elements.tfAgeOverlay.hidden,false);
 assert.equal(h.elements.tfAgeValue.value,'22');
 await h.api.confirm();
 assert.equal(serverAge,22);assert.equal(h.api.getVerifiedAge(),22);
 assert.equal(h.api.isAgePending(),false);assert.equal(h.elements.tfAgeOverlay.hidden,true);
});
test('Editar edad pendiente durante caída conserva el nuevo valor sin darlo por sincronizado',async()=>{
 const h=harness(async()=>response({},503));
 await h.api.checkAccount('userA');h.api.updateValue(21);await h.api.confirm();
 assert.equal(h.api.editAge(),true);assert.equal(h.elements.tfAgeValue.value,'21');
 h.api.updateValue(23);await h.api.confirm();
 assert.equal(h.api.getDeclaredAge(),23);assert.equal(h.api.isAgePending(),true);
 assert.equal(h.api.getVerifiedAge(),null);assert.equal(h.api.canUseAds(),false);
});
test('Una escritura previa en vuelo no sustituye la edición posterior',async()=>{
 let down=true,serverAge=null,release,started;
 const h=harness(async(url,opt)=>{
  if(down)return response({},503);
  if(url.endsWith('/set')){
   const value=JSON.parse(opt.body).age;
   if(started){const signal=started;started=null;await new Promise(r=>{release=r;signal()})}
   serverAge=value;return response({ok:true,age:serverAge});
  }
  return response({age:serverAge,consentSaved:false});
 });
 await h.api.checkAccount('userA');h.api.updateValue(21);await h.api.confirm();
 down=false;const ready=new Promise(r=>started=r);const syncing=h.api.checkAccount('userA');await ready;
 assert.equal(h.api.editAge(),true);h.api.updateValue(24);
 const saving=h.api.confirm();release();await syncing;await saving;
 assert.equal(serverAge,24);assert.equal(h.api.getVerifiedAge(),24);assert.equal(h.api.isAgePending(),false);
});
test('El panel de analítica se inserta antes de la fila directa, no del botón anidado',()=>{
 const code=read('taskflow-ads-audience-v178.js').replace('Object.freeze({refresh:load})','Object.freeze({refresh:load,insertBeforeProfileAction})');
 const window={},document={readyState:'loading',addEventListener(){}};
 vm.runInNewContext(code,{window,document});
 const insert=window.TaskFlowAdsAudienceV178.insertBeforeProfileAction;
 const box={children:[],insertBefore(node,anchor){if(anchor.parentNode!==this)throw Error('NotFoundError');this.children.splice(this.children.indexOf(anchor),0,node);node.parentNode=this}};
 const action={parentNode:box},button={parentNode:action},panel={};box.children=[action];
 assert.throws(()=>box.insertBefore({},button),/NotFoundError/);
 assert.equal(insert(box,button,panel),true);assert.deepEqual(box.children,[panel,action]);
 assert.equal(insert(box,{parentNode:null},{}),false);
 assert.deepEqual(box.children,[panel,action]);
});
