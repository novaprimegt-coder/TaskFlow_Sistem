/* TaskFlow ADS V178: actividad y región GENERAL voluntarias (sin GPS, IP ni rutinas). */
(function(){
'use strict';
if(window.TaskFlowAdsAudienceV178)return;
const BASE='https://vgjpzvkfzahziwzwwkbx.supabase.co/functions/v1/taskflow-ads-audience/';
const $=id=>document.getElementById(id),user=()=>window.TaskFlowFirebase?.getUser?.();
const ageAllowsAds=()=>window.TaskFlowAgeV172?.canUseAds?.()===true;
const REGION=/^[\p{L}\p{M} .'’()-]{2,80}$/u;
let uid='',eligible=false,enabled=false,loaded=false,pending=false,busy=false;
let lastInput=Date.now(),lastSent=0,session='',lastHiddenAt=0;
function secureSessionId(){
 const c=globalThis.crypto;
 if(typeof c?.randomUUID==='function')return c.randomUUID();
 if(typeof c?.getRandomValues!=='function')return '';
 const b=c.getRandomValues(new Uint8Array(16));
 b[6]=(b[6]&15)|64;b[8]=(b[8]&63)|128;
 const hex=Array.from(b,v=>v.toString(16).padStart(2,'0')).join('');
 return hex.slice(0,8)+'-'+hex.slice(8,12)+'-'+hex.slice(12,16)+'-'+hex.slice(16,20)+'-'+hex.slice(20);
}
function notice(s,warn=false){const x=$('tfAudMsg');if(x){x.textContent=s;x.classList.toggle('warn',warn)}}
async function request(path,payload){
 const u=user(),uidNow=u?.uid;
 if(!uidNow||!window.TaskFlowFirebase?.getIdToken)throw Error('AUTH_REQUIRED');
 if(path!=='forget'&&!ageAllowsAds())throw Error('AGE_PENDING');
 const token=await window.TaskFlowFirebase.getIdToken(false);
 if(!token||user()?.uid!==uidNow)throw Error('ACCOUNT_CHANGED');
 if(path!=='forget'&&!ageAllowsAds())throw Error('AGE_PENDING');
 const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),8500);
 try{
  const response=await fetch(BASE+path,{method:payload===undefined?'GET':'POST',
   mode:'cors',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',
   signal:ctl.signal,headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},
   ...(payload===undefined?{}:{body:JSON.stringify(payload)})});
  const data=await response.json().catch(()=>null);
  if(user()?.uid!==uidNow)throw Error('ACCOUNT_CHANGED');
  if(path!=='forget'&&!ageAllowsAds())throw Error('AGE_PENDING');
  if(!response.ok)throw Error(data?.error||'SERVICE_UNAVAILABLE');
  if(!data||typeof data!=='object'||Array.isArray(data))throw Error('INVALID_RESPONSE');
  return data;
 }finally{clearTimeout(t)}
}
// El botón de salida puede estar dentro de una fila de perfil.
function insertBeforeProfileAction(box,out,wrap){
 let anchor=out;
 while(anchor&&anchor.parentNode!==box)anchor=anchor.parentNode;
 if(!anchor)return false;
 box.insertBefore(wrap,anchor);return true;
}
function closePrivacy(){
 const dialog=$('tfPrivacyDialogV202');
 if(!dialog)return;
 if(dialog.open&&typeof dialog.close==='function')dialog.close();
 else dialog.removeAttribute('open');
}
function openPrivacy(){
 if(!user()?.uid)return;
 build();const dialog=$('tfPrivacyDialogV202');if(!dialog||dialog.open)return;
 if(typeof dialog.showModal==='function')dialog.showModal();
 else dialog.setAttribute('open','');
 void load();
}
function build(){
 const box=$('tfProfileUserBox'),out=$('tfProfileSignOut');
 if(!box||!out)return;
 if(!$('tfPrivacyOpenV202')){
  const trigger=document.createElement('button');trigger.id='tfPrivacyOpenV202';trigger.type='button';
  trigger.textContent='Privacidad publicitaria';trigger.setAttribute('aria-haspopup','dialog');
  if(!insertBeforeProfileAction(box,out,trigger))return;
  trigger.addEventListener('click',openPrivacy);
 }
 if($('tfAudienceV178'))return;
 const dialog=document.createElement('dialog');dialog.id='tfPrivacyDialogV202';
 dialog.setAttribute('aria-labelledby','tfPrivacyTitleV202');
 const wrap=document.createElement('section');wrap.id='tfAudienceV178';wrap.className='tf-aud-panel';
 wrap.innerHTML='<div class="tf-aud-heading"><h3 id="tfPrivacyTitleV202">Privacidad publicitaria</h3><button id="tfPrivacyCloseV202" type="button" aria-label="Cerrar privacidad">×</button></div>' +
 '<p>Disponible únicamente para adultos. Estos permisos son independientes de la personalización de anuncios.</p>'+
 '<label><input type="checkbox" id="tfAudActive"> Permito medir minutos activos y sesiones aproximadas mientras uso TaskFlow.</label>'+
 '<label><input type="checkbox" id="tfAudArea"> Permito guardar voluntariamente mi país y departamento o región general, sin GPS ni dirección. Puedo confirmar o corregir la zona del registro.</label>'+
 '<div id="tfAudFields" class="tf-aud-fields" hidden><label for="tfAudCountry">País (2 letras)</label>'+
 '<input id="tfAudCountry" maxlength="2" placeholder="GT" autocomplete="off">'+
 '<label for="tfAudRegion">Departamento o región general</label>'+
 '<input id="tfAudRegion" maxlength="80" placeholder="Huehuetenango" autocomplete="off"></div>'+
 '<p>Solo se mide actividad cuando la aplicación está visible y en uso. Los registros diarios se eliminan después de 90 días. Puedes retirar los permisos cuando quieras.</p>'+
 '<div class="tf-aud-actions"><button type="button" id="tfAudSave">Guardar autorizaciones</button>'+
 '<button type="button" id="tfAudForget">Eliminar actividad y región</button></div>'+
 '<small id="tfAudMsg" role="status" aria-live="polite">Sin autorización no se registran minutos de actividad.</small>';
 dialog.appendChild(wrap);document.body.appendChild(dialog);
 $('tfPrivacyCloseV202').addEventListener('click',closePrivacy);
 $('tfAudArea').addEventListener('change',async e=>{
  const checked=e.target.checked,actor=user()?.uid;
  $('tfAudFields').hidden=!checked;
  if(!checked||!actor||!eligible||!ageAllowsAds()||$('tfAudCountry').value||$('tfAudRegion').value)return;
  const area=await window.TaskFlowRegistrationV204?.getOwnRegion?.();
  if(!area||user()?.uid!==actor||!eligible||!ageAllowsAds()||!$('tfAudArea').checked||$('tfAudCountry').value||$('tfAudRegion').value)return;
  if(!/^[A-Z]{2}$/.test(area.country)||!REGION.test(area.region))return;
  $('tfAudCountry').value=area.country;$('tfAudRegion').value=area.region;
  notice('Zona aproximada del registro. Confírmala o corrígela y guarda tus autorizaciones.');
 });
 $('tfAudCountry').addEventListener('input',e=>{e.target.value=e.target.value.toUpperCase().replace(/[^A-Z]/g,'').slice(0,2)});
 $('tfAudSave').addEventListener('click',()=>void save());
 $('tfAudForget').addEventListener('click',()=>void forget());
 clearPrivacyFields();
}
function clearPrivacyFields(){
 for(const id of ['tfAudActive','tfAudArea']){const el=$(id);if(el){el.checked=false;el.disabled=true}}
 for(const id of ['tfAudCountry','tfAudRegion']){const el=$(id);if(el)el.value=''}
 if($('tfAudFields'))$('tfAudFields').hidden=true;
 if($('tfAudSave'))$('tfAudSave').disabled=true;
}
function paint(v){
 build();if(!$('tfAudActive'))return;
 const previousEnabled=enabled;
 eligible=v?.adultEligible===true;enabled=eligible&&v?.activityConsent===true;
 if(!enabled){session='';lastSent=0}
 else if(!previousEnabled){session='';lastSent=0;lastInput=Date.now()}
 $('tfAudActive').checked=enabled;$('tfAudArea').checked=eligible&&v?.areaConsent===true;
 $('tfAudActive').disabled=!eligible;$('tfAudArea').disabled=!eligible;
 $('tfAudCountry').value=v?.areaConsent?String(v.country||''):'';
 $('tfAudRegion').value=v?.areaConsent?String(v.region||''):'';
 $('tfAudFields').hidden=!$('tfAudArea').checked;
 $('tfAudSave').disabled=!eligible;
 notice(eligible?'Permisos actualizados. Puedes modificarlos o retirarlos.':
  'Los datos de actividad solo pueden registrarse con autorización de una persona adulta.');
}
async function load(){
 const nowUid=user()?.uid||'';
 if(!nowUid){uid='';enabled=false;eligible=false;loaded=false;session='';lastSent=0;return}
 if(pending)return;
 uid=nowUid;pending=true;
 try{const v=await request('profile');if(user()?.uid!==nowUid)return;paint(v);loaded=true}
 catch{enabled=false;eligible=false;loaded=false;clearPrivacyFields();notice('No se confirmaron los permisos. La medición permanece desactivada.',true)}
 finally{
  pending=false;
  // Si cambió la cuenta durante la petición, releer inmediatamente la nueva.
  if(user()?.uid&&user()?.uid!==nowUid){enabled=false;loaded=false;void load()}
 }
}
function buttons(disabled){
 if($('tfAudSave'))$('tfAudSave').disabled=disabled||!loaded||!eligible||user()?.uid!==uid||!ageAllowsAds();
 if($('tfAudForget'))$('tfAudForget').disabled=disabled||!user()?.uid;
}
async function save(){
 if(!loaded||!eligible||busy||user()?.uid!==uid||!ageAllowsAds())return notice('Es necesario confirmar una cuenta adulta.',true);
 const country=String($('tfAudCountry').value||'').trim().toUpperCase();
 const region=String($('tfAudRegion').value||'').normalize('NFC').trim().replace(/\s+/g,' ');
 const areaConsent=$('tfAudArea').checked,activityConsent=$('tfAudActive').checked;
 if(areaConsent&&(!/^[A-Z]{2}$/.test(country)||!REGION.test(region)))
  return notice('Escribe un país y una región general; no ingreses una dirección.',true);
 const actorUid=user()?.uid;
 busy=true;buttons(true);
 try{const v=await request('preferences',{activityConsent,areaConsent,country:areaConsent?country:'',region:areaConsent?region:''});
  if(user()?.uid===actorUid&&uid===actorUid){paint(v.profile);loaded=true;notice('Autorizaciones guardadas correctamente.')}
 }catch{enabled=false;notice('No se confirmaron los permisos. No se enviará actividad.',true)}
 finally{busy=false;buttons(false)}
}
async function forget(){
 if(!user()?.uid||busy)return;
 busy=true;buttons(true);enabled=false;
 const sessionUid=user().uid;
 try{const v=await request('forget',{});if(v?.ok&&sessionUid===user()?.uid){
  loaded=true;paint({adultEligible:eligible,activityConsent:false,areaConsent:false});
  notice('Se eliminó la actividad y la región guardada. Los intereses tienen otro control.');
 }}catch{notice('No se pudo confirmar la eliminación. Inténtalo nuevamente.',true)}
 finally{busy=false;buttons(false)}
}
async function beat(){
 if(!loaded||!enabled||!eligible||busy||pending||user()?.uid!==uid||!ageAllowsAds()||
  document.visibilityState!=='visible'||navigator.onLine===false||
  window.TaskFlowNoAds?.isActive?.()===true||Date.now()-lastInput>120000||
  Date.now()-lastSent<59000)return;
 if(!session)session=secureSessionId();
 if(!session)return;
 lastSent=Date.now();busy=true;
 const actorUid=user()?.uid;
 try{
  const result=await request('heartbeat',{sessionId:session});
  if(actorUid===user()?.uid&&result?.ok!==true){enabled=false;loaded=false}
  else if(actorUid===user()?.uid&&result?.recorded===false)void load();
 }
 catch{/* Nunca fabricar minutos de actividad cuando el servidor falla. */}
 finally{busy=false}
}
function start(){
 build();
 const touching=()=>{lastInput=Date.now()};
 for(const event of ['pointerdown','touchstart','keydown'])
  document.addEventListener(event,touching,{capture:true,passive:true});
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){lastHiddenAt=Date.now();return}
  // Una pausa larga inicia una nueva sesión, sin contar tiempo en segundo plano.
  if(lastHiddenAt&&Date.now()-lastHiddenAt>=15*60*1000)session='';
  lastHiddenAt=0;lastInput=Date.now()
 });
 document.addEventListener('taskflow:firebase-auth-changed',()=>{
  enabled=false;eligible=false;loaded=false;uid='';session='';lastSent=0;closePrivacy();clearPrivacyFields();void load()
 });
 document.addEventListener('taskflow:age-updated',()=>{if(!ageAllowsAds()){enabled=false;eligible=false;loaded=false;session='';lastSent=0;if($('tfAudActive'))paint({adultEligible:false,activityConsent:false,areaConsent:false});notice('Analítica en pausa hasta confirmar la edad de la cuenta.',true)}else if(user())void load()});
 document.addEventListener('taskflow:ads-profile-updated',()=>{if(user())void load()});
 document.addEventListener('click',e=>{
  if(e.target?.closest?.('#tfProfileButton'))setTimeout(()=>{build();void load()},70)
 },true);
 setInterval(()=>{if(user()&&!loaded&&!pending)void load();void beat()},60000);
 setTimeout(()=>{build();void load()},1200);
}
window.TaskFlowAdsAudienceV178=Object.freeze({refresh:load});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});
else start();
})();
