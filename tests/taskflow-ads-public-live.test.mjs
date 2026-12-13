import test from "node:test";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";

const base="https://novaprimegt-coder.github.io/TaskFlow_Sistem/";
async function read(path){
 let last;
 for(let i=0;i<3;i++){
  try{
   const url=base+path;
   const resp=await fetch(url,{cache:"no-store",signal:AbortSignal.timeout(18000)});
   if(!resp.ok)throw Error(url+" HTTP "+resp.status);
   return resp.text();
  }catch(e){
   last=e;
   if(i<2)await new Promise(r=>setTimeout(r,1300*(i+1)));
  }
 }
 throw last;
}

const hash=text=>createHash("sha256").update(text).digest("hex");
const local=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
const files=["index.html","t57/runtime-19.txt","t57/runtime-24.txt","taskflow-ads-bridge.js","taskflow-ads-runtime-v157.js"];
const verified=new Map();
test("El cargador, ambos módulos T57, el puente y el reproductor publicados corresponden al mismo commit",async()=>{
 // Pages se publica en paralelo con esta prueba. Comprobar bytes de la versión actual.
 const deadline=Date.now()+175000;
 do{
  await Promise.all(files.filter(f=>!verified.has(f)).map(async path=>{
   const remote=await read(path+"?ads-check="+Date.now());
   if(hash(remote)===hash(local(path)))verified.set(path,remote);
  }));
  if(verified.size===files.length)break;
  await new Promise(r=>setTimeout(r,8000));
 }while(Date.now()<deadline);
 assert.deepEqual(files.filter(f=>!verified.has(f)),[],"Hay componentes anteriores en la publicación");
 const html=verified.get("index.html");
 for(const file of files.slice(1,3)){
  assert.ok(html.includes(file));
  assert.ok(verified.get(file).includes("taskflow-ads-runtime-v157.js"));
  assert.ok(verified.get(file).includes("taskflow-ads-bridge.js"));
 }
 assert.ok(verified.get("taskflow-ads-bridge.js").includes("fullHD:placement!=="));
 assert.ok(verified.get("taskflow-ads-runtime-v157.js").includes("creative.profiles.sourceHash"));
});
test("La carga real del runtime conserva anuncios y consentimiento",async()=>{
 const txt=verified.get("t57/runtime-19.txt")||await read("t57/runtime-19.txt");
 assert.ok(txt.includes("taskflow-ads-bridge.js"));
 assert.ok(txt.includes("taskflow-ads-audience-v178.css"));
 assert.ok(txt.includes("taskflow-ads-audience-v178.js"));
 assert.ok(txt.indexOf("taskflow-ads-bridge.js")<txt.indexOf("taskflow-ads-audience-v178.js"));
});
test("El JS de analítica está publicado y protege sesión y menores",async()=>{
 const js=await read("taskflow-ads-audience-v178.js");
 for(const value of ["TaskFlowFirebase.getIdToken(false)","activityConsent","areaConsent","!loaded||!enabled||!eligible","TaskFlowNoAds?.isActive?.()"]){
  assert.ok(js.includes(value),"Falta "+value);
 }
 assert.ok(!/SUPABASE_SERVICE_ROLE_KEY|SUPABASE_SECRET_KEYS|TF_ADS_ACTIVITY_HASH_KEY/.test(js),"Nunca enviar secretos al cliente");
 assert.ok(js.includes("function secureSessionId()"),"El cliente V191 no incorpora la corrección de sesiones");
 assert.ok(js.includes("getRandomValues(new Uint8Array(16))"),"Falta recuperación criptográfica segura");
 assert.ok(js.includes("result?.recorded===false)void load()"),"Falta reválida de permisos tras latido rechazado");
});
test("Estilos y políticas de consentimiento están publicados",async()=>{
 const [css,privacy]=await Promise.all([read("taskflow-ads-audience-v178.css"),read("taskflow-policies-v161.js")]);
 assert.ok(css.includes("#tfAudienceV178"));
 assert.ok(privacy.includes("Analítica de actividad opcional"));
 assert.ok(privacy.includes("90 días"));
});
