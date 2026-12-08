import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
assert.ok(read('t57/runtime-19.txt').includes("taskflow-visual-v158.css')+'&ui=200-profile-photo'"));
assert.ok(read('index.html').includes('photo200'));
const chrome=['google-chrome','chromium','chromium-browser'].find(bin=>spawnSync(bin,['--version'],{encoding:'utf8'}).status===0);
assert.ok(chrome,'Chrome requerido');
const dir=mkdtempSync(join(tmpdir(),'tf-photo-v200-'));
try {
 const css=['taskflow-v13051-profile-compact.css','taskflow-v130114-profile-reference.css','taskflow-visual-v158.css','taskflow-profile-editor-v173.css'].map(read).join('\n');
 const html='<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+css+'</style><body><div id="tfProfileOverlay" class="tf-profile-overlay open tf13051-logged-in"><div class="tf-profile-card"><div id="tfProfileUserBox" class="tf-profile-userbox open"><div class="tf-profile-photo-tools" style="box-sizing:border-box"><img class="tf13051-photo-preview" alt="Foto"><div class="tf13051-photo-copy"><strong>Tu foto de perfil</strong><span>JPG, PNG · Máx. 5 MB</span></div><button id="tfProfilePhotoChange">Cambiar foto</button></div></div></div></div><output id="result">PENDING</output><script>const box=document.querySelector(".tf-profile-photo-tools");const pic=box.querySelector("img"),button=box.querySelector("button"),copy=box.querySelector("div");const p=pic.getBoundingClientRect(),b=button.getBoundingClientRect(),c=copy.getBoundingClientRect(),r=box.getBoundingClientRect();const size=p.width===64&&p.height===64;const layout=p.right<=c.left+1&&b.right<=r.right+1&&b.bottom<=r.bottom+1&&r.right<=innerWidth+1;pic.hidden=true;const hidden=getComputedStyle(pic).display==="none";const fallback=getComputedStyle(box,"::before").width==="64px";document.getElementById("result").textContent=size&&layout&&hidden&&fallback?"TF_PHOTO_PASS":"FAIL "+JSON.stringify({size,layout,hidden,fallback,p:p.width,b:b.right,r:r.right,viewport:innerWidth});</script></body>';
 const path=join(dir,'fixture.html');writeFileSync(path,html);
 for(const width of [320,390,768]){
  const run=spawnSync(chrome,['--headless','--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--force-device-scale-factor=1','--window-size='+width+',844','--user-data-dir='+join(dir,'chrome-'+width),'--virtual-time-budget=1500','--dump-dom','file://'+path],{encoding:'utf8',timeout:30000,maxBuffer:4*1024*1024});
  assert.equal(run.status,0,run.error?.message||run.stderr);
  assert.equal(run.stdout.match(/<output id="result">([^<]*)<\/output>/)?.[1],'TF_PHOTO_PASS','Foto y tarjeta '+width+' px');
 }
 console.log('OK: foto 64 x 64, tarjeta responsive, botón accesible y marcador sin foto.');
}finally{rmSync(dir,{recursive:true,force:true})}
