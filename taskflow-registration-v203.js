/* V203: registro privado y protección de rutinas físicas; no se usan estos datos para anuncios. */
(function(){
'use strict';
if(window.TaskFlowRegistrationV203)return;
const $=id=>document.getElementById(id);
const user=()=>window.TaskFlowFirebase?.getUser?.();
const BASE='https://vgjpzvkfzahziwzwwkbx.supabase.co/functions/v1/taskflow-account-profile/';
const PREFIX='taskflow_registration_pending_v203_';
const genders=['female','male','other','undisclosed'];
let snapshot=null,inflight=null,geoEpoch=0,lastUid='',lastLoad=0;
const ageValid=v=>Number.isInteger(v)&&v>=13&&v<=120;
function readForm(){
 const age=Number($('tf203Age')?.value),gender=$('tf203Gender')?.value;
 if(!ageValid(age))return {ok:false,message:'Indica una edad entre 13 y 120 años.'};
 if(!genders.includes(gender))return {ok:false,message:'Selecciona tu género o Prefiero no indicarlo.'};
 return {ok:true,age,gender,locationConsent:age>=18&&$('tf203Locate')?.checked===true};
}
async function request(path,body,uid){
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),10000);
 try{
  const headers={'Content-Type':'application/json'};
  if(uid){
   const token=await window.TaskFlowFirebase.getIdToken(false);
   if(!token||user()?.uid!==uid)throw Error('ACCOUNT_CHANGED');
   headers.Authorization='Bearer '+token;
  }
  const r=await fetch(BASE+path,{method:'POST',headers,body:JSON.stringify(body),cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal});
  const data=await r.json().catch(()=>null);
  if(uid&&user()?.uid!==uid)throw Error('ACCOUNT_CHANGED');
  if(!r.ok||!data||typeof data!=='object')throw Error('SERVICE_UNAVAILABLE');
  return data;
 }finally{clearTimeout(timeout)}
}
function displayCountry(code){
 if(!/^[A-Z]{2}$/.test(code||''))return 'No disponible';
 try{return new Intl.DisplayNames(['es'],{type:'region'}).of(code)||code}catch(_){return code}
}
function clearGeo(){
 geoEpoch++;
 if($('tf203Country'))$('tf203Country').value='No disponible';
 if($('tf203Region'))$('tf203Region').value='No disponible';
}
function updateAge(){
 const age=Number($('tf203Age')?.value);
 if(!$('tf203Locate'))return;
 const allowed=ageValid(age)&&age>=18;
 $('tf203Locate').disabled=!allowed;
 if(!allowed){$('tf203Locate').checked=false;clearGeo()}
 $('tf203GeoNote').textContent=allowed?'Se detectan únicamente país y departamento aproximados de tu conexión, si lo autorizas. No se utilizan para publicidad.':'Para menores no se registra ubicación sin autorización de tutor.';
}
async function detect(){
 clearGeo();if(!$('tf203Locate')?.checked||Number($('tf203Age')?.value)<18)return;
 const epoch=geoEpoch;
 try{
  const v=await request('location',{consent:true},null);
  if(epoch!==geoEpoch||!$('tf203Locate')?.checked)return;
  $('tf203Country').value=displayCountry(v.country);
  $('tf203Region').value=typeof v.region==='string'&&v.region?v.region:'No disponible';
 }catch(_){if(epoch===geoEpoch)$('tf203GeoNote').textContent='No se pudo detectar la zona. Puedes crear la cuenta sin ubicación.'}
}
function mount(pane,actions){
 if(!pane?.isConnected||!actions||actions.parentNode!==pane||$('tf203Fields'))return;
 const label=document.querySelector('label[for="tfProfileName"]');if(label)label.textContent='Nombres';
 const wrap=document.createElement('div');wrap.id='tf203Fields';
 wrap.innerHTML='<div class="tf-profile-field"><label for="tf203Age">Edad</label><input id="tf203Age" type="number" min="13" max="120" step="1" required inputmode="numeric" placeholder="Tu edad"></div>'+
 '<div class="tf-profile-field"><label for="tf203Gender">Género</label><select id="tf203Gender" required><option value="">Seleccionar</option><option value="female">Femenino</option><option value="male">Masculino</option><option value="other">Otro</option><option value="undisclosed">Prefiero no indicarlo</option></select></div>'+
 '<div class="tf-profile-field"><label for="tf203Country">País (automático)</label><input id="tf203Country" readonly value="No disponible"></div>'+
 '<div class="tf-profile-field"><label for="tf203Region">Departamento o región (automático)</label><input id="tf203Region" readonly value="No disponible"></div>'+
 '<label class="tf203-consent"><input id="tf203Locate" type="checkbox" disabled> Autorizar detección aproximada de país y departamento para mi cuenta.</label><small id="tf203GeoNote" role="status"></small>';
 pane.insertBefore(wrap,actions);
 $('tf203Age').addEventListener('input',updateAge);
 $('tf203Locate').addEventListener('change',()=>void detect());
 updateAge();
}
function pending(uid){try{return JSON.parse(localStorage.getItem(PREFIX+uid)||'null')}catch(_){return null}}
function accept(uid,data){
 if(user()?.uid!==uid||data?.uid!==uid||typeof data?.sungAllowed!=='boolean')throw Error('INVALID_RESPONSE');
 snapshot={...data,expires:Date.now()+120000};lastLoad=Date.now();
 document.dispatchEvent(new Event('taskflow:safety-updated'));
}
async function saveNew(form){
 const uid=user()?.uid;if(!uid||!ageValid(form.age)||!genders.includes(form.gender))return false;
 const payload={age:form.age,gender:form.gender,locationConsent:form.age>=18&&form.locationConsent===true};
 try{localStorage.setItem(PREFIX+uid,JSON.stringify(payload))}catch(_){}
 snapshot=null;
 try{const data=await request('register',payload,uid);accept(uid,data);try{localStorage.removeItem(PREFIX+uid)}catch(_){}return true}
 catch(_){document.dispatchEvent(new Event('taskflow:safety-updated'));return false}
}
async function refresh(){
 const uid=user()?.uid;
 if(!uid){snapshot=null;return}
 if(inflight?.uid===uid)return inflight.promise;
 const job={uid,promise:null};
 job.promise=(async()=>{try{
  const saved=pending(uid);
  if(saved){const v=await request('register',saved,uid);accept(uid,v);try{localStorage.removeItem(PREFIX+uid)}catch(_){}}
  else accept(uid,await request('status',{},uid));
 }catch(_){if(user()?.uid===uid){snapshot=null;document.dispatchEvent(new Event('taskflow:safety-updated'))}}
 finally{if(inflight===job)inflight=null}})();
 inflight=job;return job.promise;
}
function allowsRoutine(key){
 if(key!=='sung')return true;
 const uid=user()?.uid;
 if(!uid||!snapshot||snapshot.uid!==uid||snapshot.expires<=Date.now())return false;
 const age=window.TaskFlowAgeV172?.getDeclaredAge?.();
 if(!ageValid(age)||window.TaskFlowAgeV172?.isAgePending?.()===true)return false;
 if(age<18&&snapshot.guardianApproved!==true)return false;
 return snapshot.sungAllowed===true;
}
function explainLock(){
 if($('tf203SafetyDialog'))return;
 const d=document.createElement('dialog');d.id='tf203SafetyDialog';
 d.innerHTML='<h3>Protección de rutinas físicas</h3><p>Esta rutina exige una edad adulta confirmada por la cuenta o una autorización de tutor comprobada. Si no se confirma, permanece bloqueada. No sustituye una valoración de salud.</p><p id="tf203GuardianStatus" role="status"></p><button type="button" id="tf203GuardianRequest">Solicitar autorización</button> <button type="button" id="tf203SafetyClose">Cerrar</button>';
 document.body.append(d);
 const close=()=>{if(d.open&&d.close)d.close();d.remove()};
 d.addEventListener('close',()=>d.remove(),{once:true});
 $('tf203SafetyClose').addEventListener('click',close);
 const minor=ageValid(window.TaskFlowAgeV172?.getDeclaredAge?.())&&window.TaskFlowAgeV172.getDeclaredAge()<18||snapshot?.minor===true;
 $('tf203GuardianRequest').hidden=!minor||!user()?.uid;
 $('tf203GuardianRequest').addEventListener('click',async()=>{
  const uid=user()?.uid,b=$('tf203GuardianRequest');if(!uid||!b)return;b.disabled=true;
  try{await request('guardian/request',{},uid);if($('tf203GuardianStatus'))$('tf203GuardianStatus').textContent='Solicitud registrada. La rutina seguirá bloqueada hasta comprobar la autorización del tutor.'}
  catch(_){if($('tf203GuardianStatus'))$('tf203GuardianStatus').textContent='No se pudo registrar la solicitud. Reintenta más tarde.'}
  finally{if(b.isConnected)b.disabled=false}
 });
 if(d.showModal)d.showModal();else d.setAttribute('open','');
}
function accountChanged(){
 const uid=user()?.uid||'';
 if(uid!==lastUid){snapshot=null;lastUid=uid;lastLoad=0;document.getElementById('tf203SafetyDialog')?.remove();document.dispatchEvent(new Event('taskflow:safety-updated'))}
 if(uid)void refresh();
}
function guard(event){
 if(allowsRoutine('sung'))return;
 const t=event.target,p=$('windowContent');
 if(!t?.closest)return;
 const launch=t.closest('.v83-core-card.sung');
 const inRoutine=p?.contains(t)&&(p.dataset.tfRoutine==='sung'||p.querySelector('.v85-sung-list'));
 const control=inRoutine&&t.closest('button,[role="button"],input[type="checkbox"]')&&!t.closest('.window-close,[data-close],[aria-label*="Cerrar"],[aria-label*="cerrar"]');
 if(launch||control){event.preventDefault();event.stopImmediatePropagation();explainLock()}
}
function mountRegistration(){
 const pane=$('tf130119CreatePanel');
 if(pane)mount(pane,pane.querySelector('.tf-profile-actions'));
}
function start(){
 mountRegistration();
 const observer=new MutationObserver(records=>{
  if($('tf203Fields'))return;
  for(const record of records){
   for(const node of record.addedNodes){
    if(node.nodeType!==1)continue;
    if(node.id==='tf130119CreatePanel'||node.querySelector?.('#tf130119CreatePanel')||node.closest?.('#tf130119CreatePanel')){mountRegistration();return}
   }
  }
 });
 observer.observe(document.body,{childList:true,subtree:true});
 document.addEventListener('taskflow:firebase-auth-changed',accountChanged);
 document.addEventListener('taskflow:age-updated',()=>{snapshot=null;document.dispatchEvent(new Event('taskflow:safety-updated'));void refresh()});
 window.addEventListener('click',guard,true);
 window.addEventListener('online',()=>void refresh());
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-lastLoad>60000)void refresh()});
 setInterval(()=>{if(user()?.uid&&!document.hidden&&Date.now()-lastLoad>60000)void refresh()},90000);
 accountChanged();
}
window.TaskFlowRegistrationV203=Object.freeze({mount,readForm,saveNew,refresh,allowsRoutine,explainLock});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();