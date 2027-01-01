const vm=require('node:vm'),assert=require('node:assert/strict');
const code=require('node:fs').readFileSync(require('node:path').join(__dirname,'../taskflow-newyear-2027.js'),'utf8');
(async()=>{
let now=Date.parse('2027-01-01T05:59:59.999Z'), blocked=false,shown=0,notif=0,timer,delay,focus=0;
const map=new Map(),data=new Map();
function element(tag){return {tag,id:'',style:{setProperty(){}},setAttribute(){},append(x){if(x.id)map.set(x.id,x)},appendChild(x){this.append(x)},querySelector(){return this.button},firstElementChild:{append(){}},button:{focus(){focus++},addEventListener(type,fn){this[type]=fn}},addEventListener(type,fn){this[type]=fn},contains(){return false},remove(){map.delete(this.id)}}}
const doc={currentScript:{src:'https://example.test/TaskFlow_Sistem/taskflow-newyear-2027.js'},readyState:'complete',hidden:false,body:element('body'),head:element('head'),querySelector(s){return s==='.wrap'?{}:blocked?{}:null},getElementById(id){return map.get(id)||null},createElement(tag){return element(tag)},addEventListener(){}};
const app={addEventListener(){},Notification:{permission:'granted'}};
const ctx={window:app,document:doc,Date:class extends Date{static now(){return now}},URL,Notification:app.Notification,navigator:{serviceWorker:{getRegistration:async()=>({active:true,showNotification:async()=>{notif++}})}},localStorage:{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)},clearTimeout(){},setTimeout(fn,ms){timer=fn;delay=ms;return 1}};
vm.runInNewContext(code,ctx);assert.equal(delay,1);assert.equal(map.has('tfNewYear2027'),false);assert.equal(notif,0);
now++;blocked=true;timer();assert.equal(map.has('tfNewYear2027'),false);blocked=false;timer();await new Promise(setImmediate);assert.equal(map.has('tfNewYear2027'),true);assert.equal(notif,1);assert.equal(focus,1);
const e=map.get('tfNewYear2027');assert.match(e.innerHTML,/Feliz Año Nuevo/);e.button.click();assert.equal(map.has('tfNewYear2027'),false);timer();await new Promise(setImmediate);assert.equal(notif,1);assert.equal(map.has('tfNewYear2027'),false);
vm.runInNewContext(code,ctx);assert.equal(map.has('tfNewYear2027'),false);
data.clear();app.__tfNewYear2027.dismissed=false;now=Date.parse('2027-01-08T06:00:00Z');timer();assert.equal(map.has('tfNewYear2027'),false);
console.log('PASS exact midnight, blocks, notification, close, persistence, end');
})().catch(e=>{console.error(e);process.exitCode=1});