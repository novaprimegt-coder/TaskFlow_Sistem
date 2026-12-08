import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';

const dir=mkdtempSync(join(tmpdir(),'taskflow-v199-browser-'));
try{
 const chrome=['google-chrome','chromium','chromium-browser'].find(bin=>spawnSync(bin,['--version'],{encoding:'utf8'}).status===0);
 assert.ok(chrome,'Se requiere Chrome o Chromium para probar el DOM real');
 const source=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8').replace(/<\/script/gi,'<\\/script');
 const setup=`
 let release,firstRead=true,serverAge=null;
 const errors=[];
 window.addEventListener('error',e=>errors.push(e.message));
 window.addEventListener('unhandledrejection',e=>errors.push(String(e.reason)));
 const uid='browserFixture';
 localStorage.setItem('taskflow_pending_age_v198_'+uid,JSON.stringify({age:21,createdAt:Date.now()}));
 window.TaskFlowFirebase={getUser:()=>({uid,displayName:'Prueba',email:'fixture@example.invalid'}),getIdToken:async()=>'fixture-token',closeProfile(){}};
 window.fetch=async(url,opt)=>{
  if(String(url).includes('/taskflow-ads-audience/'))return new Response(JSON.stringify({adultEligible:true,activityConsent:false,areaConsent:false}));
  if(String(url).endsWith('/set')){serverAge=JSON.parse(opt.body).age;return new Response(JSON.stringify({ok:true,age:serverAge}))}
  if(firstRead){firstRead=false;await new Promise(resolve=>{release=resolve})}
  return new Response(JSON.stringify({age:serverAge,consentSaved:false}));
 };
 `;
 const scenario=`
 const wait=async test=>{for(let i=0;i<200;i++){if(test())return;await new Promise(r=>setTimeout(r,25))}throw Error('Tiempo de espera en escenario')};
 const check=(condition,message)=>{if(!condition)throw Error(message)};
 (async()=>{
  await wait(()=>release&&document.getElementById('tfpeEditAge')&&document.getElementById('tfAudienceV178'));
  const panel=document.getElementById('tfAudienceV178'),action=document.getElementById('signout-row');
  const privacy=document.getElementById('tfPrivacyDialogV202'),trigger=document.getElementById('tfPrivacyOpenV202');
  check(!document.getElementById('tfProfileUserBox').contains(panel)&&panel.parentNode===privacy,'Panel de analítica sigue en perfil');
  check(!privacy.open&&trigger.nextElementSibling===action,'Privacidad no está separada');
  trigger.click();check(privacy.open,'No abre privacidad');
  check(!document.getElementById('tfAudActive').checked&&!document.getElementById('tfAudArea').checked,'Consentimiento activado por defecto');
  document.getElementById('tfPrivacyCloseV202').click();check(!privacy.open,'No cierra privacidad');
  document.getElementById('tfpeEditAge').click();
  const overlay=document.getElementById('tfAgeOverlay'),input=document.getElementById('tfAgeValue');
  check(!overlay.hidden&&input.value==='21','El botón Editar no abre la edad pendiente');
  input.value='22';input.dispatchEvent(new Event('input',{bubbles:true}));
  document.getElementById('tfAgeConfirm').click();
  release();
  await wait(()=>overlay.hidden&&window.TaskFlowAgeV172.getVerifiedAge()===22);
  check(serverAge===22&&!window.TaskFlowAgeV172.isAgePending(),'Edad no confirmada');
  check(!localStorage.getItem('taskflow_pending_age_v198_'+uid),'Pendiente no eliminado');
  check(document.getElementById('tfProfileAgeValue').textContent==='22 años','Perfil no actualizado');
  check(errors.length===0,'Errores de navegador: '+errors.join('; '));
  document.getElementById('result').textContent='TF_V199_BROWSER_PASS';
 })().catch(error=>{document.getElementById('result').textContent='FAIL: '+error.message});
 `;
 const html='<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body><div id="tfProfileUserBox" class="open"><div class="tf-profile-userrow"><span>Nombre</span><strong id="tfProfileUserName">Prueba</strong></div><div class="tf-profile-userrow"><span>Correo</span><strong id="tfProfileUserEmail">fixture@example.invalid</strong></div><div class="tf-profile-photo-tools"></div><div id="signout-row"><button id="tfProfileSignOut">Cerrar sesión</button></div></div><div id="tfProfileMessage"></div><output id="result">PENDING</output><script>'+setup+'</script><script>'+source('taskflow-age-v172.js')+'</script><script>'+source('taskflow-profile-editor-v173.js')+'</script><script>'+source('taskflow-ads-audience-v178.js')+'</script><script>'+scenario+'</script></body>';
 const path=join(dir,'fixture.html');writeFileSync(path,html);
 const run=spawnSync(chrome,['--headless','--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--disable-background-networking','--window-size=390,844','--user-data-dir='+join(dir,'chrome'),'--virtual-time-budget=12000','--dump-dom','file://'+path],{encoding:'utf8',timeout:35000,maxBuffer:4*1024*1024});
 assert.equal(run.status,0,run.error?.message||run.stderr);
 const result=run.stdout.match(/<output id="result">([^<]*)<\/output>/)?.[1];
 assert.equal(result,'TF_V199_BROWSER_PASS',result||'Resultado no encontrado');
 console.log('OK: navegador real, panel anidado, botón Editar, sincronización y actualización del perfil.');
}finally{rmSync(dir,{recursive:true,force:true})}
