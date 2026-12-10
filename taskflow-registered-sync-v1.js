/* TaskFlow · Sincronización mínima de cuentas Firebase para el panel administrativo.
 * No recopila hábitos, edad, GPS, publicidad, tareas ni intereses.
 * Únicamente se ejecuta con la sesión Firebase del propietario.
 */
(function(){
"use strict";
if(window.TaskFlowRegisteredSyncV1)return;
const URL="https://vgjpzvkfzahziwzwwkbx.supabase.co/functions/v1/taskflow-admin-users/sync";
let pending=false,lastUid="",lastSuccess=0,retries=0,retryTimer=null;
const current=()=>window.TaskFlowFirebase?.getUser?.()?.uid||"";
function cancelRetry(){if(retryTimer!==null)clearTimeout(retryTimer);retryTimer=null}
async function sync(force=false){
 const uid=current();
 if(!uid){lastUid="";lastSuccess=0;retries=0;cancelRetry();return false}
 if(uid!==lastUid){lastUid=uid;lastSuccess=0;retries=0;cancelRetry()}
 if(pending||navigator.onLine===false||!force&&Date.now()-lastSuccess<6*3600000)return false;
 if(typeof window.TaskFlowFirebase?.getIdToken!=="function"){schedule();return false}
 pending=true;
 try{
  const token=await window.TaskFlowFirebase.getIdToken(false);
  if(!token||current()!==uid)throw Error("SESSION_UNAVAILABLE");
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),11000);
  let response;
  try{response=await fetch(URL,{
   method:"POST",mode:"cors",credentials:"omit",cache:"no-store",referrerPolicy:"no-referrer",
   signal:controller.signal,headers:{"Authorization":"Bearer "+token,"Content-Type":"application/json"},
   body:"{}"
  })}finally{clearTimeout(timer)}
  if(!response.ok)throw Error("ACCOUNT_SYNC_FAILED");
  const result=await response.json();
  if(result?.ok!==true||current()!==uid)throw Error("ACCOUNT_SYNC_UNCONFIRMED");
  lastSuccess=Date.now();retries=0;cancelRetry();return true;
 }catch(_){
  if(current()===uid)schedule();
  return false;
 }finally{
  pending=false;
  // Si alguien cambia de cuenta durante una petición, sincronizar la nueva
  // sesión inmediatamente; no esperar hasta el siguiente ciclo periódico.
  if(current()&&current()!==uid){lastSuccess=0;setTimeout(()=>void sync(true),0)}
 }
}
function schedule(){
 if(retryTimer!==null||!current())return;
 const delay=Math.min(120000,Math.pow(2,Math.min(retries++,5))*3000);
 retryTimer=setTimeout(()=>{retryTimer=null;void sync(true)},delay)
}
function start(){
 document.addEventListener("taskflow:firebase-auth-changed",()=>{
  lastUid="";lastSuccess=0;retries=0;cancelRetry();void sync(true);
 });
 window.addEventListener("online",()=>void sync(true));
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)void sync()});
 setInterval(()=>void sync(),120000);
 setTimeout(()=>void sync(true),900);
}
window.TaskFlowRegisteredSyncV1=Object.freeze({refresh:()=>sync(true)});
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});
else start();
})();
