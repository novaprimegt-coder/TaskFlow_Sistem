import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const css=read('taskflow-chromatic-v210.css');
const runtime=read('t57/runtime-24.txt');
assert.ok(runtime.includes("assetUrl('taskflow-chromatic-v210.css')"));
assert.ok(read('taskflow-offline-sw.js').includes('"taskflow-chromatic-v210.css"'));
assert.ok(read('index.html').includes('chromatic210'));
const visualOnly=css.split('/* V211: centrado geométrico')[0];
const clean=visualOnly.replace(/\/\*[\s\S]*?\*\//g,'');
const allowed=new Set(['background','border-color','border-bottom-color','box-shadow','color','--tf210-routine']);
for(const block of clean.matchAll(/\{([^{}]*)\}/g)){
 for(const declaration of block[1].split(';').map(x=>x.trim()).filter(Boolean)){
  assert.ok(allowed.has(declaration.split(':')[0].trim()),'Propiedad fuera de alcance: '+declaration);
 }
}
assert.ok(!clean.includes('v48-discipline-center'),'No alterar V209');
const centerCss=css.split('/* V211: centrado geométrico')[1];
assert.ok(centerCss);
for(const block of centerCss.split('}').filter(x=>x.includes('{'))){const selector=block.slice(0,block.indexOf('{'));assert.ok(/tfResetModalV120|tfDeleteModalV120/.test(selector),'Centrado fuera de alcance');}
const dir=mkdtempSync(join(tmpdir(),'tf-v210-chromatic-'));
try{
 const chrome=['google-chrome','chromium','chromium-browser'].find(b=>spawnSync(b,['--version'],{encoding:'utf8'}).status===0);
 assert.ok(chrome,'Chrome requerido');
 const base=['taskflow-v130108-reference-ui.css','taskflow-visual-v158.css','taskflow-icons-v193.css','taskflow-503020.css','taskflow-v130114-profile-reference.css'].map(read).join('\n');
 const source=read('taskflow-v120.js');
 const markup=name=>{const section=source.slice(source.indexOf('function '+name+'()'));const match=section.match(/o\.innerHTML=`([\s\S]*?)`;/);assert.ok(match,'Markup real '+name);return match[1]};
 const fixture='<!doctype html><meta charset="utf-8"><style>'+base+'\n'+css+'</style><body class="tf37-home tf38-layout"><header class="top-bar"></header><div class="search-container"></div><section class="kpi-grid v27-habit-kpis"><article id="habit" class="kpi-card">Hábitos</article></section><section class="kpi-grid v27-task-kpis"><article id="task" class="kpi-card">Tareas</article></section><section class="dashboard v48-discipline-center"><div class="v48-week-strip"><div id="failed" class="v48-day failed"><span>×</span></div></div></section><div id="windowContainer" class="window-container open"><section id="windowContent" class="tf37-reference tf37-tasks-active"><header id="list" class="window-header-main"></header></section></div><div class="tf503020-overlay"><section id="money" class="tf503020-card">Finanzas</section><section id="wealth" class="tf503020-wealth">Patrimonio</section></div><section id="tfProfileOverlay" class="tf-profile-overlay open"><div class="tf-profile-card" id="profile"></div></section><div id="tfManagerV117"><div class="tf119-row" id="setting"></div></div><div id="tfSoundV1304"><div class="tf1304-row" id="sound"></div></div><section class="policy-page"><span class="policy-overview-icon privacy" id="policy"></span></section><div id="tfResetModalV120" class="tf120-overlay open">'+markup('buildReset')+'</div><div id="tfDeleteModalV120" class="tf120-overlay open tf120-danger">'+markup('buildDelete')+'</div><output id="result">PENDING</output>';
 const scenario=`<script>try{
 const $=id=>document.getElementById(id),color=(id,p)=>getComputedStyle($(id))[p],check=(x,m)=>{if(!x)throw Error(m)};
 check(color('habit','borderTopColor')==='rgb(66, 141, 124)','Hábitos');
 check(color('task','borderTopColor')==='rgb(98, 111, 176)','Tareas');
 check(color('habit','backgroundImage')!==color('task','backgroundImage'),'Paletas diferentes');
 check(color('failed','borderTopColor')==='rgb(217, 83, 105)','Alerta V209 preservada');
 check(color('list','borderTopColor')==='rgb(120, 126, 191)','Cabecera tareas');
 check(color('money','backgroundImage')!==color('wealth','backgroundImage'),'Finanzas');
 check(color('profile','borderTopColor')==='rgb(100, 136, 178)','Perfil');
 check(color('setting','backgroundImage')!==color('sound','backgroundImage'),'Configuración');
 check(color('policy','color')==='rgb(129, 223, 200)','Políticas');
 const reset=$('tfResetModalV120'),del=$('tfDeleteModalV120');
 reset.querySelector('.tf120-card').id='resetCard';del.querySelector('.tf120-card').id='deleteCard';reset.querySelector('.tf120-keep > div:first-child').id='kept';reset.querySelector('.tf120-keep > div:last-child').id='lost';del.querySelector('.tf120-warning').id='warning';
 const center=r=>({x:r.left+r.width/2,y:r.top+r.height/2});
 for(const modal of [reset,del])for(const box of modal.querySelectorAll('.tf120-icon,.tf120-zero-leading,.tf120-cta-icon,.tf120-field-icon,.tf120-field-toggle')){const svg=box.querySelector('svg');if(!svg)continue;const b=center(box.getBoundingClientRect()),s=center(svg.getBoundingClientRect());check(Math.abs(b.x-s.x)<=1&&Math.abs(b.y-s.y)<=1,'Icono descentrado '+box.className)}
 check(color('resetCard','borderTopColor')==='rgb(84, 141, 159)','Reinicio V211');
 check(color('deleteCard','borderTopColor')==='rgb(160, 90, 120)','Eliminación V211');
 check(color('kept','backgroundImage')!==color('lost','backgroundImage'),'Conservar y eliminar diferenciados');
 check(color('warning','borderTopColor')==='rgb(212, 117, 146)','Advertencia');
 check($('tf120DeleteConfirm').disabled&&$('tf120DeletePassword').type==='password','Seguridad intacta');
 const disabledBg=color('tf120DeleteConfirm','backgroundImage');$('tf120DeleteConfirm').disabled=false;
 check(color('tf120DeleteConfirm','backgroundImage')!==disabledBg,'Estado habilitado diferenciado');
 $('result').textContent='TF_CHROMATIC_V210_PASS';
 }catch(e){document.getElementById('result').textContent='FAIL: '+e.message}</script></body>`;
 const file=join(dir,'fixture.html');writeFileSync(file,fixture+scenario);
 for(const viewport of ['360,800','1280,900']){
  const r=spawnSync(chrome,['--headless','--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--disable-background-networking','--window-size='+viewport,'--user-data-dir='+join(dir,'chrome'),'--dump-dom','file://'+file],{encoding:'utf8',timeout:30000,maxBuffer:4*1024*1024});
  assert.equal(r.status,0,r.error?.message||r.stderr);
  const result=r.stdout.match(/<output id="result">([^<]*)<\/output>/)?.[1];
  assert.equal(result,'TF_CHROMATIC_V210_PASS',viewport+': '+result);
 }
 console.log('OK: paleta por módulo, alerta preservada, CSS sin cambios estructurales, móvil y escritorio.');
}finally{rmSync(dir,{recursive:true,force:true})}
