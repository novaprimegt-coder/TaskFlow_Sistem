import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const read=(p)=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const manifest=JSON.parse(read('manifest.webmanifest'));
assert.equal(manifest.display,'standalone');assert.equal(manifest.start_url,'./');assert.equal(manifest.scope,'./');
for(const i of manifest.icons){const b=readFileSync(new URL('../'+i.src,import.meta.url));const [w,h]=i.sizes.split('x').map(Number);assert.equal(b.readUInt32BE(16),w);assert.equal(b.readUInt32BE(20),h);}
const loader=read('index.html'),runtime=read('t57/runtime-24.txt'),sw=read('taskflow-offline-sw.js');
assert.match(loader,/<link rel="manifest" href=".\/manifest.webmanifest">/);
assert.ok(loader.includes('const pin=window.__tfPwaHead+cover'));
assert.ok(runtime.includes("headExtras:(window.__tfPwaHead||'')+(window.__tfEntryCover||'')"));
assert.ok(loader.includes('live-pwa1'));
for(const asset of ['manifest.webmanifest','taskflow-install.js','taskflow-install.css','assets/pwa/taskflow-192.png','assets/pwa/taskflow-512.png'])assert.ok(sw.includes(JSON.stringify(asset)));
assert.ok(sw.includes("request.headers.has('Authorization')")&&sw.includes('publicCacheable'));
const js=read('taskflow-install.js');
function testEnv({ua='Mozilla/5.0 Chrome/128.0',standalone=false,blocked=false}={}){
 let card,interval,registers=0,prevented=0;const events={},docEvents={};
 const node=()=>({listeners:{},textContent:'',disabled:false,addEventListener(k,f){this.listeners[k]=f}});
 function buildCard(){const children=Object.fromEntries(['.tfInstallClose','.tfInstallIcon','.tfInstallPrimary','.tfInstallCopy'].map(k=>[k,node()]));return {id:'',hidden:false,children,setAttribute(){},querySelector:k=>children[k],remove(){card=null}}}
 const document={currentScript:{src:'https://novaprimegt-coder.github.io/TaskFlow_Sistem/taskflow-install.js?v=1'},hidden:false,body:{appendChild(n){card=n}},readyState:'complete',querySelector(s){return s==='.wrap'?{}:blocked?{}:null},getElementById(){return card},createElement:buildCard,addEventListener(k,f){docEvents[k]=f}};
 const window={isSecureContext:true,addEventListener(k,f){events[k]=f},matchMedia:()=>({matches:standalone,addEventListener(){}})};
 const navigator={userAgent:ua,serviceWorker:{register(url,o){assert.equal(new URL(url).pathname,'/TaskFlow_Sistem/taskflow-offline-sw.js');assert.ok(o.scope.endsWith('/TaskFlow_Sistem/'));registers++;return Promise.resolve()}},standalone};
 const ctx={window,document,navigator,URL,clearInterval(){},setInterval(f){interval=f;return 1}};
 const run=()=>vm.runInNewContext(js,ctx);run();
 return {get card(){return card},get registers(){return registers},show(){blocked=false;interval()},block(){blocked=true;interval()},event(outcome='accepted',prompt=async()=>{}){events.beforeinstallprompt({preventDefault(){prevented++},prompt,userChoice:Promise.resolve({outcome})});assert.ok(prevented)},installed(){events.appinstalled()},rewrite(){card=null;run()},click(){return card.children['.tfInstallPrimary'].listeners.click()},close(){card.children['.tfInstallClose'].listeners.click()},text(){return card.children['.tfInstallCopy'].textContent}};
}
const blocked=testEnv({blocked:true});assert.equal(blocked.card,undefined);assert.equal(blocked.registers,0);blocked.event();assert.equal(blocked.card,undefined);blocked.show();assert.ok(blocked.card);assert.equal(blocked.registers,1);blocked.block();assert.ok(blocked.card.hidden);blocked.show();assert.equal(blocked.card.hidden,false);
let promptCount=0;blocked.event('accepted',async()=>{promptCount++});blocked.rewrite();await blocked.click();assert.equal(promptCount,1);assert.equal(blocked.card,null);assert.equal(blocked.registers,1);
const ios=testEnv({ua:'Mozilla/5.0 iPhone Safari/605.1'});assert.ok(ios.card);await ios.click();assert.match(ios.text(),/Compartir/);
const unsupported=testEnv({ua:'Mozilla Firefox/130.0'});assert.equal(unsupported.card,undefined);
const installed=testEnv({standalone:true});assert.equal(installed.card,undefined);
const dismissed=testEnv();dismissed.close();dismissed.rewrite();assert.equal(dismissed.card,null);
const denied=testEnv();denied.event('dismissed');await denied.click();assert.equal(denied.card,null);
const fallback=testEnv();fallback.event('accepted',async()=>{throw Error('expired')});await fallback.click();assert.match(fallback.text(),/menú/);
const manual=testEnv();manual.installed();assert.equal(manual.card,null);
console.log('TaskFlow PWA: manifest, icon dimensions, two loader stages, worker security, install event, app installed, iOS fallback, dismissal and ad/permission gate all passed.');
