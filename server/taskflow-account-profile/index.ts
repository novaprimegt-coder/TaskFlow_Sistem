// V203 candidate: separate account service; no advertising profile writes.
import { createClient } from "npm:@supabase/supabase-js@2.57.0";
import { createRemoteJWKSet,jwtVerify } from "npm:jose@6.1.0";
const origin="https://novaprimegt-coder.github.io",pid="taskflow-b0ece";
const jwks=createRemoteJWKSet(new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"));
const profileTable="taskflow_private_registration_v203",guardianTable="taskflow_guardian_verified_v203";
const ageValid=(v:unknown):v is number=>typeof v==="number"&&Number.isInteger(v)&&v>=13&&v<=120;
const genders=new Set(["female","male","other","undisclosed"]);
function reply(status:number,value:unknown){return new Response(JSON.stringify(value),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store, private","Access-Control-Allow-Origin":origin,"Vary":"Origin","X-Content-Type-Options":"nosniff"}})}
function location(req:Request){
 const c=String(req.headers.get("cf-ipcountry")||"").trim().toUpperCase();
 const country=/^[A-Z]{2}$/.test(c)&&!["XX","ZZ"].includes(c)?c:null;
 const r=String(req.headers.get("cf-region")||"").trim();
 const region=country&&/^[\p{L}\p{M} .'’()-]{1,100}$/u.test(r)?r:null;
 return {country,region};
}
async function identity(req:Request){
 const token=(req.headers.get("authorization")||"").match(/^Bearer ([^\s]+)$/)?.[1];
 if(!token)throw Error("AUTH_REQUIRED");
 try{const {payload}=await jwtVerify(token,jwks,{algorithms:["RS256"],audience:pid,issuer:"https://securetoken.google.com/"+pid});
 if(typeof payload.sub!=="string"||!/^[A-Za-z0-9_-]{3,128}$/.test(payload.sub))throw Error("AUTH_REQUIRED");return payload.sub}
 catch(_){throw Error("AUTH_REQUIRED")}
}
Deno.serve(async req=>{
 if(req.headers.get("origin")!==origin)return reply(403,{error:"NOT_ALLOWED"});
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:{"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"POST,OPTIONS","Access-Control-Allow-Headers":"Authorization,Content-Type","Cache-Control":"no-store"}});
 if(req.method!=="POST")return reply(405,{error:"METHOD"});
 try{
  const raw=await req.text();if(raw.length>1500)return reply(400,{error:"BAD_INPUT"});
  let x;try{x=JSON.parse(raw)}catch(_){return reply(400,{error:"BAD_INPUT"})}
  if(!x||typeof x!=="object"||Array.isArray(x))return reply(400,{error:"BAD_INPUT"});
  const path=new URL(req.url).pathname.replace(/^.*\/taskflow-account-profile\//,"");
  if(path==="location"){if(x.consent!==true)return reply(400,{error:"CONSENT_REQUIRED"});return reply(200,location(req))}
  const uid=await identity(req);
  const url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if(!url||!key)throw Error("UNAVAILABLE");
  const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:old,error:readError}=await db.from(profileTable).select("*").eq("uid",uid).maybeSingle();
  if(readError)throw Error("UNAVAILABLE");
  const {data:current,error:ageError}=await db.from("taskflow_ads_user_profiles").select("declared_age").eq("uid",uid).maybeSingle();
  if(ageError)throw Error("UNAVAILABLE");
  const knownAge=ageValid(current?.declared_age)?current.declared_age:null;
  let row=old;
  if(path==="register"){
   if(!ageValid(x.age)||!genders.has(x.gender)||typeof x.locationConsent!=="boolean")return reply(400,{error:"BAD_INPUT"});
   // Only the first complete registration may set demographic fields. Prior minor status is sticky.
   if(!row||row.gender==null){
    const minor=x.age<18||(knownAge!==null&&knownAge<18)||row?.minor_ever===true;
    const geo=!minor&&x.locationConsent?location(req):{country:null,region:null};
    const values={uid,declared_age:row?.declared_age??x.age,minor_ever:minor,gender:x.gender,...geo,location_consent:!minor&&x.locationConsent===true};
    if(!row){
     const {error}=await db.from(profileTable).upsert(values,{onConflict:"uid",ignoreDuplicates:true});if(error)throw Error("UNAVAILABLE");
    }else{
     const {error}=await db.from(profileTable).update(values).eq("uid",uid).is("gender",null);if(error)throw Error("UNAVAILABLE");
    }
    const {data,error}=await db.from(profileTable).select("*").eq("uid",uid).single();if(error)throw Error("UNAVAILABLE");row=data;
   }
  }else if(path!=="status"&&path!=="guardian/request")return reply(404,{error:"NOT_FOUND"});
  if(!row&&knownAge!==null){
   const {error}=await db.from(profileTable).upsert({uid,declared_age:knownAge,minor_ever:knownAge<18},{onConflict:"uid",ignoreDuplicates:true});
   if(error)throw Error("UNAVAILABLE");
   const {data,error:err}=await db.from(profileTable).select("*").eq("uid",uid).single();if(err)throw Error("UNAVAILABLE");row=data;
  }
  if(row&&knownAge!==null&&knownAge<18&&!row.minor_ever){
   const {error}=await db.from(profileTable).update({minor_ever:true,country:null,region:null,location_consent:false}).eq("uid",uid);
   if(error)throw Error("UNAVAILABLE");row={...row,minor_ever:true,country:null,region:null,location_consent:false};
  }
  const minor=row?.minor_ever===true||(knownAge!==null&&knownAge<18);
  if(path==="guardian/request"){
   if(!row||!minor)return reply(400,{error:"NOT_ELIGIBLE"});
   const {error}=await db.from(profileTable).update({guardian_requested_at:new Date().toISOString()}).eq("uid",uid).is("guardian_requested_at",null);
   if(error)throw Error("UNAVAILABLE");return reply(200,{ok:true});
  }
  const {data:approval,error:approvalError}=await db.from(guardianTable).select("approved_until").eq("uid",uid).maybeSingle();
  if(approvalError)throw Error("UNAVAILABLE");
  const guardianApproved=minor&&Date.parse(approval?.approved_until||"")>Date.now();
  return reply(200,{uid,minor,guardianApproved,sungAllowed:!!row&&knownAge!==null&&(minor?guardianApproved:knownAge>=18),gender:row?.gender??null,country:row?.country??null,region:row?.region??null});
 }catch(error){return reply(error instanceof Error&&error.message==="AUTH_REQUIRED"?401:503,{error:"REQUEST_UNAVAILABLE"})}
});
