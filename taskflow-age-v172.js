/* TaskFlow V172 — Edad obligatoria por cuenta (sin fecha de nacimiento).
 * El alta exige edad antes de Firebase Auth; las cuentas existentes deben completarla.
 * Persistencia privada en el servicio de perfil ya existente, sin tocar publicidad.
 */
(function(){
'use strict';
if(window.__tfAgeV172)return;
window.__tfAgeV172=true;
const API='https://vgjpzvkfzahziwzwwkbx.supabase.co/functions/v1/taskflow-ads-delivery/profile/';
const PREFIX='taskflow_verified_age_v172_';
const PENDING_PREFIX='taskflow_pending_age_v198_';
const pendingMemory=new Map();
let remoteConfirmedUid='',fallbackUid='';
function readPending(uid){
 if(!uid)return null;
 if(pendingMemory.has(uid))return pendingMemory.get(uid);
 try{const x=JSON.parse(localStorage.getItem(PENDING_PREFIX+uid)||'null');return x&&validAge(x.age)!==null?x:null}catch(_){return null}
}
function ageState(uid,age,pending){
 try{document.dispatchEvent(new CustomEvent('taskflow:age-updated',{detail:{uid,age,pending}}))}catch(_){}
}
function canUseAds(){
 const uid=getUser()?.uid;
 return !uid||(remoteConfirmedUid===uid&&!readPending(uid));
}
function pendingEligible(error){
 return error?.name==='AbortError'||error?.name==='TypeError'||error?.message==='INVALID_RESPONSE'||[408,425,429,500,502,503,504].includes(error?.status);
}
async function saveProvisional(uid,age){
 currentAccount(uid);
 if(validAge(age)===null)throw accountError('INVALID_AGE');
 const api=window.TaskFlowFirebase;
 if(!api?.getIdToken||!await boundedToken(api,false))throw accountError('AUTH_REQUIRED');
 currentAccount(uid);
 const item={age,createdAt:Date.now()};
 // No marcar la edad como confirmada si solo existe en el dispositivo.
 localStorage.setItem(PENDING_PREFIX+uid,JSON.stringify(item));
 if(validAge(JSON.parse(localStorage.getItem(PENDING_PREFIX+uid)||'null')?.age)!==age)throw accountError('LOCAL_STORAGE_UNAVAILABLE');
 pendingMemory.set(uid,item);remoteConfirmedUid='';fallbackUid=uid;
 ageState(uid,age,true);setProfileAge(age,true);hide();
 return true;
}
const $=id=>document.getElementById(id);
const SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4M17 3v4M3 10h18M8 15h2m4 0h2"/></svg>';
let mode='',resolvePicker=null,selectedAge=null,activeUid='',checkingUid='',checkSeq=0,working=false,previousFocus=null,overflowBefore='';
let lastCheck=0,checkWork=null;
function validAge(value){
 const n=typeof value==='number'?value:Number(String(value||'').trim());
 return Number.isInteger(n)&&n>=13&&n<=120?n:null;
}
function getUser(){try{return window.TaskFlowFirebase?.getUser?.()||null}catch(_){return null}}
function readLocal(uid){try{const x=JSON.parse(localStorage.getItem(PREFIX+uid)||'null');return x&&validAge(x.age)?x:null}catch(_){return null}}
function cacheAge(uid,age){
 currentAccount(uid);
 const changed=remoteConfirmedUid!==uid||!!readPending(uid)||readLocal(uid)?.age!==age;
 pendingMemory.delete(uid);
 try{localStorage.setItem(PREFIX+uid,JSON.stringify({age,checkedAt:Date.now()}));localStorage.removeItem(PENDING_PREFIX+uid)}catch(_){}
 remoteConfirmedUid=uid;fallbackUid='';
 if(changed)ageState(uid,age,false);
}
function accountError(code,status=0){return Object.assign(new Error(code),{status})}
function currentAccount(uid){if(!uid||getUser()?.uid!==uid)throw accountError('ACCOUNT_CHANGED')}
async function boundedToken(api,refresh){
 let timer;
 try{return await Promise.race([api.getIdToken(refresh),new Promise((_,reject)=>{timer=setTimeout(()=>reject(accountError('AUTH_TIMEOUT')),10000)})])}
 finally{clearTimeout(timer)}
}
function transient(error){return error?.name==='AbortError'||error?.name==='TypeError'||error?.message==='AUTH_TIMEOUT'||error?.message==='INVALID_RESPONSE'||[408,425,429,500,502,503,504].includes(error?.status)}
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function cloudRequest(uid,action,data={}){
 currentAccount(uid);
 const api=window.TaskFlowFirebase;
 if(!api||typeof api.getIdToken!=='function')throw accountError('AUTH_NOT_READY');
 let refresh=false;
 for(let attempt=0;attempt<3;attempt++){
  currentAccount(uid);
  try{
   const token=await boundedToken(api,refresh);currentAccount(uid);
   if(!token)throw accountError('AUTH_REQUIRED');
   const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),12000);
   try{
    const response=await fetch(API+action,{method:'POST',mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',signal:ctl.signal,
     headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify(data)});
    currentAccount(uid);
    const result=await response.json().catch(()=>null);
    currentAccount(uid);
    if(!response.ok)throw accountError('HTTP_'+response.status,response.status);
    if(!result||typeof result!=='object'||Array.isArray(result)||(action==='get'&&(!Object.prototype.hasOwnProperty.call(result,'age')||(result.age!==null&&validAge(result.age)===null))))throw accountError('INVALID_RESPONSE');
    return result;
   }finally{clearTimeout(timer)}
  }catch(error){
   currentAccount(uid);
   if(attempt===2||(!transient(error)&&error?.status!==401&&error?.message!=='AUTH_REQUIRED'))throw error;
   // Un token vencido puede llegar como 503 desde la función de perfil.
   if(error?.status===401||error?.status===503||error?.message==='AUTH_REQUIRED')refresh=true;
   await pause(400*(attempt+1));
  }
 }
 throw accountError('SERVICE_UNAVAILABLE');
}
function failureMessage(error,saving=false){
 if(typeof navigator!=='undefined'&&navigator.onLine===false)return 'Tu dispositivo está sin Internet. Conservaremos la edad que indiques mientras esta pantalla siga abierta.';
 if(error?.status===401||error?.message==='AUTH_REQUIRED'||error?.message==='AUTH_TIMEOUT')return 'No se pudo confirmar tu sesión. Reintenta la verificación.';
 if(error?.status===403)return 'El servicio no autorizó la verificación de esta cuenta. Reintenta o vuelve a iniciar sesión.';
 if(error?.status===429)return 'El servicio está ocupado. Reintenta en unos segundos.';
 return saving?'El servicio no confirmó el guardado de tu edad. Tu edad sigue seleccionada; vuelve a intentarlo.':'El servicio de verificación no respondió. Puedes indicar tu edad y reintentar sin perderla.';
}

function setError(message){const el=$('tfAgeError');if(el)el.textContent=message||''}
function setBusy(yes){working=!!yes;for(const id of ['tfAgeMinus','tfAgePlus','tfAgeValue','tfAgeAlternate'])if($(id))$(id).disabled=working;updateConfirm()}
function updateConfirm(){const btn=$('tfAgeConfirm');if(!btn)return;const hasAge=validAge($('tfAgeValue')?.value)!==null;if(mode==='offline')btn.textContent=hasAge?'Guardar y continuar':'Reintentar verificación';btn.disabled=working||(mode!=='offline'&&!hasAge)}
function updateValue(value){
 const n=validAge(value),input=$('tfAgeValue');
 if(input)input.value=n===null?'':String(n);
 const preview=$('tfAgePreview');if(preview)preview.textContent=n===null?'Selecciona tu edad':n+' '+(n===1?'año':'años');
 updateConfirm();
}
function focusAge(){setTimeout(()=>{if($('tfAgeValue')&&!working)$('tfAgeValue').focus({preventScroll:true})},80)}
function show(modeNext){
 const priorMode=mode,priorAge=validAge($('tfAgeValue')?.value);
 mode=modeNext;
 const el=$('tfAgeOverlay');if(!el)return;
 previousFocus=document.activeElement;
 if(el.hidden){overflowBefore=document.body.style.overflow||'';el.hidden=false;document.body.style.overflow='hidden'}
 const isRequired=mode!=='register';
 const editing=mode==='edit';
 $('tfAgeTitle').textContent=editing?'Editar edad':isRequired?'Completa tu edad':'¿Cuántos años tienes?';
 $('tfAgeDescription').textContent=editing?'Actualiza tu edad declarada. La nueva edad se guardará en la misma cuenta.':isRequired?'Para continuar usando TaskFlow, indica tu edad. Solo es necesario registrarla una vez por cuenta.':'Selecciona tu edad antes de crear tu cuenta TaskFlow.';
 $('tfAgeConfirm').textContent=editing?'Guardar nueva edad':isRequired?'Guardar y continuar':'Usar esta edad';
 $('tfAgeAlternate').textContent=editing?'Cancelar':isRequired?'Cerrar sesión':'Volver al registro';
 $('tfAgeAlternate').hidden=false;
 updateValue(mode==='edit'?getDeclaredAge():mode==='register'?selectedAge:((priorMode==='required'||priorMode==='offline')?priorAge:null));
 setError('');setBusy(false);focusAge();
}
function hide(){
 const el=$('tfAgeOverlay');if(!el||el.hidden)return;
 el.hidden=true;document.body.style.overflow=overflowBefore;
 mode='';setError('');setBusy(false);
 if(previousFocus?.isConnected)try{previousFocus.focus({preventScroll:true})}catch(_){}
 previousFocus=null;
}
function stopRegistration(){const fn=resolvePicker;resolvePicker=null;hide();if(fn)fn(null)}
async function saveRemote(uid,age,profileHint=null,preserveConsent=true){
 if(!uid||getUser()?.uid!==uid)throw new Error('ACCOUNT_CHANGED');
 // La elección publicitaria existente se conserva y no se activa por defecto.
 const profile=profileHint||await cloudRequest(uid,'get');
 const consent=preserveConsent&&age>=18&&profile?.consentSaved===true;
 const saved=await cloudRequest(uid,'set',{age,personalizationConsent:consent});
 if(saved?.ok!==true||validAge(saved.age)!==age)throw new Error('AGE_NOT_CONFIRMED');
 // Confirmar la lectura desde el servidor antes de permitir cerrar el registro.
 const confirmed=await cloudRequest(uid,'get');
 if(validAge(confirmed?.age)!==age)throw new Error('AGE_NOT_PERSISTED');
 currentAccount(uid);
 cacheAge(uid,age);
 return true;
}

function setProfileAge(age,pending=false){const field=$('tfProfileAgeValue');if(field)field.textContent=age==null?'Seleccionar edad':age+(age===1?' año':' años')+(pending?' · pendiente de sincronización':'')}
function checkAccount(uid,force=false){
 if(!uid||getUser()?.uid!==uid||mode==='register'||mode==='edit')return Promise.resolve();
 if(checkWork?.uid===uid)return checkWork.promise;
 if(working&&!force)return Promise.resolve();
 const job={uid,promise:null};
 job.promise=runAccountCheck(uid,force).finally(()=>{if(checkWork===job)checkWork=null});
 checkWork=job;
 return job.promise;
}
async function runAccountCheck(uid,force=false){
 if(!uid||getUser()?.uid!==uid||mode==='register')return;
 if(working&&!force)return;
 if(checkingUid===uid)return;
 const epoch=++checkSeq;
 checkingUid=uid;
 const pending=readPending(uid);
 if(pending){setProfileAge(pending.age,true);if(mode==='required'||mode==='offline')hide()}
 try{
  const saved=await cloudRequest(uid,'get');
  if(epoch!==checkSeq||getUser()?.uid!==uid||mode==='edit')return;
  const age=validAge(saved?.age);
  const queued=readPending(uid);
  if(queued){
   // Si cambia la edad declarada, no heredar un consentimiento anterior.
   if(age!==queued.age)await saveRemote(uid,queued.age,saved,false);
   else cacheAge(uid,age);
   currentAccount(uid);setProfileAge(queued.age);if(mode==='required'||mode==='offline')hide();return;
  }
  if(age!==null){cacheAge(uid,age);setProfileAge(age);if(mode==='required'||mode==='offline')hide();return}
  remoteConfirmedUid='';fallbackUid='';ageState(uid,null,true);
  setProfileAge(null);
  if(typeof window.TaskFlowFirebase?.closeProfile==='function')window.TaskFlowFirebase.closeProfile();
  show('required');
 }catch(e){
  if(epoch!==checkSeq||getUser()?.uid!==uid)return;
  // No bloquear el núcleo por una caída del servicio publicitario.
  const wasConfirmed=remoteConfirmedUid===uid;remoteConfirmedUid='';fallbackUid=pendingEligible(e)?uid:'';
  const queued=readPending(uid);
  if(mode==='edit'){if(wasConfirmed)ageState(uid,queued?.age??getVerifiedAge(),!!queued);return}
  if(queued){setProfileAge(queued.age,true);if(mode==='required'||mode==='offline')hide();if(wasConfirmed)ageState(uid,queued.age,true);return}
  const cached=readLocal(uid);
  if(cached){setProfileAge(cached.age);if(mode==='offline'||mode==='required')hide();if(wasConfirmed)ageState(uid,cached.age,true);return}
  if(typeof window.TaskFlowFirebase?.closeProfile==='function')window.TaskFlowFirebase.closeProfile();
  show('offline');
  setError(failureMessage(e));
  if(fallbackUid===uid)setError('El servicio de verificación no está disponible. Indica tu edad para continuar; se guardará en este dispositivo hasta que el servicio vuelva. La publicidad queda desactivada.');
  updateConfirm();
  console.warn('TaskFlow V172: edad de la cuenta sin verificar',String(e?.message||e));
 }finally{if(epoch===checkSeq&&checkingUid===uid)checkingUid='';}
}
async function confirm(){
 if(working)return;
 if(mode==='offline'){
  const u=getUser(),candidate=validAge($('tfAgeValue')?.value);
  if(!u?.uid)return;
  if(candidate!==null&&fallbackUid===u.uid){
   setBusy(true);
   try{await saveProvisional(u.uid,candidate)}catch(e){if(getUser()?.uid===u.uid)setError(failureMessage(e,true))}
   finally{if(getUser()?.uid===u.uid)setBusy(false)}
   return;
  }
  setBusy(true);setError('Verificando tu cuenta...');
  try{await checkAccount(u.uid,true)}finally{if(getUser()?.uid===u.uid)setBusy(false)}
  // No sustituir una edad existente; guardar solo cuando el servidor confirma que falta.
  if(getUser()?.uid!==u.uid||mode!=='required'||candidate===null)return;
  updateValue(candidate);
 }
 const age=validAge($('tfAgeValue')?.value);
 if(age===null){setError('Indica una edad válida de 13 a 120 años.');return}
 if(mode==='register'){
  selectedAge=age;setProfileAge(age);
  const done=resolvePicker;resolvePicker=null;hide();if(done)done(age);
  return;
 }
 if(mode!=='required'&&mode!=='edit')return;
 const uid=getUser()?.uid;if(!uid)return;
 setBusy(true);setError('Guardando tu edad en la cuenta...');
 const editing=mode==='edit';
 try{
  // Si una sincronización anterior ya estaba escribiendo, esperar su fin.
  // El último valor elegido se escribe después; nunca en paralelo.
  const previous=checkWork?.uid===uid?checkWork.promise:null;
  if(previous)await previous;
  currentAccount(uid);
  await saveRemote(uid,age,null,!isAgePending());
  if(getUser()?.uid!==uid)return;
  setProfileAge(age);hide();
 }catch(e){
  if(getUser()?.uid===uid&&(mode==='required'||editing)&&pendingEligible(e)){
   try{await saveProvisional(uid,age)}catch(err){if(getUser()?.uid===uid)setError(failureMessage(err,true))}
  }else if(getUser()?.uid===uid)setError(failureMessage(e,true));
  console.warn('TaskFlow V198: save age pending',String(e?.message||e));
 }
 finally{if(getUser()?.uid===uid)setBusy(false)}
}
function signout(){
 if(mode==='register'){stopRegistration();return}
 if(mode==='edit'){if(working)return;hide();const uid=getUser()?.uid;if(uid&&isAgePending())void checkAccount(uid);return}
 if(working)return;
 const button=$('tfProfileSignOut');
 if(button){button.click();return}
 setError('Abre tu perfil y cierra sesión para cambiar de cuenta.');
}
function buildUI(){
 if(!$('tfAgeOverlay')){
 const wrap=document.createElement('div');wrap.id='tfAgeOverlay';wrap.className='tf-age-overlay';wrap.hidden=true;
 wrap.innerHTML='<section class="tf-age-dialog" role="dialog" aria-modal="true" aria-labelledby="tfAgeTitle" aria-describedby="tfAgeDescription"><div class="tf-age-icon">'+SVG+'</div><p class="tf-age-kicker">CUENTA TASKFLOW · VERIFICACIÓN</p><h2 id="tfAgeTitle">¿Cuántos años tienes?</h2><p id="tfAgeDescription" class="tf-age-copy">Indica tu edad para continuar.</p><div class="tf-age-control"><label for="tfAgeValue">TU EDAD</label><div class="tf-age-stepper"><button type="button" id="tfAgeMinus" aria-label="Disminuir edad">−</button><input id="tfAgeValue" type="number" min="13" max="120" step="1" placeholder="Edad" inputmode="numeric" autocomplete="off" aria-required="true"><button type="button" id="tfAgePlus" aria-label="Aumentar edad">+</button></div><strong id="tfAgePreview">Selecciona tu edad</strong></div><p class="tf-age-privacy">Tu edad se guarda en tu cuenta; si el servidor no está disponible, queda pendiente en este dispositivo. Los anuncios personalizados requieren tu autorización independiente.</p><p class="tf-age-error" id="tfAgeError" role="status" aria-live="polite"></p><button id="tfAgeConfirm" class="tf-age-primary" type="button">Guardar y continuar</button><button id="tfAgeAlternate" class="tf-age-secondary" type="button">Volver</button></section>';
 document.body.appendChild(wrap);
 $('tfAgeValue').addEventListener('input',()=>{const val=$('tfAgeValue').value;const n=validAge(val);$('tfAgePreview').textContent=n==null?'Selecciona tu edad':n+(n===1?' año':' años');updateConfirm();setError('')});
 $('tfAgeValue').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();void confirm()}});
 for(const [id,delta] of [['tfAgeMinus',-1],['tfAgePlus',1]])$(id).addEventListener('click',()=>{
  const current=validAge($('tfAgeValue').value);updateValue(Math.min(120,Math.max(13,(current??(delta>0?12:121))+delta)));setError('')
 });
 $('tfAgeConfirm').addEventListener('click',()=>{void confirm()});
 $('tfAgeAlternate').addEventListener('click',signout);
 wrap.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(mode==='register')stopRegistration()}});
 }

}
function getVerifiedAge(){const uid=getUser()?.uid;return uid&&!readPending(uid)?readLocal(uid)?.age??null:null}
function getDeclaredAge(){const uid=getUser()?.uid;return uid?readPending(uid)?.age??getVerifiedAge():null}
function isAgePending(){return !!readPending(getUser()?.uid)}
function editAge(){
 const uid=getUser()?.uid;
 if(!uid||working||mode==='required'||mode==='offline'||mode==='register')return false;
 buildUI();show('edit');
 if(isAgePending())setError('La edad está pendiente de sincronización. Puedes corregirla y guardarla en esta misma cuenta.');
 return true;
}
function requireAge(openAlways=false){
 if(!openAlways&&validAge(selectedAge)!==null)return Promise.resolve(selectedAge);
 if(resolvePicker)return Promise.resolve(null);
 return new Promise(resolve=>{resolvePicker=resolve;show('register')});
}
async function saveNewAge(age){
 const uid=getUser()?.uid,chosen=validAge(age);
 if(!uid||chosen===null){setError('No se identificó la cuenta para guardar la edad.');return false}
 try{await saveRemote(uid,chosen);currentAccount(uid);setProfileAge(chosen);hide();return true}
 catch(e){if(getUser()?.uid===uid){
  if(pendingEligible(e)){try{await saveProvisional(uid,chosen);return true}catch(_){} }
  show('required');updateValue(chosen);setError('Tu cuenta se creó, pero la edad todavía no se ha guardado. Confírmala para continuar.');
 }console.warn('TaskFlow V198: new account age pending',String(e?.message||e));return false}
}
function scan(){
 const uid=getUser()?.uid||'';
 if(uid===activeUid)return;
 activeUid=uid;checkingUid='';checkWork=null;checkSeq++;remoteConfirmedUid='';fallbackUid='';
 if(mode==='required'||mode==='offline'||mode==='edit')hide();
 if(!uid)return;
 const pending=readPending(uid);if(pending)setProfileAge(pending.age,true);
 setTimeout(()=>{if(activeUid===uid)void checkAccount(uid)},120);
}
function start(){
 buildUI();scan();
 document.addEventListener('taskflow:firebase-auth-changed',scan);
 window.addEventListener('focus',()=>{if(activeUid&&!document.hidden&&Date.now()-lastCheck>30000){lastCheck=Date.now();void checkAccount(activeUid)}});
 window.addEventListener('online',()=>{if(activeUid&&!working)void checkAccount(activeUid,true)});
 setInterval(scan,4000);
 setInterval(()=>{if(activeUid&&!working&&!document.hidden&&navigator.onLine!==false&&!canUseAds())void checkAccount(activeUid)},90000);
}
window.TaskFlowAgeV172={requireAge,saveNewAge,getSelectedAge:()=>selectedAge,checkAccount,validAge,editAge,getVerifiedAge,getDeclaredAge,isAgePending,canUseAds};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
