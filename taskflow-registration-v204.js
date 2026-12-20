/* V206: registro de cuenta, detección al continuar y consulta privada de región autorizada. */
(function(){
'use strict';
if(window.TaskFlowRegistrationV204)return;
const $=id=>document.getElementById(id),user=()=>(window.TaskFlowFirebase?.workspaceUser || window.TaskFlowFirebase?.getUser)?.();
const PREFIX='taskflow_registration_pending_v204_';
const genders=['female','male','other','undisclosed'];
const ageValid=n=>Number.isInteger(n)&&n>=13&&n<=120;
let geoEpoch=0,detected=null,inflight=null,detecting=false,adultBefore=false;
const newGenders=['male','female'];
let preparing=null,details=null;
function selected(){return document.querySelector('[name=tfAccountType]:checked')?.value||'personal'}
function genderValue(){return selected()==='business'?'undisclosed':$('tf203Gender')?.querySelector('input:checked')?.value}
function genderAllowed(gender,type){return type==='business'?gender==='undisclosed':newGenders.includes(gender)}
function visibleName(){return details?.name()||''}
function adsSelected(){return document.querySelector('[name=tfAccountType]:checked')?.value==='ads'}
const adsNotice={ok:false,message:'Usa el formulario de ADS para registrar tu cuenta de publicidad.'};
function readForm(){
 if(adsSelected())return adsNotice;
 const age=Number($('tf203Age')?.value),gender=genderValue();
 if(!ageValid(age))return {ok:false,message:'Indica una edad entre 13 y 120 años.'};
 if(!genderAllowed(gender,selected()))return {ok:false,message:'Selecciona Masculino o Femenino.'};
 const locationConsent=age>=18&&$('tf203Locate')?.checked===true&&!!detected?.country&&!!detected?.region;
 if(age>=18&&!locationConsent)return {ok:false,message:detecting?'Espera a que termine la detección de tu región.':'Activa la detección y confirma tu país y departamento para continuar.'};
 const accountType=document.querySelector('[name=tfAccountType]:checked')?.value||'personal';
 if(accountType==='business'&&(!locationConsent||detected.country!=='GT'))return {ok:false,message:'Business requiere una región confirmada en Guatemala. Puedes elegir Personal para continuar.'};
 if(!details)return {ok:false,message:'Falta el formulario. Vuelve a abrir TaskFlow.'};
 let setup;
 try{setup=details.read()}catch(e){return {ok:false,message:e.message}}
 return {ok:true,accountType,setup,age,gender,locationConsent,country:locationConsent?detected.country:'',region:locationConsent?detected.region:''};
}
function validRegion(v){
 const country=String(v?.country_code||v?.country||'').trim().toUpperCase(),region=String(v?.region||'').trim();
 return /^[A-Z]{2}$/.test(country)&&!['XX','ZZ'].includes(country)&&region.length>0&&region.length<=100&&!/^(unknown|undefined|null|no disponible)$/i.test(region)?{country,region}:null;
}
async function detectRegion(){
 // First party endpoint; fall back only after the adult explicitly authorizes lookup.
 try{
  const response=await fetch('https://vgjpzvkfzahziwzwwkbx.supabase.co/functions/v1/taskflow-registration-region',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({consent:true}),cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(5000)});
  if(response.ok){const area=validRegion(await response.json());if(area)return area}
 }catch(_){}
 const response=await fetch('https://get.geojs.io/v1/ip/geo.json',{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(8000)});
 if(!response.ok)throw Error('REGION_UNAVAILABLE');
 const area=validRegion(await response.json());
 if(!area)throw Error('REGION_UNAVAILABLE');
 return area;
}
function displayCountry(code){
 if(!/^[A-Z]{2}$/.test(code||''))return 'No disponible';
 try{return new Intl.DisplayNames(['es'],{type:'region'}).of(code)||code}catch(_){return code}
}
function clearGeo(){
 geoEpoch++;detected=null;detecting=false;
 if($('tf205Detect')){$('tf205Detect').disabled=false;$('tf205Detect').textContent='Detectar ubicación'}
 if($('tf203Country'))$('tf203Country').value='No disponible';
 if($('tf203Region'))$('tf203Region').value='No disponible';
}
function updateAge(){
 const age=Number($('tf203Age')?.value),allowed=ageValid(age)&&age>=18;
 const toggle=$('tf203Locate'),btn=$('tf205Detect');if(!toggle||!btn)return;
 toggle.disabled=!allowed;
 if(!allowed){toggle.checked=false;clearGeo()}
 else if(!adultBefore){toggle.checked=true;clearGeo()}
 adultBefore=allowed;
 btn.disabled=!allowed||!toggle.checked||detecting;
 delete $('tf203GeoNote').dataset.tf214State;
 $('tf203GeoNote').textContent=!ageValid(age)?'Indica primero tu edad.':!allowed?'Para menores no se registra ubicación.':!toggle.checked?'Activa la detección regional para crear tu cuenta.':detected?'Zona aproximada detectada.':'Al pulsar Crear cuenta o Detectar ubicación autorizas la estimación de país y región de tu conexión (Supabase o GeoJS). Sin GPS ni dirección.';
}
async function detect(){
 if(detecting||!$('tf203Locate')?.checked||Number($('tf203Age')?.value)<18)return;
 clearGeo();detecting=true;
 const epoch=geoEpoch,btn=$('tf205Detect');
 btn.disabled=true;btn.textContent='Detectando…';
 $('tf203GeoNote').textContent='Detectando país y departamento de tu conexión…';
 try{
  const v=await detectRegion();
  if(epoch!==geoEpoch||!$('tf203Locate')?.checked||Number($('tf203Age')?.value)<18)return;
  detected=v;
  $('tf203Country').value=displayCountry(v.country);
  $('tf203Region').value=v.region;
  $('tf203GeoNote').textContent='Zona aproximada detectada. TaskFlow no guarda tu IP ni dirección. Puede variar según la red.';
  btn.textContent='Volver a detectar';
 }catch(_){if(epoch===geoEpoch){$('tf203GeoNote').textContent='No se pudo detectar tu región. Comprueba tu conexión y vuelve a intentarlo.';btn.textContent='Reintentar detección'}}
 finally{if(epoch===geoEpoch){detecting=false;btn.disabled=!$('tf203Locate')?.checked}}
}
function requireRegionNotice(){
 const toggle=$('tf203Locate'),note=$('tf203GeoNote');
 if(!toggle||!note)return;
 note.textContent='La región es obligatoria para crear una cuenta adulta. Activa la detección para continuar.';
 note.dataset.tf214State='required';
 let dialog=$('tf214RegionGate');
 if(!dialog){
  dialog=document.createElement('dialog');dialog.id='tf214RegionGate';dialog.setAttribute('aria-labelledby','tf214RegionTitle');dialog.setAttribute('aria-describedby','tf214RegionCopy');
  dialog.innerHTML='<section class="tf214-region-card"><span class="tf214-region-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg></span><h2 id="tf214RegionTitle">Ubicación regional requerida</h2><p id="tf214RegionCopy">Para crear una cuenta adulta necesitamos estimar tu país y departamento mediante tu conexión. No solicitamos GPS, dirección exacta ni autorización publicitaria.</p><p class="tf214-region-warning">Si no autorizas la detección, no se creará la cuenta.</p><button id="tf214RegionEnable" type="button">Activar detección regional</button><button id="tf214RegionCancel" type="button">Volver al registro</button></section>';
  document.body.appendChild(dialog);
  $('tf214RegionCancel').addEventListener('click',()=>dialog.close());
  $('tf214RegionEnable').addEventListener('click',()=>{
   const pane=$('tf130119CreatePanel'),age=Number($('tf203Age')?.value);
   dialog.close();
   if(!pane||pane.hidden||!ageValid(age)||age<18||user()?.uid)return;
   const current=$('tf203Locate');if(!current||current.disabled)return;
   current.checked=true;current.dispatchEvent(new Event('change'));void detect();
  });
 }
 if(!dialog.open){try{dialog.showModal()}catch(_){toggle.focus()}}
}
async function prepare(){
 if(adsSelected())return adsNotice;
 const initial=readForm();
 if(initial.ok||detected)return initial;
 const age=Number($('tf203Age')?.value),gender=genderValue();
 if(!ageValid(age)||!genderAllowed(gender,selected())||age<18)return initial;
 if(!$('tf203Locate')?.checked){requireRegionNotice();return initial;}
 if(preparing)return preparing;
 if(detecting)return initial;
 preparing=(async()=>{await detect();return readForm()})();
 try{return await preparing}finally{preparing=null}
}
async function getOwnRegion(){
 const uid=user()?.uid;
 if(!uid||window.TaskFlowAgeV172?.canUseAds?.()!==true)return null;
 try{
  const token=await (window.TaskFlowFirebase.workspaceToken || window.TaskFlowFirebase.getIdToken)(false);
  if(!token||user()?.uid!==uid||window.TaskFlowAgeV172?.canUseAds?.()!==true)return null;
  const name='projects/taskflow-b0ece/databases/(default)/documents/users/'+encodeURIComponent(uid)+'/profile/registrationV204';
  const res=await fetch('https://firestore.googleapis.com/v1/'+name,{headers:{Authorization:'Bearer '+token},cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(8000)});
  if(!res.ok||user()?.uid!==uid||window.TaskFlowAgeV172?.canUseAds?.()!==true)return null;
  const doc=await res.json();
  if(user()?.uid!==uid||window.TaskFlowAgeV172?.canUseAds?.()!==true||doc.fields?.locationConsent?.booleanValue!==true)return null;
  return validRegion({country:doc.fields?.country?.stringValue,region:doc.fields?.region?.stringValue});
 }catch{return null}
}
function mount(pane,actions){
 if(!pane?.isConnected||!actions||actions.parentNode!==pane||$('tf203Fields'))return;
 const label=document.querySelector('label[for="tfProfileName"]');if(label)label.textContent='Nombres';
 const wrap=document.createElement('div');wrap.id='tf203Fields';
 wrap.innerHTML='<fieldset class="tf205-gender"><legend>Tipo de cuenta</legend><div class="tf205-gender-options"><label><input type="radio" name="tfAccountType" value="personal" checked><span>Personal</span></label><label><input type="radio" name="tfAccountType" value="business"><span>Business</span></label><label><input type="radio" name="tfAccountType" value="ads"><span>ADS</span></label></div><small id="tfAccountHelp">Organiza tu día y encuentra tiempo para tus rutinas.</small></fieldset>'+
 '<div class="tf-profile-field"><label for="tf203Age">Edad</label><input id="tf203Age" type="number" min="13" max="120" step="1" required inputmode="numeric" placeholder="Tu edad"></div>'+
 '<fieldset id="tf203Gender" class="tf205-gender"><legend>Género</legend><div class="tf205-gender-options"><label><input type="radio" name="tf205Gender" value="male"><span>Masculino</span></label><label><input type="radio" name="tf205Gender" value="female"><span>Femenino</span></label></div></fieldset>'+
 '<div class="tf-profile-field"><label for="tf203Country">País (automático)</label><input id="tf203Country" readonly value="No disponible"></div>'+
 '<div class="tf-profile-field"><label for="tf203Region">Departamento o región (automático)</label><input id="tf203Region" readonly value="No disponible"></div>'+
 '<label class="tf203-consent tf205-location"><input id="tf203Locate" type="checkbox" disabled> <span>Detección automática de región</span></label><button id="tf205Detect" type="button" disabled>Detectar ubicación</button><small id="tf203GeoNote" role="status"></small>';
 pane.insertBefore(wrap,actions);
 const choices=wrap.firstElementChild;
 choices.id='tfAccountChoices';
 pane.prepend(choices);
 details=window.TaskFlowAccountSetup?.mount(pane,choices);
 const style=document.createElement('style');
 style.textContent=`
 #tf130119CreatePanel #tfAccountChoices{border:0;padding:0;margin:0 0 16px;min-width:0;color:#ebf7ff}
 #tfAccountChoices legend{font:700 14px system-ui;margin-bottom:9px}
 #tfAccountChoices .tf205-gender-options{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}
 #tfAccountChoices .tf205-gender-options label{display:grid!important;place-items:center;position:relative;min-width:0;min-height:46px;padding:0!important;margin:0!important;color:#c8d9f1!important;background:#122542;border:1px solid #426282;border-radius:13px;cursor:pointer;font:700 12px system-ui!important}
 #tfAccountChoices label input[type=radio]{position:absolute!important;opacity:0;width:100%!important;height:100%!important;margin:0!important;inset:0;cursor:pointer}
 #tfAccountChoices .tf205-gender-options label:has(:checked){background:linear-gradient(135deg,#0d5566,#12375c);border-color:#56ecdd;color:white!important;box-shadow:inset 0 -3px #56ecdd}
 #tfAccountChoices label:focus-within{outline:2px solid #ffdf86;outline-offset:1px}
 #tfAccountHelp{display:block;color:#bdd5eb;margin-top:9px;font:13px/1.45 system-ui}
 #tfProfileOverlay #tfProfileAuthForm #tf130119CreatePanel.tfAdsSelected>:not(#tfAccountChoices):not(#tfAdsSignup),#tf130119CreatePanel:not(.tfAdsSelected)>#tfAdsSignup{display:none!important}
 #tfProfileOverlay #tfProfileAuthForm #tf130119CreatePanel.tfSettingUp>:not(#tfAccountChoices):not(#tfAccountDetails),
 #tfProfileOverlay #tfProfileAuthForm #tf130119CreatePanel.tfBrand #tf203Gender,
 #tfProfileOverlay #tfProfileAuthForm #tf130119CreatePanel.tfBrand>.tf-profile-field:has(#tfProfileName),
 #tfProfileOverlay #tfProfileAuthForm #tf130119CreatePanel #tfAccountDetails[hidden]{display:none!important}
 #tfAccountDetails,#tfAvailability{grid-column:1/-1;min-width:0;width:100%;display:block}
 #tfAvailability{margin-bottom:12px}
 #tfAvailability[hidden]{display:none!important}
 #tfAdsSignup{min-width:0;color:#b8ddef;font:14px/1.5 system-ui}
 #tfAdsSignup iframe{display:block;border:0;background:transparent;width:100%;height:900px;color-scheme:dark}
 #tfAdsSignup a{color:#74efe7;text-decoration:underline}
 `;
 document.head.append(style);
 const slot=document.createElement('div');
 slot.id='tfAdsSignup';pane.append(slot);
 let frame;
 function choose(){
   const type=choices.querySelector(':checked').value;
   pane.classList.toggle('tfAdsSelected',type==='ads');
   pane.classList.toggle('tfBrand',type==='business');
   choices.closest('section')?.querySelector('label[for="tf203Age"]')?.replaceChildren(type==='business'?'Edad del responsable (18 años o más)':'Edad');
   details?.choose(type);
   $('tfAccountHelp').textContent={
    personal:'Organiza tu día y encuentra tiempo para tus rutinas.',
    business:'Vende como empresa o emprendimiento en Guatemala.',
    ads:'Crea anuncios para tu marca o tus clientes. Usa un correo exclusivo para ADS.'
   }[type];
   if(type!=='ads'||frame)return;
   const url='https://novaprimegt-coder.github.io/TaskFlow_ADS_Manager/?registro=taskflow&v=1235';
   const status=document.createElement('div');
   status.setAttribute('role','status');status.textContent='Cargando registro de ADS…';
   frame=document.createElement('iframe');
   frame.title='Crear cuenta ADS';frame.src=url;frame.referrerPolicy='no-referrer';
   const fallback=document.createElement('a');
   fallback.href=url;fallback.textContent='Abrir registro en ADS Manager';
   slot.append(status,frame);
   const timer=setTimeout(()=>{status.textContent='Si el formulario tarda, abre el registro en ADS Manager.';slot.prepend(fallback)},12000);
   frame.addEventListener('load',()=>{
     try{
       const box=frame.contentDocument?.querySelector('html.tfSignup #authView .auth-box');
       if(!box)return;
       clearTimeout(timer);status.remove();fallback.remove();
       const doc=box.ownerDocument,card=slot.closest('.tf-profile-card');
       const resize=()=>{
         const height=Math.ceil(box.getBoundingClientRect().height);
         if(height&&frame.style.height!==height+12+'px')frame.style.height=height+12+'px';
       };
       new ResizeObserver(resize).observe(box);resize();
       if(!card)return;
       // En WebView el gesto dentro del iframe no siempre pasa a la tarjeta.
       // Un solo controlador por documento y solo para gestos verticales.
       let drag=null;
       const reset=()=>{drag=null};
       doc.addEventListener('touchstart',e=>{
         const t=e.touches[0];drag=e.touches.length===1?{x:t.clientX,y:t.screenY,start:t.screenY,active:false}:null;
       },{passive:true});
       doc.addEventListener('touchmove',e=>{
         if(!drag||e.touches.length!==1||!e.cancelable||e.defaultPrevented)return reset();
         const t=e.touches[0],dy=drag.y-t.screenY;
         if(!drag.active){
          if(Math.abs(drag.start-t.screenY)<6)return;
          if(Math.abs(t.clientX-drag.x)>Math.abs(drag.start-t.screenY))return reset();
          drag.active=true;
         }
         drag.y=t.screenY;
         const list=e.target.closest?.('.tf-country-results');
         const pane=list&&((dy<0&&list.scrollTop>0)||(dy>0&&list.scrollTop+list.clientHeight<list.scrollHeight-1))?list:card;
         e.preventDefault();pane.scrollTop+=dy;
       },{passive:false});
       for(const event of ['touchcancel','touchend'])doc.addEventListener(event,reset,{passive:true});
       doc.addEventListener('focusin',event=>{
        const field=event.target;
        if(!field.matches?.('input:not([type=file])'))return;
        setTimeout(()=>{if(doc.activeElement===field)field.scrollIntoView({block:'nearest'})},220);
       });
     }catch(_){/* El enlace directo sigue disponible. */}
   });
 }
 choices.addEventListener('change',choose);
 choose();
 $('tf203Age').addEventListener('input',updateAge);
 $('tf203Locate').addEventListener('change',()=>{if(!$('tf203Locate').checked)clearGeo();updateAge()});
 $('tf205Detect').addEventListener('click',()=>void detect());
 updateAge();
}

function fields(data){
 return {gender:{stringValue:data.gender},locationConsent:{booleanValue:data.locationConsent===true},country:{stringValue:data.country||''},region:{stringValue:data.region||''}};
}
async function save(uid,data){
 if(user()?.uid!==uid||!genders.includes(data.gender))return false;
 const token=await (window.TaskFlowFirebase.workspaceToken || window.TaskFlowFirebase.getIdToken)(false);
 if(!token||user()?.uid!==uid)throw Error('ACCOUNT_CHANGED');
 const name='projects/taskflow-b0ece/databases/(default)/documents/users/'+encodeURIComponent(uid)+'/profile/registrationV204';
 const res=await fetch('https://firestore.googleapis.com/v1/'+name,{method:'PATCH',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({fields:fields(data)}),cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(12000)});
 if(!res.ok||user()?.uid!==uid)throw Error('REGISTRATION_UNCONFIRMED');
 const doc=await res.json();
 if(doc?.name!==name.replace(encodeURIComponent(uid),uid)||doc.fields?.gender?.stringValue!==data.gender||doc.fields?.country?.stringValue!==(data.country||'')||doc.fields?.region?.stringValue!==(data.region||'')||doc.fields?.locationConsent?.booleanValue!==(data.locationConsent===true))throw Error('REGISTRATION_UNCONFIRMED');
 if(data.accountType==='business'&&data.country==='GT'){
   const endpoint='https://vgjpzvkfzahziwzwwkbx.supabase.co/functions/v1/taskflow-communities';
   for(const action of ['home']){
     if(user()?.uid!==uid)return false;
     const result=await fetch(endpoint,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({action,input:{key:crypto.randomUUID()}}),signal:AbortSignal.timeout(12000)});
     if(!result.ok)return false;
     const account=await result.json();
     if(!account.enabled||!account.business)return false;
   }
   document.dispatchEvent(new CustomEvent('taskflow:business'));
 }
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
 if(form.accountType==='ads')return false;
 const uid=user()?.uid;if(!uid||!ageValid(form.age)||!genderAllowed(form.gender,form.accountType))return false;
 const allow=form.age>=18&&form.locationConsent===true;
 if(form.age>=18&&(!allow||!validRegion(form)))return false;
 const data={accountType:form.accountType,gender:form.gender,locationConsent:allow,country:allow&&/^[A-Z]{2}$/.test(form.country)?form.country:'',region:allow&&typeof form.region==='string'&&form.region.length<=100?form.region:''};
 try{localStorage.setItem(PREFIX+uid,JSON.stringify(data));return await flush()}catch(_){try{return await save(uid,data)}catch(_){return false}}
}
function reset(){
 const age=$('tf203Age');if(age)age.value='';
 const gender=$('tf203Gender')?.querySelector(':checked');if(gender)gender.checked=false;
 adultBefore=false;clearGeo();updateAge();
 window.TaskFlowAccountSetup?.reset()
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
window.TaskFlowRegistrationV204=Object.freeze({mount,readForm,prepare,getOwnRegion,saveNew,flush,visibleName,reset});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();