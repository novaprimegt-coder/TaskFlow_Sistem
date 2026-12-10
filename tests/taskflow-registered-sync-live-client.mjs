import assert from "node:assert/strict";
import {randomBytes,randomUUID} from "node:crypto";
import {runInNewContext} from "node:vm";

const ORIGIN="https://novaprimegt-coder.github.io";
const TASKFLOW=ORIGIN+"/TaskFlow_Sistem/";
const BACKEND="https://vgjpzvkfzahziwzwwkbx.supabase.co/functions/v1/taskflow-admin-users";
let user=null,token="",uid="",key="",accountDeleted=false,registryDeleted=false;
const events=new Map(),requests=[],timers=new Set();
function verify(condition,message){assert.ok(condition,message);console.log("PASS "+message)}
async function request(url,{method="GET",body,token:bearer,origin}={}){
 const res=await fetch(url,{method,cache:"no-store",signal:AbortSignal.timeout(22000),
  headers:{...(origin?{Origin:origin}:{}),...(bearer?{Authorization:"Bearer "+bearer}:{}),
   ...(body!==undefined?{"Content-Type":"application/json"}:{})},
  ...(body!==undefined?{body:JSON.stringify(body)}:{})
 });
 const json=await res.json().catch(()=>({}));
 return {status:res.status,json};
}
async function firebase(action,body){
 const r=await request("https://identitytoolkit.googleapis.com/v1/"+action+"?key="+encodeURIComponent(key),{
  method:"POST",body
 });
 if(r.status!==200)throw Error("FIREBASE_"+action+"_"+r.status+" "+String(r.json.error?.message||""));
 return r.json;
}
async function cleanup(){
 if(!token)return;
 for(let attempt=0;attempt<3;attempt++){
  try{
   const r=await request(BACKEND+"/remove-me",{method:"POST",token,origin:ORIGIN});
   if(r.status!==200)throw Error("REMOVE_"+r.status);
   registryDeleted=true;break;
  }catch(e){
   if(attempt===2)console.error("REGISTRY_CLEAN_FAILED "+e.message);
   else await new Promise(resolve=>setTimeout(resolve,1200));
  }
 }
 for(let attempt=0;attempt<3;attempt++){
  try{await firebase("accounts:delete",{idToken:token});accountDeleted=true;break}
  catch(e){
   if(attempt===2)console.error("FIREBASE_CLEAN_FAILED "+e.message);
   else await new Promise(resolve=>setTimeout(resolve,1200));
  }
 }
}
try{
 const [firebaseScript,clientScript]=await Promise.all([
  fetch(TASKFLOW+"taskflow-firebase-v108.js",{signal:AbortSignal.timeout(20000)}).then(x=>x.text()),
  fetch(TASKFLOW+"taskflow-registered-sync-v1.js",{signal:AbortSignal.timeout(20000)}).then(x=>x.text())
 ]);
 key=firebaseScript.match(/\bapiKey:'([^']+)'/)?.[1]||"";
 assert.ok(key,"FIREBASE_PUBLIC_CONFIG_MISSING");
 assert.ok(clientScript.includes("taskflow-admin-users/sync"),"SYNC_CLIENT_NOT_PUBLISHED");

 const window={
  TaskFlowFirebase:{getUser:()=>user,getIdToken:async()=>token},
  addEventListener:(name,cb)=>events.set("window:"+name,cb)
 };
 const document={
  readyState:"loading",hidden:false,
  addEventListener:(name,cb)=>events.set("document:"+name,cb)
 };
 const navigator={onLine:true};
 const intercepted=async(url,opts)=>{
  const response=await fetch(url,opts);
  requests.push({path:new URL(url).pathname,status:response.status,method:opts?.method,
    body:opts?.body,hasAuth:Boolean(opts?.headers?.Authorization)});
  return response;
 };
 runInNewContext(clientScript,{window,document,navigator,AbortController,Date,Promise,JSON,Error,
  fetch:intercepted,setTimeout:(fn,ms)=>{
   const t=setTimeout(()=>{timers.delete(t);fn()},ms);timers.add(t);return t
  },clearTimeout:t=>{clearTimeout(t);timers.delete(t)},
  setInterval:()=>1,console:{warn(){}}
 });
 const start=events.get("document:DOMContentLoaded");
 verify(typeof start==="function","El archivo público registra el arranque automático");
 start();
 verify(typeof events.get("document:taskflow:firebase-auth-changed")==="function",
  "El cliente escucha cambios de identidad Firebase");
 verify(await window.TaskFlowRegisteredSyncV1.refresh()===false,
  "No crea registros ficticios sin sesión");

 const random=randomUUID().replace(/-/g,"");
 const account=await firebase("accounts:signUp",{
  email:"tf-registry-client-qa-"+random+"@example.invalid",
  password:"Qa-"+randomBytes(24).toString("base64url"),returnSecureToken:true
 });
 token=account.idToken;uid=account.localId;user={uid};
 verify(Boolean(token)&&/^[A-Za-z0-9_-]{3,128}$/.test(uid),"La cuenta temporal usa un token Firebase válido");
 console.log("TEMP_FIREBASE_UID="+uid);

 events.get("document:taskflow:firebase-auth-changed")();
 const limit=Date.now()+18000;
 while(!requests.some(r=>r.status===200&&r.path.endsWith("/taskflow-admin-users/sync"))&&Date.now()<limit){
  await new Promise(resolve=>setTimeout(resolve,350));
 }
 const record=requests.find(r=>r.status===200&&r.path.endsWith("/taskflow-admin-users/sync"));
 verify(Boolean(record),"El evento de inicio de sesión sincroniza automáticamente mediante el JS público");
 verify(record.hasAuth&&record.method==="POST"&&record.body==="{}",
  "El registro usa exclusivamente identidad firmada y no envía hábitos");

 let r=await request(BACKEND+"/admin/users?page=0",{token,origin:ORIGIN});
 verify(r.status===403,"Un usuario corriente no puede ver el panel administrativo");
 r=await request(BACKEND+"/remove-me",{method:"POST",token,origin:ORIGIN});
 assert.equal(r.status,200);
 registryDeleted=true;
 verify(r.json.ok===true,"La cuenta temporal puede eliminar su registro");
 console.log("TASKFLOW_CLIENT_TO_ADS_E2E_PASSED");
}catch(e){
 console.error("TASKFLOW_CLIENT_TO_ADS_E2E_FAILED "+String(e?.message||e).slice(0,700));
 process.exitCode=1;
}finally{
 await cleanup();
 for(const t of timers)clearTimeout(t);
 console.log("TEMP_USER_CLEAN="+(accountDeleted&&registryDeleted));
 if(token&&(!accountDeleted||!registryDeleted))process.exitCode=1;
}
