import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const js=read('taskflow-registration-v203.js');
function harness(){
 let uid='a',age=16,body={uid:'a',minor:true,sungAllowed:false,guardianApproved:false};
 const fields={tf203Age:{value:'16'},tf203Gender:{value:'undisclosed'},tf203Locate:{checked:true}};
 const window={TaskFlowFirebase:{getUser:()=>uid?{uid}:null,getIdToken:async()=> 'fixture'},TaskFlowAgeV172:{getDeclaredAge:()=>age,isAgePending:()=>false}};
 const document={readyState:'loading',getElementById:id=>fields[id],addEventListener(){},dispatchEvent(){}};
 const storage=new Map();
 vm.runInNewContext(js,{window,document,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},fetch:async()=>new Response(JSON.stringify(body)),AbortController,setTimeout,clearTimeout,Event,Date});
 return {api:window.TaskFlowRegistrationV203,fields,age:n=>age=n,uid:u=>uid=u,response:v=>body=v};
}
test('Edad única, género y ubicación sin consentimiento de menores',()=>{
 const h=harness();assert.equal(h.api.readForm().ok,true);assert.equal(h.api.readForm().locationConsent,false);
 h.fields.tf203Age.value='21';assert.equal(h.api.readForm().locationConsent,true);
 h.fields.tf203Gender.value='';assert.equal(h.api.readForm().ok,false);
 h.fields.tf203Age.value='12';assert.equal(h.api.readForm().ok,false);
});
test('Bloqueo por defecto, separación de cuentas y autorización remota',async()=>{
 const h=harness();assert.equal(h.api.allowsRoutine('sung'),false);assert.equal(h.api.allowsRoutine('legal'),true);
 await h.api.refresh();assert.equal(h.api.allowsRoutine('sung'),false);
 h.age(21);assert.equal(h.api.allowsRoutine('sung'),false);
 h.age(16);h.response({uid:'a',minor:true,sungAllowed:true,guardianApproved:true});await h.api.refresh();
 assert.equal(h.api.allowsRoutine('sung'),true);h.uid('b');assert.equal(h.api.allowsRoutine('sung'),false);
});
test('Registro usa módulo activo y núcleo contiene la entrada física',()=>{
 const auth=read('t57/runtime-06.txt'),runtime=read('t57/runtime-24.txt');
 assert.ok(auth.includes('TaskFlowRegistrationV203.readForm'));assert.ok(auth.includes('TaskFlowRegistrationV203.saveNew'));
 assert.ok(runtime.includes('taskflow-registration-v203.js'));assert.ok(runtime.includes("allowsRoutine('sung')"));
 const parts=['p0','p1','p2',...Array.from({length:14},(_,i)=>'q'+i)];
 const core=gunzipSync(Buffer.from(parts.map(p=>read('taskflow-v99-deploy/'+p+'.txt').trim()).join(''),'base64')).toString('utf8');
 assert.match(core,/function v83OpenSungRoutineDetails\s*\([^)]*\)\s*\{/);
});
test('El esquema no permite que el cliente apruebe a un tutor',()=>{
 const sql=read('server/taskflow-account-profile/schema.sql'),server=read('server/taskflow-account-profile/index.ts');
 assert.match(sql,/revoke all[\s\S]*from public,anon,authenticated/i);
 assert.match(sql,/grant select on public.taskflow_guardian_verified_v203 to service_role/i);
 assert.ok(!server.includes('from(guardianTable).insert')&&!server.includes('from(guardianTable).update'));
 assert.ok(server.includes('jwtVerify')&&server.includes('minor_ever'));
});
