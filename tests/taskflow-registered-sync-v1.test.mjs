import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext,Script} from "node:vm";
const source=readFileSync(new URL("../taskflow-registered-sync-v1.js",import.meta.url),"utf8");
const runtime=readFileSync(new URL("../t57/runtime-19.txt",import.meta.url),"utf8");
const index=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const policy=readFileSync(new URL("../taskflow-policies-v161.js",import.meta.url),"utf8");
function setup(){
 let user={uid:"verified-firebase-user"},token="firebase_signed_token",network=true;
 let tokenLoader=()=>Promise.resolve(token);
 const writes=[],events=new Map(),timers=[];
 const window={TaskFlowFirebase:{getUser:()=>user,getIdToken:(force)=>tokenLoader(force)},addEventListener:(name,cb)=>events.set("window:"+name,cb)};
 const document={readyState:"loading",hidden:false,addEventListener:(name,cb)=>events.set("document:"+name,cb)};
 const navigator={get onLine(){return network}};
 const context={window,document,navigator,AbortController,Date,JSON,Promise,Error,
  setTimeout:(cb,ms)=>{timers.push({cb,ms});return timers.length},clearTimeout:()=>{},setInterval:()=>1,
  fetch:async(url,options)=>{
   writes.push({url,options});
   return {ok:true,json:async()=>({ok:true})}
  }
 };
 runInNewContext(source,context);
 return {window,writes,events,timers,setUser:v=>{user=v},setTokenLoader:fn=>{tokenLoader=fn},setNetwork:v=>{network=v}};
}
test("El módulo y las referencias de lanzamiento son válidas",()=>{
 new Script(source);
 assert.match(runtime,/taskflow-registered-sync-v1\.js/);
 assert.match(index,/registry-v1/);
});
test("La sincronización no contiene secretos, ubicación, hábitos ni intereses",()=>{
 assert.doesNotMatch(source,/SUPABASE_SERVICE_ROLE_KEY|SUPABASE_SECRET_KEYS|TF_ADS_ACTIVITY_HASH_KEY/);
 assert.doesNotMatch(source.replace(/^\/\*[\s\S]*?\*\//,""),/\b(GPS|latitude|longitude|routine|habits|interests|age|gender)\b/i);
 assert.match(policy,/Registro administrativo de cuentas/);
});
test("Una sesión firmada de Firebase sincroniza una sola cuenta",async()=>{
 const h=setup();
 assert.equal(await h.window.TaskFlowRegisteredSyncV1.refresh(),true);
 assert.equal(h.writes.length,1);
 const r=h.writes[0];
 assert.match(r.url,/taskflow-admin-users\/sync$/);
 assert.equal(r.options.method,"POST");
 assert.equal(r.options.headers.Authorization,"Bearer firebase_signed_token");
 assert.equal(r.options.body,"{}");
});
test("Sin cuenta no se sincroniza ni se guarda una identidad artificial",async()=>{
 const h=setup();h.setUser(null);
 assert.equal(await h.window.TaskFlowRegisteredSyncV1.refresh(),false);
 assert.equal(h.writes.length,0);
});
test("Una cuenta cambiada durante la solicitud cancela la sincronización",async()=>{
 const h=setup();
 h.setTokenLoader(async()=>{h.setUser({uid:"other-user"});return "old-user-token"});
 assert.equal(await h.window.TaskFlowRegisteredSyncV1.refresh(),false);
 assert.equal(h.writes.length,0);
});
test("Un cambio de usuario durante la petición sincroniza inmediatamente la cuenta nueva",async()=>{
 const h=setup();let changed=false;
 h.setTokenLoader(async()=>{
  if(!changed){changed=true;h.setUser({uid:"new-user"})}
  return "valid-token";
 });
 assert.equal(await h.window.TaskFlowRegisteredSyncV1.refresh(),false);
 const urgent=h.timers.find(t=>t.ms===0);
 assert.ok(urgent,"La actualización de cuenta requiere reintento inmediato");
 urgent.cb();
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(h.writes.length,1);
 assert.equal(h.writes[0].options.headers.Authorization,"Bearer valid-token");
});
test("En modo sin conexión no se intenta enviar ninguna cuenta",async()=>{
 const h=setup();h.setNetwork(false);
 assert.equal(await h.window.TaskFlowRegisteredSyncV1.refresh(),false);
 assert.equal(h.writes.length,0);
});
test("El cliente mantiene recuperación por cambio de cuenta y por conectividad",()=>{
 const h=setup();
 assert.ok(h.events.has("document:DOMContentLoaded"));
 h.events.get("document:DOMContentLoaded")();
 assert.ok(h.events.has("document:taskflow:firebase-auth-changed"));
 assert.ok(h.events.has("window:online"));
 assert.ok(h.events.has("document:visibilitychange"));
});
