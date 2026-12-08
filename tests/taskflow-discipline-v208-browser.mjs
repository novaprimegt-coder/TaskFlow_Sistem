import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const css=read('taskflow-visual-v158.css');
const start=css.indexOf('/* V208: paleta de disciplina');
assert.ok(start>=0);
const rules=css.slice(start);
const layout=JSON.parse(read('t57/runtime-19.txt').match(/const TF_T43_DASHBOARD_REBUILD_CSS=("(?:\\.|[^"\\])*");/)[1]);
assert.ok(layout.includes('.v48-analysis-grid article .v48-analysis-icon'));
assert.ok(!rules.split('\n').filter(l=>l.startsWith('html body')).some(l=>!l.includes('.dashboard.v48-discipline-center')));
const dir=mkdtempSync(join(tmpdir(),'tf-v208-discipline-'));
try{
 const chrome=['google-chrome','chromium','chromium-browser'].find(b=>spawnSync(b,['--version'],{encoding:'utf8'}).status===0);
 assert.ok(chrome,'Chrome requerido');
 const svg='<svg class="tf-ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="8"/></svg>';
 const days=['unknown','today','perfect','failed'].map(k=>'<div class="v48-day '+k+'" id="'+k+'"><b>X</b><span>'+svg+'</span><small>01/12</small></div>').join('');
 const metrics=['good','bad','history'].map(k=>'<article id="'+k+'"><span class="v48-analysis-icon '+k+'">'+svg+'</span><strong>0</strong><small>Indicador</small></article>').join('');
 const fixture='<!doctype html><meta charset="utf-8"><style>'+read('taskflow-v130108-reference-ui.css')+layout+'\n'+css+read('taskflow-icons-v193.css')+'</style><body class="tf37-home tf38-layout"><section class="dashboard v48-discipline-center"><section class="v48-week-card"><div class="v48-week-strip">'+days+'</div></section><div class="v48-analysis-grid">'+metrics+'</div><section class="v79-recovery-card"><div id="recovery" class="v79-recovery-state clean"><span class="v79-recovery-orb">'+svg+'</span><div><small>ESTADO</small><strong>Sistema limpio</strong><p>Mensaje</p></div><b>ESTABLE</b></div></section></section><div id="outside" class="v48-day failed"><span>'+svg+'</span></div><output id="result">PENDING</output>';
 const scenario=`<script>
 try{
 const $=id=>document.getElementById(id),style=(el,p)=>getComputedStyle(el)[p],check=(v,m)=>{if(!v)throw Error(m)};
 const expected={unknown:'rgb(154, 173, 198)',today:'rgb(89, 235, 250)',perfect:'rgb(114, 244, 175)',failed:'rgb(255, 125, 142)'};
 for(const [key,color] of Object.entries(expected)){check(style($(key).querySelector('svg'),'color')===color,key+' icono');check(style($(key).querySelector('small'),'color')===color,key+' fecha')}
 check(style($('failed'),'borderTopColor')==='rgb(217, 83, 105)','Borde rojo');
 check(new Set(Object.keys(expected).map(k=>style($(k),'backgroundImage'))).size===4,'Fondos de días no diferenciados');
 const metricColors={good:'rgb(114, 244, 175)',bad:'rgb(255, 135, 153)',history:'rgb(255, 209, 124)'};
 for(const [key,color] of Object.entries(metricColors)){check(style($(key).querySelector('strong'),'color')===color,key+' contador');check(style($(key).querySelector('svg'),'color')===color,key+' icono')}
 const center=r=>({x:r.left+r.width/2,y:r.top+r.height/2});
 const near=(a,b)=>Math.abs(a-b)<=1;
 const icons=['good','bad','history'].map(k=>{const card=$(k),box=card.querySelector('.v48-analysis-icon'),svg=box.querySelector('svg');const c=center(card.getBoundingClientRect()),b=center(box.getBoundingClientRect()),s=center(svg.getBoundingClientRect());check(near(c.x,b.x),k+' contenedor centrado en tarjeta');check(near(b.x,s.x)&&near(b.y,s.y),k+' dibujo centrado dentro del contenedor');return b});
 check(icons.every(b=>near(b.y,icons[0].y)),'Iconos no alineados a la misma altura');
 $('today').className='v48-day failed';check(style($('today').querySelector('svg'),'color')===expected.failed,'Cambio automático de estado');
 check(style($('recovery').querySelector('b'),'color')===expected.perfect,'Estado estable');
 $('recovery').className='v79-recovery-state alert';check(style($('recovery').querySelector('b'),'color')===expected.failed,'Centro de corrección en rojo');
 check(style($('outside').querySelector('svg'),'color')!==expected.failed,'Color fuera de alcance');
 $('result').textContent='TF_DISCIPLINE_V208_PASS';
 }catch(e){document.getElementById('result').textContent='FAIL: '+e.message}
 </script></body>`;
 const file=join(dir,'fixture.html');writeFileSync(file,fixture+scenario);
 for(const viewport of ['360,800','800,900']){
 const run=spawnSync(chrome,['--headless','--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--disable-background-networking','--window-size='+viewport,'--user-data-dir='+join(dir,'chrome'),'--dump-dom','file://'+file],{encoding:'utf8',timeout:30000,maxBuffer:4*1024*1024});
 assert.equal(run.status,0,run.error?.message||run.stderr);
 const result=run.stdout.match(/<output id="result">([^<]*)<\/output>/)?.[1];
 assert.equal(result,'TF_DISCIPLINE_V208_PASS',viewport+': '+result);
 }
 console.log('OK: colores por estado, indicadores, transición a fallo, recuperación y alcance CSS.');
}finally{rmSync(dir,{recursive:true,force:true})}
