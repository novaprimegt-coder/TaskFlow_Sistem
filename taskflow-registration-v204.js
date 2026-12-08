/* V204: exclusivamente registro de cuenta. La edad continúa usando el módulo existente. */
(function(){
'use strict';
if(window.TaskFlowRegistrationV204)return;
const $=id=>document.getElementById(id),user=()=>window.TaskFlowFirebase?.getUser?.();
const PREFIX='taskflow_registration_pending_v204_';
const genders=['female','male','other','undisclosed'];
const ageValid=n=>Number.isInteger(n)&&n>=13&&n<=120;
let geoEpoch=0,detected=null,inflight=null;
function readForm(){
 const age=Number($('tf203Age')?.value),gender=$('tf203Gender')?.value;
 if(!ageValid(age))return {ok:false,message:'Indica una edad entre 13 y 120 años.'};
 if(!genders.includes(gender))return {ok:false,message:'Selecciona tu género o Prefiero no indicarlo.'};
 const locationConsent=age>=18&&$('tf203Locate')?.checked===true;
 return {ok:true,age,gender,locationConsent,country:locationConsent?detected?.country||'':'',region:locationConsent?detected?.region||'':''};
}
async function detectRegion(){
 const response=await fetch('https://vgjpzvkfzahziwzwwkbx.supabase.co/functions/v1/taskflow-registration-region',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({consent:true}),cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(8000)});
 if(!response.ok)throw Error('REGION_UNAVAILABLE');
 const v=await response.json();if(!v||typeof v!=='object')throw Error('REGION_UNAVAILABLE');return v;
}
function displayCountry(code){
 if(!/^[A-Z]{2}$/.test(code||''))return 'No disponible';
 try{return new Intl.DisplayNames(['es'],{type:'region'}).of(code)||code}catch(_){return code}
}
function clearGeo(){
 geoEpoch++;detected=null;
 if($('tf203Country'))$('tf203Country').value='No disponible';
 if($('tf203Region'))$('tf203Region').value='No disponible';
}
function updateAge(){
 const age=Number($('tf203Age')?.value);
 if(!$('tf203Locate'))return;
 const allowed=ageValid(age)&&age>=18;
 $('tf203Locate').disabled=!allowed;
 if(!allowed){$('tf203Locate').checked=false;clearGeo()}
 $('tf203GeoNote').textContent=allowed?'Se detectan únicamente país y departamento aproximados de tu conexión, si lo autorizas. No se utilizan para publicidad.':'Para menores no se registra la ubicación.';
}
async function detect(){
 clearGeo();if(!$('tf203Locate')?.checked||Number($('tf203Age')?.value)<18)return;
 const epoch=geoEpoch;
 try{
  const v=await detectRegion();
  if(epoch!==geoEpoch||!$('tf203Locate')?.checked)return;
  detected={country:typeof v.country==='string'&&/^[A-Z]{2}$/.test(v.country)?v.country:'',region:typeof v.region==='string'&&v.region.length<=100?v.region:''};
  $('tf203Country').value=displayCountry(detected.country);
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

function fields(data){
 return {gender:{stringValue:data.gender},locationConsent:{booleanValue:data.locationConsent===true},country:{stringValue:data.country||''},region:{stringValue:data.region||''}};
}
async function save(uid,data){
 if(user()?.uid!==uid||!genders.includes(data.gender))return false;
 const token=await window.TaskFlowFirebase.getIdToken(false);
 if(!token||user()?.uid!==uid)throw Error('ACCOUNT_CHANGED');
 const name='projects/taskflow-b0ece/databases/(default)/documents/users/'+encodeURIComponent(uid)+'/profile/registrationV204';
 const res=await fetch('https://firestore.googleapis.com/v1/'+name,{method:'PATCH',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({fields:fields(data)}),cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(12000)});
 if(!res.ok||user()?.uid!==uid)throw Error('REGISTRATION_UNCONFIRMED');
 const doc=await res.json();
 if(doc?.name!==name.replace(encodeURIComponent(uid),uid)||doc.fields?.gender?.stringValue!==data.gender||doc.fields?.country?.stringValue!==(data.country||'')||doc.fields?.region?.stringValue!==(data.region||'')||doc.fields?.locationConsent?.booleanValue!==(data.locationConsent===true))throw Error('REGISTRATION_UNCONFIRMED');
 return true;
}
async function flush(){
 const uid=user()?.uid;if(!uid)return false;
 if(inflight?.uid===uid)return inflight.promise;
 let data;try{data=JSON.parse(localStorage.getItem(PREFIX+uid)||'null')}catch(_){return false}
 if(!data)return true;
 const job={uid,promise:null};job.promise=(async()=>{try{if(await save(uid,data)){if(user()?.uid===uid&&localStorage.getItem(PREFIX+uid)===JSON.stringify(data))localStorage.removeItem(PREFIX+uid);return true}return false}catch(_){return false}finally{if(inflight===job)inflight=null}})();inflight=job;return job.promise;
}
async function saveNew(form){
 const uid=user()?.uid;if(!uid||!ageValid(form.age)||!genders.includes(form.gender))return false;
 const allow=form.age>=18&&form.locationConsent===true;
 const data={gender:form.gender,locationConsent:allow,country:allow&&/^[A-Z]{2}$/.test(form.country)?form.country:'',region:allow&&typeof form.region==='string'&&form.region.length<=100?form.region:''};
 try{localStorage.setItem(PREFIX+uid,JSON.stringify(data));return await flush()}catch(_){try{return await save(uid,data)}catch(_){return false}}
}
function mountRegistration(){
 const pane=$('tf130119CreatePanel');
 if(pane)mount(pane,pane.querySelector('.tf-profile-actions'));
}
function start(){
 mountRegistration();
 const observer=new MutationObserver(records=>{if($('tf203Fields'))return;for(const record of records){for(const node of record.addedNodes){if(node.nodeType!==1)continue;if(node.id==='tf130119CreatePanel'||node.querySelector?.('#tf130119CreatePanel')||node.closest?.('#tf130119CreatePanel')){mountRegistration();return}}}});
 observer.observe(document.body,{childList:true,subtree:true});
 document.addEventListener('taskflow:firebase-auth-changed',()=>void flush());
 window.addEventListener('online',()=>void flush());
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)void flush()});
 void flush();
}
window.TaskFlowRegistrationV204=Object.freeze({mount,readForm,saveNew,flush});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();