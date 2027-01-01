/* TaskFlow · Bienvenida Año Nuevo 2027. Solo presentación, sin datos de cuenta. */
(function(){
'use strict';
const START=Date.parse('2027-01-01T06:00:00Z'), END=Date.parse('2027-01-08T06:00:00Z');
const NOTICE_END=START+86400000, id='tfNewYear2027', seenKey='taskflow_newyear_2027_seen', noticeKey='taskflow_newyear_2027_notice';
const base=new URL('./',document.currentScript.src);
const state=window.__tfNewYear2027||(window.__tfNewYear2027={dismissed:false,notified:false,sending:false,timer:0});
clearTimeout(state.timer);
const generation=state.generation=(state.generation||0)+1;
function get(key){try{return localStorage.getItem(key)==='1'}catch(_){return false}}
function set(key){try{localStorage.setItem(key,'1')}catch(_){}}
const css=`
#tfNewYear2027{position:fixed;z-index:2147483000;inset:0;display:grid;place-items:center;padding:max(16px,env(safe-area-inset-top)) max(16px,env(safe-area-inset-right)) max(16px,env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left));background:#020616c9;backdrop-filter:blur(10px);font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#f5f8ff;overflow:auto;overscroll-behavior:contain}
#tfNewYear2027 *{box-sizing:border-box}
#tfNewYear2027 .ny-card{position:relative;isolation:isolate;width:min(100%,600px);max-height:100%;overflow:auto;border-radius:28px;border:1px solid #86baff70;box-shadow:0 32px 100px #000b,0 0 60px #4177ff25;background:radial-gradient(ellipse at 50% 12%,#233f79 0%,#101a3c 36%,#070d24 78%);text-align:center;padding:17px clamp(18px,5vw,46px) 30px;animation:tfNewYearEnter .6s cubic-bezier(.16,1,.3,1) both;scrollbar-width:thin}
#tfNewYear2027 .ny-close{position:absolute;right:14px;top:14px;z-index:4;width:46px;height:46px;border:1px solid #b0c7ff66;border-radius:50%;background:#09142cdb;color:#eaf3ff;display:grid;place-items:center;padding:0;font-size:29px;line-height:1;font-weight:300;cursor:pointer}
#tfNewYear2027 button:focus-visible{outline:3px solid #f6d18a;outline-offset:4px}
#tfNewYear2027 .ny-brand{position:relative;z-index:3;display:inline-flex;gap:7px;align-items:center;justify-content:center;letter-spacing:.15em;color:#d8eaff;font-size:clamp(9px,2.5vw,11px);font-weight:800;text-transform:uppercase;margin:12px 45px 2px}
#tfNewYear2027 .ny-brand::before{content:"";width:8px;height:8px;border-radius:50%;background:#68e7ff;box-shadow:0 0 15px #68e7ff}
#tfNewYear2027 .ny-illustration{display:block;width:min(100%,460px);margin:-5px auto -10px;height:auto;overflow:visible}
#tfNewYear2027 .ny-orbit{transform-origin:200px 105px;animation:tfNYOrbit 19s linear infinite}
#tfNewYear2027 .ny-rocket{transform-origin:200px 103px;animation:tfNYFloat 3s ease-in-out infinite}
#tfNewYear2027 .ny-burst{transform-box:fill-box;transform-origin:center;animation:tfNYBurst 3.6s ease-in-out infinite}
#tfNewYear2027 .ny-burst:nth-of-type(2){animation-delay:-1.4s}
#tfNewYear2027 .ny-particle{position:absolute;top:-12%;width:4px;height:11px;border-radius:2px;background:var(--c);left:var(--x);opacity:0;animation:tfNYConfetti 5s linear var(--d) 2;pointer-events:none;z-index:-1}
#tfNewYear2027 .ny-year{margin:-9px 0 0;font-size:clamp(65px,17vw,124px);line-height:.95;letter-spacing:-.065em;font-weight:950;color:#e8f3ff;text-shadow:0 0 32px #4fb6ff39;background:linear-gradient(180deg,#fff 0%,#d8f2ff 30%,#9cc7ff 65%,#f6ca82 100%);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent}
#tfNewYear2027 h2{font-size:clamp(22px,5vw,34px);line-height:1.15;margin:16px 0 12px;letter-spacing:-.035em;color:#fff;font-weight:820}
#tfNewYear2027 p{font-size:clamp(14px,3.6vw,17px);line-height:1.6;color:#d4e1f7;margin:0 auto;max-width:420px}
#tfNewYear2027 .ny-rule{width:96px;height:1px;margin:21px auto;background:linear-gradient(90deg,transparent,#f6d18a,transparent)}
#tfNewYear2027 .ny-kicker{font-size:11px;font-weight:800;letter-spacing:.18em;color:#ffdc98;text-transform:uppercase}
@keyframes tfNewYearEnter{from{opacity:0;transform:translateY(14px) scale(.96)}to{opacity:1;transform:none}}
@keyframes tfNYOrbit{to{transform:rotate(360deg)}}
@keyframes tfNYFloat{50%{transform:translateY(-7px)}}
@keyframes tfNYBurst{0%,100%{opacity:.65;transform:scale(.87)}50%{opacity:1;transform:scale(1.03)}}
@keyframes tfNYConfetti{10%{opacity:.83}90%{opacity:.65}100%{opacity:0;transform:translate(26px,690px) rotate(260deg)}}
@media(max-height:550px){#tfNewYear2027 .ny-illustration{width:220px}#tfNewYear2027 .ny-year{font-size:65px}#tfNewYear2027 .ny-card{padding-bottom:18px}}
@media(prefers-reduced-motion:reduce){#tfNewYear2027 *,#tfNewYear2027 .ny-card{animation:none!important}#tfNewYear2027 .ny-particle{display:none}}
`;
const art=`<svg class="ny-illustration" viewBox="0 0 400 210" role="img" aria-label="Cohete que despega entre estrellas y fuegos artificiales">
<defs><radialGradient id="nyGlow27"><stop stop-color="#49b8ff" stop-opacity=".4"/><stop offset="1" stop-color="#49b8ff" stop-opacity="0"/></radialGradient><linearGradient id="nyRocket27" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f1fbff"/><stop offset=".55" stop-color="#82caff"/><stop offset="1" stop-color="#546dcb"/></linearGradient><linearGradient id="nyFlame27" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff8c6"/><stop offset=".4" stop-color="#ffc879"/><stop offset="1" stop-color="#5aceff" stop-opacity="0"/></linearGradient></defs>
<ellipse cx="200" cy="106" rx="119" ry="103" fill="url(#nyGlow27)"/>
<g fill="none" stroke-width="1.2" opacity=".65"><ellipse cx="200" cy="105" rx="100" ry="82" stroke="#8dc8ff" stroke-dasharray="3 11"/><ellipse cx="200" cy="105" rx="124" ry="61" transform="rotate(-25 200 105)" stroke="#8acfff" opacity=".5"/></g>
<g class="ny-orbit"><circle cx="200" cy="23" r="3.6" fill="#fff5cb"/><circle cx="200" cy="187" r="3" fill="#8cf1ff"/><circle cx="100" cy="105" r="2" fill="#e6eaff"/></g>
<g stroke-linecap="round" fill="none" stroke-width="2.5"><g class="ny-burst" stroke="#f6d28e"><path d="M67 31v-14m0 31v14M49 39H34m50 0h15M55 28l-10-10m33 33 10 10M55 50 45 60m33-32 10-10"/><circle cx="67" cy="39" r="3" fill="#ffe4a0" stroke="none"/></g><g class="ny-burst" stroke="#74deff"><path d="M330 70V53m0 34v17m-17-26h-17m51 0h17m-46-12-12-12m36 36 12 12m-36-12-12 12m36-36 12-12"/><circle cx="330" cy="78" r="3" fill="#b6f1ff" stroke="none"/></g></g>
<g fill="#c9edff"><path d="m112 74 3-8 3 8 8 3-8 3-3 8-3-8-8-3z"/><path d="m280 30 2-6 2 6 6 2-6 2-2 6-2-6-6-2z"/><circle cx="29" cy="100" r="2"/><circle cx="314" cy="145" r="2"/><circle cx="93" cy="132" r="2"/></g>
<g class="ny-rocket"><path d="M185 139Q177 165 200 201Q223 165 215 139Z" fill="url(#nyFlame27)"/><path d="M174 110 156 138l4 15 25-18m41-25 18 28-4 15-25-18" fill="#6b80dd" stroke="#badeff" stroke-width="1.4"/><path d="M200 25C177 43 169 76 176 113L185 139H215L224 113C231 76 223 43 200 25Z" fill="url(#nyRocket27)" stroke="#e7f8ff" stroke-width="1.3"/><path d="M200 25Q185 39 180 55H220Q213 37 200 25" fill="#e0a864"/><circle cx="200" cy="88" r="15" fill="#101e48" stroke="#c4f4ff" stroke-width="3"/><circle cx="200" cy="88" r="9" fill="#55caff"/><path d="M191 138h18l-2 9h-14z" fill="#a2b3db"/></g>
</svg>`;
function blockers(ignoreHidden=false){return (!ignoreHidden&&document.hidden)||!document.body||document.readyState==='loading'||!document.querySelector('.wrap')||Boolean(document.querySelector('#tfEntryCover,#tfEntryProgress,#tfPermissionGateT52:not([hidden]),#tfEntryAdV56.open,#tfInteractionAdV57.open,#tfPayPalNoAdsModal:not([hidden]),dialog[open],#boot.error,#tfBoot.error,#windowContainer.open,#sideMenu.open'))}
let previousFocus=null;
function remove(){const el=document.getElementById(id);if(!el)return;const restore=el.contains(document.activeElement);el.remove();if(restore&&previousFocus?.isConnected)previousFocus.focus();previousFocus=null;}
function dismiss(){state.dismissed=true;set(seenKey);remove();}
function render(){
 if(document.getElementById(id))return;
 if(!document.getElementById('tfNY2027Styles')){const style=document.createElement('style');style.id='tfNY2027Styles';style.textContent=css;document.head.append(style)}
 previousFocus=document.activeElement;
 const el=document.createElement('section');el.id=id;el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-labelledby','tfNY2027Title');el.setAttribute('aria-describedby','tfNY2027Copy');
 el.innerHTML='<div class="ny-card"><button class="ny-close" type="button" aria-label="Cerrar bienvenida">×</button><div class="ny-brand">TaskFlow · Nuevo capítulo</div>'+art+'<div class="ny-year" aria-label="2027">2027</div><h2 id="tfNY2027Title">¡Feliz Año Nuevo!</h2><p id="tfNY2027Copy">Un año para convertir tus metas en logros. Que cada pequeño paso te acerque a la vida que estás construyendo.</p><div class="ny-rule"></div><div class="ny-kicker">Organiza · Avanza · Cumple</div></div>';
 const card=el.firstElementChild,close=el.querySelector('button');
 for(let i=0;i<22;i++){const p=document.createElement('i');p.className='ny-particle';p.setAttribute('aria-hidden','true');p.style.setProperty('--x',(i*43%100)+'%');p.style.setProperty('--d',-(i%10)*.46+'s');p.style.setProperty('--c',['#78ddff','#f6d18a','#b2a5fe','#fff'][i%4]);card.append(p);}
 close.addEventListener('click',dismiss);el.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();dismiss()}else if(e.key==='Tab'){e.preventDefault();close.focus()}});
 document.body.appendChild(el);close.focus({preventScroll:true});
}
const optId='tfNY2027OptIn',optKey='taskflow_newyear_2027_opt_dismissed';
function removeOpt(){document.getElementById(optId)?.remove()}
function updateOpt(){
 if(blockers()||!('Notification' in window)||Notification.permission!=='default'||state.optDismissed||get(optKey)||!('serviceWorker' in navigator)||typeof Notification.requestPermission!=='function'){removeOpt();return}
 if(document.getElementById(optId))return;
 if(!document.getElementById('tfNY2027OptStyle')){const style=document.createElement('style');style.id='tfNY2027OptStyle';style.textContent=`
#tfNY2027OptIn{position:fixed;z-index:2147480000;top:calc(76px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);width:min(calc(100% - 26px),360px);display:grid;grid-template-columns:34px 1fr 30px;gap:10px;align-items:center;padding:12px;border:1px solid #8bcaff55;border-radius:18px;background:linear-gradient(140deg,#112346,#08172d);box-shadow:0 8px 32px #0008;color:#f8faff;font:13px/1.4 system-ui,sans-serif}
#tfNY2027OptIn *{box-sizing:border-box}
#tfNY2027OptIn .ny-bell{display:grid;place-items:center;width:34px;height:34px;border-radius:12px;background:#e8c77520;color:#ffd991}
#tfNY2027OptIn .ny-bell svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.8}
#tfNY2027OptIn strong{font-size:13px;color:#fff;display:block}
#tfNY2027OptIn small{display:block;font-size:11px;color:#b9cbe7;margin:2px 0 7px}
#tfNY2027OptIn button{cursor:pointer;font:700 12px system-ui,sans-serif;min-height:38px;border:1px solid #87bde5;border-radius:10px;background:#1a4164;color:#effbff;padding:5px 12px}
#tfNY2027OptIn button:focus-visible{outline:3px solid #ffe29e;outline-offset:2px}
#tfNY2027OptIn button.ny-opt-close{font-size:22px;padding:0;min-width:30px;align-self:start;background:transparent;border:none;color:#d2e6ff}
`;document.head.append(style)}
 const el=document.createElement('aside');el.id=optId;el.setAttribute('aria-label','Aviso de Año Nuevo');
 el.innerHTML='<span class="ny-bell" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M18 8a6 6 0 0 0-12 0c0 7-2 8-2 8h16s-2-1-2-8M9 20h6"/></svg></span><div><strong>¡Recibe el aviso de Año Nuevo!</strong><small>A medianoche, con TaskFlow abierto.</small><button type="button" class="ny-opt-enable">Activar aviso</button></div><button type="button" class="ny-opt-close" aria-label="Cerrar invitación">×</button>';
 el.querySelector('.ny-opt-close').addEventListener('click',()=>{state.optDismissed=true;set(optKey);removeOpt()});
 el.querySelector('.ny-opt-enable').addEventListener('click',async()=>{
  // La solicitud del navegador solo se realiza como respuesta directa a este clic.
  if(Notification.permission!=='default'||state.optRequesting)return;
  state.optRequesting=true;
  try{await Notification.requestPermission()}catch(_){/* no forzar permiso ni repetir */}
  finally{state.optRequesting=false;state.optDismissed=true;set(optKey);removeOpt();tick()}
 });
 document.body.appendChild(el);
}
async function nativeNotice(now){
 if(now>=NOTICE_END||state.notified||state.sending||get(noticeKey)||!('Notification' in window)||Notification.permission!=='granted'||!('serviceWorker' in navigator))return;
 state.sending=true;
 try{const registration=await navigator.serviceWorker.getRegistration(base.href);if(!registration?.active)return;
 await registration.showNotification('¡Feliz 2027! · TaskFlow',{body:'Un nuevo capítulo para tus metas. Organiza, avanza y cumple.',icon:new URL('assets/pwa/taskflow-192.png',base).href,tag:'taskflow-newyear-2027',silent:true,renotify:false});
 state.notified=true;set(noticeKey);
 }catch(_){/* Sin permiso efectivo o soporte: el aviso interno sigue disponible. */}finally{state.sending=false}
}
function tick(){
 if(generation!==state.generation)return;
 clearTimeout(state.timer);
 const now=Date.now();
 if(now<START){remove();updateOpt();state.timer=setTimeout(tick,Math.min(START-now,1000));return;}
 removeOpt();
 if(now>=END){remove();return;}
 if(!blockers(true))void nativeNotice(now);
 if(state.dismissed||get(seenKey)||blockers())remove();else render();
 state.timer=setTimeout(tick,500);
}
document.addEventListener('visibilitychange',tick);
document.addEventListener('taskflow:home-visible',tick);
window.addEventListener('focus',tick);
tick();
})();
