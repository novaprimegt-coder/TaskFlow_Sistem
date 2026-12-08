// Registration-only coarse network region. No database, account data or advertising access.
const ORIGIN="https://novaprimegt-coder.github.io";
const headers={"Access-Control-Allow-Origin":ORIGIN,"Access-Control-Allow-Methods":"POST,OPTIONS","Access-Control-Allow-Headers":"Content-Type","Cache-Control":"no-store, private","Vary":"Origin","Content-Type":"application/json","X-Content-Type-Options":"nosniff"};
function respond(status:number,data:unknown){return new Response(JSON.stringify(data),{status,headers})}
Deno.serve(async req=>{
 if(req.headers.get("origin")!==ORIGIN)return new Response(null,{status:403,headers:{"Cache-Control":"no-store"}});
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="POST")return respond(405,{error:"METHOD_NOT_ALLOWED"});
 try{
  const text=await req.text();
  if(text.length>200)return respond(400,{error:"BAD_INPUT"});
  const data=JSON.parse(text);
  if(data?.consent!==true)return respond(400,{error:"CONSENT_REQUIRED"});
  const code=(req.headers.get("cf-ipcountry")||"").trim().toUpperCase();
  const country=/^[A-Z]{2}$/.test(code)&&!["XX","ZZ"].includes(code)?code:null;
  const raw=(req.headers.get("cf-region")||"").trim();
  const region=country&&/^[\p{L}\p{M} .'’()-]{1,100}$/u.test(raw)?raw:null;
  return respond(200,{country,region});
 }catch{return respond(400,{error:"BAD_INPUT"})}
});