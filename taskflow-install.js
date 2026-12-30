/* PWA invitation. The state survives TaskFlow's document.open/write startup. */
(function(){
 'use strict';
 const assetBase=new URL('./',document.currentScript.src);
 const state=window.__tfInstallPwa||(window.__tfInstallPwa={prompt:null,dismissed:false,installed:false,manual:false,interval:0,registered:false});
 const standalone=()=>state.installed||navigator.standalone===true||window.matchMedia('(display-mode: standalone)').matches;
 const agent=navigator.userAgent||'';
 const ios=/iPhone|iPad|iPod/i.test(agent)||(/Macintosh/i.test(agent)&&navigator.maxTouchPoints>1);
 const safari=ios&&/Safari/i.test(agent)&&!/CriOS|FxiOS|EdgiOS|GSA/i.test(agent);
 const chromium=/Chrome\/|Chromium\/|Edg\/|EdgA\/|SamsungBrowser\//i.test(agent)&&!ios&&!/; wv\)|FBAN|FBAV|Instagram|Line\//i.test(agent);
 const supported=()=>Boolean(state.prompt||safari||chromium);
 const manualText=()=>safari?'En Safari, toca Compartir y después «Añadir a pantalla de inicio».':/Android/i.test(agent)?'Abre el menú del navegador (⋮) y selecciona «Instalar aplicación» o «Añadir a pantalla de inicio».':'Abre el menú del navegador y selecciona «Instalar TaskFlow» o «Instalar esta página como aplicación».';
 function hasBlockingScreen(){
  return document.hidden||!document.body||document.readyState==='loading'||!document.querySelector('.wrap')||Boolean(document.querySelector('#tfEntryCover,#tfEntryProgress,#tfPermissionGateT52:not([hidden]),dialog[open],#boot.error,#tfBoot.error'));
 }
 function remove(){document.getElementById('tfInstallCard')?.remove();}
 function render(){
  if(standalone()||state.dismissed){remove();return;}
  if(hasBlockingScreen()||!supported()){const card=document.getElementById('tfInstallCard');if(card)card.hidden=true;return;}
  let card=document.getElementById('tfInstallCard');
  if(!card){
   card=document.createElement('aside');card.id='tfInstallCard';card.setAttribute('aria-label','Instalar TaskFlow');
   card.innerHTML='<button class="tfInstallClose" type="button" aria-label="Cerrar aviso de instalación">×</button><div class="tfInstallIntro"><img alt="" class="tfInstallIcon" width="48" height="48"><div><span class="tfInstallTag">Aplicación web</span><h2 class="tfInstallTitle">Lleva TaskFlow contigo</h2></div></div><p class="tfInstallCopy"></p><button class="tfInstallPrimary" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/></svg><span>Instalar app</span></button>';
   card.querySelector('.tfInstallIcon').src=new URL('assets/pwa/taskflow-192.png',assetBase).href;
   card.querySelector('.tfInstallClose').addEventListener('click',()=>{state.dismissed=true;remove();});
   card.querySelector('.tfInstallPrimary').addEventListener('click',async()=>{
    if(standalone()){remove();return;}
    const prompt=state.prompt;
    if(!prompt){state.manual=true;render();return;}
    state.prompt=null;state.busy=true;render();
    try{
     await prompt.prompt();
     const choice=await prompt.userChoice;
     if(choice?.outcome==='accepted'){state.installed=true;remove();}
     else{state.dismissed=true;remove();}
    }catch(_){state.manual=true;}
    finally{state.busy=false;render();}
   });
   document.body.appendChild(card);
  }
  card.hidden=false;
  card.querySelector('.tfInstallCopy').textContent=state.manual&&!state.prompt?manualText():'Abre TaskFlow directamente desde tu dispositivo, sin la barra del navegador.';
  card.querySelector('.tfInstallPrimary').disabled=Boolean(state.busy);
 }
 function tick(){
  // Register the existing offline worker only after the normal startup/entry ad.
  if(!hasBlockingScreen()&&!state.registered&&'serviceWorker' in navigator&&window.isSecureContext){
   state.registered=true;
   navigator.serviceWorker.register(new URL('taskflow-offline-sw.js',assetBase).href,{scope:assetBase.href}).catch(()=>{});
  }
  render();
 }
 window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();state.prompt=event;state.manual=false;render();});
 window.addEventListener('appinstalled',()=>{state.installed=true;state.prompt=null;remove();});
 window.matchMedia('(display-mode: standalone)').addEventListener?.('change',render);
 document.addEventListener('taskflow:home-visible',tick);
 document.addEventListener('visibilitychange',render);
 clearInterval(state.interval);
 state.interval=setInterval(tick,500);
 tick();
})();
