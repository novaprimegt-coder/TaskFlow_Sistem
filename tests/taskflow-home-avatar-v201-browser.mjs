import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
assert.ok(read('t57/runtime-19.txt').includes('201-home-avatar'));
assert.ok(read('index.html').includes('avatar201-v202'));
const critical=JSON.parse(read('t57/runtime-19.txt').match(/const TF_HOME_AVATAR_V202_CSS=("(?:\\.|[^"\\])*");/)[1]);
assert.ok(read('taskflow-visual-v158.css').includes(critical));
const runtime=read('t57/runtime-07.txt');
const legacy=runtime.match(/body\.tf37-home \.top-bar #tfProfileButton\{[^}]+\}/)?.[0];
assert.ok(legacy,'Regla de relleno original ausente');
const css='body{margin:0;--tf37-h:min(1vw,7.6px)}.top-bar{display:grid;box-sizing:border-box;width:100%;padding:10px 12px;gap:8px;grid-template-rows:30px auto}.top-bar-left{display:flex;align-items:center;gap:10px;min-width:0}.app-title{flex:1;min-width:0}.search-container{height:48px}'+legacy+'\n'+['taskflow-profile-v108.css','taskflow-v130110-header-mobile.css','taskflow-visual-v158.css','taskflow-responsive-pc-v176.css'].map(read).join('\n')+'\n'+critical;
const fixture='<!doctype html><style>'+css+'</style><body class="tf37-home tf38-layout"><header class="top-bar"><div class="top-bar-left"><button class="menu-toggle">☰</button><div class="app-title"><span>TaskFlow</span></div><button id="tfProfileButton" class="tf-profile-button has-photo"><img id="tfProfileThumb" alt="Foto" src="data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'120\' height=\'200\'%3E%3Crect width=\'120\' height=\'200\' fill=\'teal\'/%3E%3C/svg%3E"></button></div><div class="search-container">Buscar</div></header></body>';
const html='<!doctype html><body><output id="result">PENDING</output><script>const fixture='+JSON.stringify(fixture).replace(/<\/script/gi,'<\\/script')+'; (async()=>{for(const w of [320,390,768]){const f=document.createElement("iframe");f.style.cssText="width:"+w+"px;height:280px;border:0";document.body.append(f);await new Promise(r=>{f.onload=r;f.srcdoc=fixture});const d=f.contentDocument,win=f.contentWindow,b=d.querySelector("#tfProfileButton"),i=d.querySelector("#tfProfileThumb"),br=b.getBoundingClientRect(),ir=i.getBoundingClientRect(),head=d.querySelector(".top-bar-left").getBoundingClientRect(),search=d.querySelector(".search-container").getBoundingClientRect(),cs=win.getComputedStyle(i);if(br.width<52||br.width>64||Math.abs(br.width-br.height)>1||ir.width<br.width-9||ir.left<br.left||ir.right>br.right+1||Math.abs((ir.left+ir.right)-(br.left+br.right))>2||ir.top<br.top||ir.bottom>br.bottom+1||br.right>head.right+1||br.bottom>search.top+1||cs.objectFit!=="cover"||cs.objectPosition!=="50% 50%")throw Error("Avatar fuera de límites en "+w+"px "+JSON.stringify({button:br.width,image:ir.width,fit:cs.objectFit}));f.remove()}document.getElementById("result").textContent="TF_AVATAR_PASS"})().catch(e=>document.getElementById("result").textContent="FAIL "+e.message);</script>';
const dir=mkdtempSync(join(tmpdir(),'tf-avatar-v201-'));
try{
 const chrome=['google-chrome','chromium','chromium-browser'].find(bin=>spawnSync(bin,['--version'],{encoding:'utf8'}).status===0);
 assert.ok(chrome,'Chrome requerido');
 const path=join(dir,'fixture.html');writeFileSync(path,html);
 const run=spawnSync(chrome,['--headless','--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--window-size=1000,844','--user-data-dir='+join(dir,'chrome'),'--virtual-time-budget=5000','--dump-dom','file://'+path],{encoding:'utf8',timeout:35000,maxBuffer:4*1024*1024});
 assert.equal(run.status,0,run.error?.message||run.stderr);
 assert.equal(run.stdout.match(/<output id="result">([^<]*)<\/output>/)?.[1],'TF_AVATAR_PASS');
 console.log('OK: avatar Home centrado, ampliado, circular y dentro de los límites en 320, 390 y 768 px.');
}finally{rmSync(dir,{recursive:true,force:true})}
