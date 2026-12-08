(function(){
'use strict';
if(window.__tfV13051ProfileCompact)return;window.__tfV13051ProfileCompact=true;
const $=id=>document.getElementById(id);
let mode='create',queued=false;
const SVG={
 user:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="8" r="3.5"></circle><path d="M5 20c.8-3.6 3.2-5.5 7-5.5s6.2 1.9 7 5.5"></path></svg>',
 mail:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="5" width="18" height="14" rx="2.5"></rect><path d="m4.5 7 7.5 6 7.5-6"></path></svg>',
 lock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="5" y="10" width="14" height="11" rx="2.5"></rect><path d="M8 10V7a4 4 0 0 1 8 0v3"></path></svg>',
 eye:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 3l18 18"></path><path d="M9.5 5.3A10 10 0 0 1 12 5c5.5 0 9 7 9 7a15 15 0 0 1-2.1 3"></path><path d="M6.2 6.2C4.2 7.7 3 12 3 12s3.5 7 9 7a10 10 0 0 0 3.5-.7"></path></svg>',
 eyeOpen:"<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z\"/><circle cx=\"12\" cy=\"12\" r=\"3.4\"/></svg>",
 add:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="9" cy="8" r="3.2"></circle><path d="M3.8 19c.7-3.2 2.5-4.8 5.2-4.8 1.1 0 2 .2 2.8.7M17 11v7M13.5 14.5h7"></path></svg>',
 enter:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"></path><path d="m10 17 5-5-5-5M15 12H3"></path></svg>',
 reset:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20 6v5h-5M18.1 16a8 8 0 1 1 .9-8l1 3"></path></svg>',
 trash:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7h16M9 7V4h6v3M6.5 7 7.4 21h9.2l.9-14M10 11v6M14 11v6"></path></svg>',
 unlock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="5" y="10" width="14" height="11" rx="2.5"></rect><path d="M8 10V7a4 4 0 0 1 7.4-2.1"></path></svg>',
 logout:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5M15 8l4 4-4 4M19 12H9"></path></svg>',
 camera:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 8h3l1.5-2h7L17 8h3a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Z"></path><circle cx="12" cy="14" r="3.3"></circle></svg>'
};
function loggedIn(){const box=$('tfProfileUserBox');let u=null;try{u=window.TaskFlowFirebase?.getUser?.()}catch(_){}if(!u){try{const s=JSON.parse(localStorage.getItem('taskflow_firebase_session_v1')||'null');u=s&&s.user}catch(_){}}return !!u||!!(box&&box.classList.contains('open'))}
function wrapInput(id,icon,eye){const input=$(id);if(!input||input.closest('.tf13051-input-shell'))return;const shell=document.createElement('div');shell.className='tf13051-input-shell';input.parentNode.insertBefore(shell,input);const i=document.createElement('span');i.className='tf13051-input-icon';i.innerHTML=icon;shell.append(i,input);if(eye){const b=document.createElement('button');b.type='button';b.className='tf13051-eye';const update=()=>{const visible=input.type==='text';b.innerHTML=visible?SVG.eyeOpen:SVG.eye;b.setAttribute('aria-pressed',visible?'true':'false');b.setAttribute('aria-label',visible?'Ocultar contraseña':'Mostrar contraseña');b.setAttribute('title',visible?'Contraseña visible':'Contraseña oculta');b.classList.toggle('is-visible',visible)};b.onclick=()=>{input.type=input.type==='password'?'text':'password';update()};update();shell.appendChild(b)}}
function setMode(v){mode=v==='login'?'login':'create';const o=$('tfProfileOverlay');if(!o)return;o.classList.toggle('tf13051-auth-create',mode==='create');o.classList.toggle('tf13051-auth-login',mode==='login');const intro=$('tf13051AuthIntro');if(intro)intro.textContent=mode==='create'?'Crea tu cuenta para comenzar a usar TaskFlow y sincronizar tus datos en todos tus dispositivos.':'Inicia sesión para continuar en TaskFlow y mantener tus datos sincronizados en todos tus dispositivos.';const register=$('tf130119CreatePanel'),login=$('tf130119LoginPanel');if(register){register.hidden=mode!=='create';register.setAttribute('aria-hidden',String(mode!=='create'))}if(login){login.hidden=mode!=='login';login.setAttribute('aria-hidden',String(mode!=='login'))}}
function ensureSeparateAuth(){
 const form=$('tfProfileAuthForm');if(!form)return;if($('tf130119CreatePanel')){const pane=$('tf130119CreatePanel');window.TaskFlowRegistrationV203?.mount(pane,pane.querySelector('.tf-profile-actions'));return;}
 const fields=Array.from(form.querySelectorAll(':scope > .tf-profile-field'));
 const actions=form.querySelector(':scope > .tf-profile-actions');
 const origSign=$('tfProfileSignIn'),origReset=$('tfProfileReset');
 if(fields.length!==3||!actions||!origSign||!origReset)return;
 const createPane=document.createElement('section');
 createPane.id='tf130119CreatePanel';createPane.className='tf130119-auth-pane';
 createPane.setAttribute('aria-label','Formulario de crear cuenta');
 const loginPane=document.createElement('section');
 loginPane.id='tf130119LoginPanel';loginPane.className='tf130119-auth-pane';
 loginPane.setAttribute('aria-label','Formulario de iniciar sesión');loginPane.hidden=true;
 const hiddenActions=document.createElement('div');
 hiddenActions.id='tf130119InternalControls';hiddenActions.hidden=true;
 hiddenActions.append(origSign,origReset);
 fields.forEach(el=>createPane.appendChild(el));
 createPane.appendChild(actions);
 form.append(createPane,loginPane,hiddenActions);
 window.TaskFlowRegistrationV203?.mount(createPane,actions);
 const emailBlock=document.createElement('div');
 emailBlock.className='tf-profile-field tf130119-login-field';
 const emailLabel=document.createElement('label');emailLabel.htmlFor='tf130119LoginEmail';emailLabel.textContent='Correo electrónico';
 const emailShell=document.createElement('div');emailShell.className='tf13051-input-shell';
 const emailIcon=document.createElement('span');emailIcon.className='tf13051-input-icon';emailIcon.innerHTML=SVG.mail;
 const emailInput=document.createElement('input');emailInput.id='tf130119LoginEmail';emailInput.type='email';emailInput.autocomplete='email';emailInput.maxLength=180;emailInput.placeholder='correo@ejemplo.com';
 emailShell.append(emailIcon,emailInput);emailBlock.append(emailLabel,emailShell);
 const passwordBlock=document.createElement('div');
 passwordBlock.className='tf-profile-field tf130119-login-field';
 const passLabel=document.createElement('label');passLabel.htmlFor='tf130119LoginPassword';passLabel.textContent='Contraseña';
 const passShell=document.createElement('div');passShell.className='tf13051-input-shell';
 const passIcon=document.createElement('span');passIcon.className='tf13051-input-icon';passIcon.innerHTML=SVG.lock;
 const passInput=document.createElement('input');passInput.id='tf130119LoginPassword';passInput.type='password';passInput.autocomplete='current-password';passInput.maxLength=128;passInput.placeholder='Escribe tu contraseña';
 const eye=document.createElement('button');eye.id='tf130119LoginEye';eye.type='button';eye.className='tf13051-eye';
 const updateEye=()=>{const visible=passInput.type==='text';eye.innerHTML=visible?SVG.eyeOpen:SVG.eye;eye.classList.toggle('is-visible',visible);eye.setAttribute('aria-pressed',String(visible));eye.setAttribute('aria-label',visible?'Ocultar contraseña':'Mostrar contraseña');eye.title=visible?'Contraseña visible':'Contraseña oculta'};
 eye.addEventListener('click',()=>{passInput.type=passInput.type==='password'?'text':'password';updateEye()});updateEye();
 passShell.append(passIcon,passInput,eye);passwordBlock.append(passLabel,passShell);
 const loginSubmit=document.createElement('button');loginSubmit.id='tf130119LoginSubmit';loginSubmit.className='tf130119-login-submit';loginSubmit.type='button';loginSubmit.innerHTML='<span>Iniciar sesión</span><span class="tf13051-main-arrow" aria-hidden="true">→</span>';
 const resetLink=document.createElement('button');resetLink.id='tf130119LoginReset';resetLink.type='button';resetLink.className='tf130119-login-reset';resetLink.textContent='Restablecer contraseña';
 const copyValues=()=>{const e=$('tfProfileEmail'),p=$('tfProfilePassword');if(e)e.value=emailInput.value;if(p)p.value=passInput.value};
 loginSubmit.addEventListener('click',()=>{copyValues();origSign.click()});
 resetLink.addEventListener('click',()=>{const e=$('tfProfileEmail');if(e)e.value=emailInput.value;origReset.click()});
 [emailInput,passInput].forEach(field=>field.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();loginSubmit.click()}}));
 loginPane.append(emailBlock,passwordBlock,loginSubmit,resetLink);
 const createPassword=$('tfProfilePassword');if(createPassword)createPassword.autocomplete='new-password';
}
function ensureAuth(){const form=$('tfProfileAuthForm');if(!form)return;if(!$('tf13051AuthTabs')){const tabs=document.createElement('div');tabs.id='tf13051AuthTabs';tabs.className='tf13051-auth-tabs';tabs.innerHTML='<button id="tf13051CreateTab" type="button">'+SVG.add+'<span>Crear cuenta</span></button><button id="tf13051LoginTab" type="button">'+SVG.enter+'<span>Iniciar sesión</span></button>';form.prepend(tabs);$('tf13051CreateTab').onclick=()=>setMode('create');$('tf13051LoginTab').onclick=()=>setMode('login')}if(!$('tf13051AuthIntro')){const p=document.createElement('p');p.id='tf13051AuthIntro';p.className='tf13051-auth-intro';form.insertBefore(p,form.querySelector('.tf-profile-field'))}const oldFooter=$('tf13051AuthFooter');if(oldFooter)oldFooter.remove();wrapInput('tfProfileName',SVG.user,false);wrapInput('tfProfileEmail',SVG.mail,false);wrapInput('tfProfilePassword',SVG.lock,true);const actions=form.querySelector('.tf-profile-actions');if(actions)actions.classList.add('tf13051-primary-actions');const create=$('tfProfileCreate'),signin=$('tfProfileSignIn');if(create&&!create.dataset.tf13051){create.dataset.tf13051='1';create.innerHTML='<span>Crear cuenta</span><span class="tf13051-main-arrow">→</span>'}if(signin&&!signin.dataset.tf13051){signin.dataset.tf13051='1';signin.innerHTML='<span>Iniciar sesión</span><span class="tf13051-main-arrow">→</span>'}ensureSeparateAuth();setMode(mode)}
function ensureSession(){const head=document.querySelector('#tfProfileOverlay .tf-profile-head');if(!head||$('tf13051Session'))return;const d=document.createElement('div');d.id='tf13051Session';d.className='tf13051-session';d.innerHTML='<span class="tf13051-check">✓</span><div><strong>Sesión activa</strong><span>Tus datos están sincronizados.</span></div>';head.after(d)}
function syncPhoto(){const src=$('tfProfilePhoto'),dst=$('tf13051PhotoPreview');if(!dst)return;const s=src?.getAttribute('src');if(s){dst.src=s;dst.hidden=false}else dst.hidden=true}
function makeAction(button,title,sub,icon,tone){if(!button)return null;let row=button.closest('.tf13051-action-row');if(!row){row=document.createElement('div');row.className='tf13051-action-row '+tone;button.before(row);row.appendChild(button);const i=document.createElement('span');i.className='tf13051-action-icon';i.innerHTML=icon;const c=document.createElement('div');c.className='tf13051-action-copy';c.innerHTML='<strong></strong><span></span>';const ch=document.createElement('span');ch.className='tf13051-chevron';ch.textContent='›';row.insertBefore(i,button);row.insertBefore(c,button);row.insertBefore(ch,button);button.classList.add('tf13051-action-hit')}row.querySelector('strong').textContent=title;row.querySelector('.tf13051-action-copy span').textContent=sub;button.setAttribute('aria-label',title);return row}
function ensureUser(){const box=$('tfProfileUserBox');if(!box)return;const rows=box.querySelectorAll('.tf-profile-userrow');if(rows[0]?.querySelector('span'))rows[0].querySelector('span').textContent='Nombre';if(rows[1]?.querySelector('span'))rows[1].querySelector('span').textContent='Correo electrónico';const tools=box.querySelector('.tf-profile-photo-tools');if(tools){if(!$('tf13051PhotoLabel')){const l=document.createElement('div');l.id='tf13051PhotoLabel';l.className='tf13051-photo-label';l.textContent='Foto de perfil';tools.before(l)}if(!$('tf13051PhotoPreview')){const img=document.createElement('img');img.id='tf13051PhotoPreview';img.className='tf13051-photo-preview';img.alt='Foto de perfil';tools.prepend(img);const copy=document.createElement('div');copy.className='tf13051-photo-copy';copy.innerHTML='<strong>Tu foto de perfil</strong><span>JPG, PNG · Máx. 5 MB</span>';img.after(copy)}const b=$('tfProfilePhotoChange');if(b&&!b.dataset.tf13051){b.dataset.tf13051='1';b.innerHTML=SVG.camera+'<span>Cambiar foto</span>'}syncPhoto()}const reset=$('tfSystemResetV117'),del=$('tfDeleteAccountV120'),sign=$('tfProfileSignOut');const a=[];a.push(makeAction(reset,'Reinicio de sistema','Restablece la configuración de la aplicación',SVG.reset,'tf13051-blue'));a.push(makeAction(del,'Eliminar cuenta','Elimina permanentemente tu cuenta y datos',SVG.trash,'tf13051-red'));let change=$('tf13051ChangePassword');if(!change){change=document.createElement('button');change.id='tf13051ChangePassword';change.type='button';change.textContent='Cambiar contraseña';change.onclick=()=>{const email=$('tfProfileUserEmail')?.textContent?.trim()||'';const hidden=$('tfProfileEmail'),resetPass=$('tfProfileReset');if(email&&hidden&&resetPass){hidden.value=email;resetPass.click()}};box.appendChild(change)}a.push(makeAction(change,'Cambiar contraseña','Actualiza tu contraseña de acceso',SVG.unlock,'tf13051-blue'));a.push(makeAction(sign,'Cerrar sesión','Sale de tu cuenta en este dispositivo',SVG.logout,'tf13051-orange'));a.forEach(r=>{if(r&&r.parentNode===box)box.appendChild(r)})}
function sync(){queued=false;const o=$('tfProfileOverlay');if(!o)return;ensureAuth();ensureSession();ensureUser();const on=loggedIn();if(on){const p=$('tf130119LoginPassword');if(p)p.value=''}o.classList.toggle('tf13051-logged-in',on);o.classList.toggle('tf13051-logged-out',!on);if(on){setMode(mode)}else if(o.classList.contains('open')&&!o.dataset.tf13051Seen){o.dataset.tf13051Seen='1';setMode('create')}if(!o.classList.contains('open'))delete o.dataset.tf13051Seen;syncPhoto()}
function schedule(){if(queued)return;queued=true;requestAnimationFrame(sync)}
function bind(){sync();document.addEventListener('click',e=>{if(e.target.closest('#tfProfileButton,#tfProfileCreate,#tfProfileSignIn,#tfProfileSignOut,#tfDeleteAccountV120,#tfSystemResetV117,#tf13051ChangePassword')){setTimeout(schedule,0);setTimeout(schedule,180);setTimeout(schedule,650)}},true);document.addEventListener('change',e=>{if(e.target.closest('#tfProfilePhotoInput'))setTimeout(syncPhoto,100)},true);window.addEventListener('focus',schedule,false)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind,{once:true});else bind();
})();