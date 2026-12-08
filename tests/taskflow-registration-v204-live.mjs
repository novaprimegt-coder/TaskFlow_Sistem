import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {randomUUID,randomBytes} from 'node:crypto';
const source=readFileSync('t57/runtime-06.txt','utf8');
const auth=JSON.parse(source.split('\n').find(l=>l.startsWith('const TF_PROFILE_AUTH_T36_JS=')).slice('const TF_PROFILE_AUTH_T36_JS='.length,-1));
const key=auth.match(/apiKey:'([^']+)'/)[1],base='https://identitytoolkit.googleapis.com/v1/accounts:',origin='https://novaprimegt-coder.github.io';
const endpoint='https://vgjpzvkfzahziwzwwkbx.supabase.co/functions/v1/taskflow-registration-region';
const call=(url,opt={})=>fetch(url,{...opt,signal:AbortSignal.timeout(15000)});
const post=(url,data,headers={})=>call(url,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(data)});
const api=(action,data)=>post(base+action+'?key='+encodeURIComponent(key),data);
const responseOk=async(r,label)=>{assert.ok(r.ok,label+' HTTP '+r.status);return await r.json()};
const documentUrl=uid=>'https://firestore.googleapis.com/v1/projects/taskflow-b0ece/databases/(default)/documents/users/'+encodeURIComponent(uid)+'/profile/registrationV204';
const headers=account=>({Authorization:'Bearer '+account.idToken,'Content-Type':'application/json'});
const accounts=[];
try{
 const noConsent=await post(endpoint,{consent:false},{Origin:origin});
 assert.equal(noConsent.status,400,'Detectar región sin autorización');
 const geo=await responseOk(await post(endpoint,{consent:true},{Origin:origin}),'Región');
 assert.deepEqual(Object.keys(geo).sort(),['country','region']);
 assert.ok(geo.country===null||/^[A-Z]{2}$/.test(geo.country));
 assert.ok(geo.region===null||typeof geo.region==='string'&&geo.region.length<=100);
 console.log('OK: servicio de ubicación activo y exige autorización; encabezados de país/región disponibles:',!!geo.country,!!geo.region);
 for(let i=0;i<2;i++){
  const email='taskflow-v204-test-'+randomUUID()+'@example.com';
  const a=await responseOk(await api('signUp',{email,password:randomBytes(24).toString('hex'),returnSecureToken:true}),'Cuenta efímera de prueba');
  assert.ok(a.localId&&a.idToken);accounts.push(a);
 }
 const [a,b]=accounts,url=documentUrl(a.localId);
 const fixture={fields:{gender:{stringValue:'undisclosed'},locationConsent:{booleanValue:false},country:{stringValue:''},region:{stringValue:''}}};
 await responseOk(await call(url,{method:'PATCH',headers:headers(a),body:JSON.stringify(fixture)}),'Guardar documento privado');
 const doc=await responseOk(await call(url,{headers:headers(a)}),'Leer documento privado');
 assert.deepEqual(doc.fields,fixture.fields);
 for(const options of [{},{headers:headers(b)},{method:'PATCH',headers:headers(b),body:JSON.stringify(fixture)}]){
  const blocked=await call(url,options);assert.ok([401,403,404].includes(blocked.status),'Acceso ajeno no bloqueado');
 }
 await responseOk(await call(url,{method:'DELETE',headers:headers(a)}),'Eliminar documento privado');
 assert.equal((await call(url,{headers:headers(a)})).status,404);
 const absent=await call(documentUrl(b.localId),{method:'DELETE',headers:headers(b)});
 assert.ok(absent.ok,'Eliminar cuenta antigua sin documento: '+absent.status);
 console.log('OK: almacenamiento real de registro, aislamiento de cuentas y eliminación');
}finally{
 let failures=0;
 for(const a of accounts){
  try{const r=await call(documentUrl(a.localId),{method:'DELETE',headers:headers(a)});if(!r.ok&&r.status!==404)failures++}catch(_){failures++}
  try{const r=await api('delete',{idToken:a.idToken});if(!r.ok)failures++}catch(_){failures++}
 }
 assert.equal(failures,0,'Limpieza de cuentas efímeras de prueba');
}
