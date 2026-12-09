import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const css=read('taskflow-anime-v212.css');
assert.ok(read('t57/runtime-24.txt').includes("assetUrl('taskflow-anime-v212.css')+'&release=212-polish'"));
assert.ok(read('taskflow-offline-sw.js').includes('"taskflow-anime-v212.css"'));
assert.ok(read('index.html').includes('anime212'));
assert.ok(!/v48-discipline-center|tf120-|tfProfileOverlay|\.side-menu/.test(css));
const layout=JSON.parse(read('t57/runtime-19.txt').match(/const TF_T43_DASHBOARD_REBUILD_CSS=("(?:\\.|[^"\\])*");/)[1]);
const base=['taskflow-v130108-reference-ui.css','taskflow-visual-v158.css','taskflow-icons-v193.css','taskflow-responsive-pc-v176.css','taskflow-chromatic-v210.css'].map(read).join('\n');
const svg='<svg class="tf-ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="8"/></svg>';
const group=(kind,ids)=>'<section class="kpi-grid v27-'+kind+'-kpis" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr))">'+ids.map((id,i)=>'<article class="kpi-card" id="'+id+'"><span class="kpi-icon">'+svg+'</span><strong class="kpi-value">0</strong><small class="kpi-label">'+(i?'COMPLETADOS':'ACTIVOS')+'</small></article>').join('')+'</section>';
const fixture='<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+layout+'\n'+base+'\n'+css+'</style><body class="tf37-home tf38-layout">'+group('habit',['h1','h2'])+group('task',['t1','t2'])+'<section id="statUnifiedStreak" class="v28-streak-card"><span id="streakRankMark" class="v28-streak-orb">'+svg+'</span><div class="v28-streak-main"><span class="v28-streak-eyebrow">RACHA GLOBAL</span><div class="v28-streak-value"><span>0</span><small>días</small></div><p class="v28-streak-note">Mensaje</p></div><div class="v28-streak-best"><span>MEJOR RACHA</span><strong>0</strong></div></section><section class="dashboard v48-discipline-center"><div class="v48-week-strip"><div class="v48-day failed" id="failure"><span>×</span></div></div></section><output id="result">PENDING</output>';
const scenario='<script>try{const $=id=>document.getElementById(id),check=(v,m)=>{if(!v)throw Error(m)},style=(e,p)=>getComputedStyle(e)[p],center=r=>[r.left+r.width/2,r.top+r.height/2];const expected={h1:"rgb(117, 242, 223)",h2:"rgb(117, 242, 223)",t1:"rgb(125, 234, 255)",t2:"rgb(125, 234, 255)"};for(const [id,ink] of Object.entries(expected)){const el=$(id),box=el.querySelector(".kpi-icon"),svg=box.querySelector("svg");check(style(el.querySelector(".kpi-value"),"color")==="rgb(52, 232, 255)",id+" contador");check(style(svg,"color")===ink,id+" icono");const a=center(box.getBoundingClientRect()),b=center(svg.getBoundingClientRect());check(Math.abs(a[0]-b[0])<=1&&Math.abs(a[1]-b[1])<=1,id+" centrado");if(matchMedia("(prefers-reduced-motion: reduce)").matches)check(style(svg,"animationName")==="none",id+" movimiento reducido");else check(style(svg,"animationName")==="tf212Energy",id+" animación");}check(style($("h1"),"backgroundImage")!==style($("t1"),"backgroundImage"),"Paletas");check(style($("h1"),"backgroundImage")===style($("h2"),"backgroundImage"),"Hábitos coherentes");check(style($("t1"),"backgroundImage")===style($("t2"),"backgroundImage"),"Tareas coherentes");check(style($("statUnifiedStreak").querySelector(".v28-streak-value > span"),"color")==="rgb(255, 212, 90)","Racha");check(getComputedStyle($("statUnifiedStreak"),"::after").filter.includes("saturate(0.92)"),"Filtro de arte");check(style($("failure"),"borderTopColor")==="rgb(217, 83, 105)","Alerta preservada");$("result").textContent="TF_ANIME_V212_PASS"}catch(e){document.getElementById("result").textContent="FAIL: "+e.message}</script></body>';
const dir=mkdtempSync(join(tmpdir(),'tf-anime212-'));
try{
 const chrome=['google-chrome','chromium','chromium-browser'].find(b=>spawnSync(b,['--version'],{encoding:'utf8'}).status===0);
 assert.ok(chrome,'Chrome requerido');
 const file=join(dir,'fixture.html');writeFileSync(file,fixture+scenario);
 for(const [viewport,reduced] of [['360,800',false],['1280,900',false],['360,800',true]]){
 const r=spawnSync(chrome,['--headless','--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--disable-background-networking','--window-size='+viewport,...(reduced?['--force-prefers-reduced-motion']:[]),'--user-data-dir='+join(dir,'chrome'),'--dump-dom','file://'+file],{encoding:'utf8',timeout:30000,maxBuffer:4*1024*1024});
 assert.equal(r.status,0,r.error?.message||r.stderr);
 const result=r.stdout.match(/<output id="result">([^<]*)<\/output>/)?.[1];assert.equal(result,'TF_ANIME_V212_PASS',viewport+': '+result);
 }
 console.log('OK: coherencia cromática, iconos centrados, racha filtrada, alerta preservada y movimiento reducido.');
}finally{rmSync(dir,{recursive:true,force:true})}
