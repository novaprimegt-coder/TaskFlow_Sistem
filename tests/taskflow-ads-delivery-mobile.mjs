// La página, su autenticación restaurada y el reproductor reales. Solo servicios y archivos de prueba.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
const root='https://novaprimegt-coder.github.io/TaskFlow_Sistem/'
const files=fileURLToPath(new URL('../',import.meta.url))
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined})
async function scenario(mode){
 const p=await browser.newPage({viewport:{width:360,height:780},isMobile:true,hasTouch:true,serviceWorkers:'block'})
 const seen=[],errors=[],events=[],details=[]
 const build=(placement,id)=>({campaignId:id,status:'active',approvalStatus:'approved',objective:'awareness',ads:[{id:'ad_'+id,placement,src:'https://qa.invalid/'+id+'.png',type:'image',width:1080,height:1920}]})
 const items=[build('entry','cmp_one'),build('interaction','cmp_two')]
 const field=v=>Array.isArray(v)?{arrayValue:{values:v.map(field)}}:typeof v==='object'?{mapValue:{fields:Object.fromEntries(Object.entries(v).map(([k,x])=>[k,field(x)]))}}:typeof v==='number'?{integerValue:v}:{stringValue:v}
 p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(()=>{
  localStorage.setItem('taskflow_firebase_session_v1',JSON.stringify({user:{uid:'test_viewer',email:'demo@example.org'},refreshToken:'local_test',savedAt:Date.now()}))
  localStorage.setItem('taskflow_policy_acceptance','2026-12-08.v213')
  localStorage.setItem('taskflow_permissions_intro_v53','done')
  localStorage.setItem('taskflow_location_decision_v52','device-timezone')
 })
 await p.route('**/*',async route=>{
  const req=route.request(),url=new URL(req.url()),path=url.pathname
  const reply=(json,status=200)=>route.fulfill({json,status,headers:{'Access-Control-Allow-Origin':'*'}})
  if(req.url().startsWith(root)){
   const part=decodeURIComponent(path.slice('/TaskFlow_Sistem/'.length))||'index.html'
   if(!part.includes('..')&&existsSync(files+part))return route.fulfill({path:files+part})
  }
  if(url.hostname==='securetoken.googleapis.com')return reply({user_id:'test_viewer',id_token:'qa',refresh_token:'qa',expires_in:3600})
  if(path.endsWith('/taskflow-communities'))return reply({kind:'personal',enabled:false})
  if(path.includes('/adsPublicCampaigns'))return mode==='fallback'?reply({},503):reply({documents:items.map(c=>({name:'campaigns/'+c.campaignId,fields:field(c).mapValue.fields}))})
  if(url.hostname==='firestore.googleapis.com')return reply({},404)
  if(path.includes('/profile/'))return reply({ok:true,age:29})
  if(path.includes('/choose/')){
    const data=req.postDataJSON()
    seen.push(data)
    const c=items.find(x=>x.ads[0].placement===data.placement)
    if(!c||mode==='empty')return reply({campaignId:null})
    return reply({campaignId:c.campaignId,adId:c.ads[0].id,adCode:c===items[0]?'123456':'234567',selectionToken:randomUUID(),...(data.resolveCreative?{piece:c}:{})})
  }
  if(path.endsWith('/confirm')){events.push(req.postDataJSON());return reply({ok:true})}
  if(url.hostname==='qa.invalid'){
   return route.fulfill({body:Buffer.from(await p.evaluate(()=>{
    const c=document.createElement('canvas');c.width=1080;c.height=1920
    const ctx=c.getContext('2d');ctx.fillStyle='#115166';ctx.fillRect(0,0,c.width,c.height)
    return c.toDataURL().split(',')[1]
   }),'base64'),contentType:'image/png',headers:{'Access-Control-Allow-Origin':'*'}})
  }
  if(path.includes('noads'))return reply({ok:true,active:false,hasNoAds:false})
  if(/\/sync\/owned|\/geo\/withdraw|\/api\/analytics/.test(path))return reply({ok:true})
  if(req.resourceType()==='script')return route.fulfill({contentType:'text/javascript',body:''})
  if(details.length<7)details.push(path.slice(-44))
  return route.abort()
 })
 try{
  await p.goto(root,{waitUntil:'commit'})
  await p.waitForFunction(()=>window.TaskFlowEntryAdV56?.isRunning()&&!document.getElementById('tfEntryCover'),null,{timeout:18000})
  await p.waitForTimeout(1800)
  assert.equal(await p.evaluate(()=>TaskFlowEntryAdV56.isSponsored()),mode!=='empty')
  assert.equal(events.length,mode==='empty'?0:1)
  if(mode!=='empty'){
   assert.equal(events[0].event,'impression')
   assert.equal(events[0].slot,'entry')
   if(mode==='fallback')assert(seen.some(x=>x.resolveCreative))
   await p.locator('#tfEntryAdV56[open] button').first().click({timeout:14000})
   await p.evaluate(()=>{const b=document.createElement('button');b.id='tapTest';b.style='position:fixed;top:100px;left:100px;z-index:9000;padding:20px';b.textContent='QA';document.body.append(b)})
   for(let i=0;i<10;i++)await p.locator('#tapTest').tap({timeout:2000})
   await p.waitForFunction(()=>window.TaskFlowInteractionAdV57.isSponsored(),null,{timeout:6500})
   await p.waitForTimeout(1800)
   assert.deepEqual(events.map(x=>[x.event,x.slot]),[['impression','entry'],['impression','interaction']])
   assert.notEqual(events[0].campaignId,events[1].campaignId)
  }
  assert.deepEqual(errors,[])
  console.log('PASS',mode,seen.map(x=>x.placement),events.map(x=>x.slot))
 }catch(error){
  console.error(mode,errors,details,seen.map(x=>[x.placement,x.resolveCreative]),events.map(x=>x.slot),await p.evaluate(()=>[window.TaskFlowFirebase?.workspaceKind?.(),window.TaskFlowAgeV172?.canUseAds(),window.TaskFlowNoAds?.canShowAds(),window.TaskFlowADS?.connection(),window.TaskFlowEntryAdV56?.getCreative(),window.TaskFlowInteractionAdV57?.getCount(),document.documentElement.className]))
  throw error
 }finally{await p.close()}
}
try{
 const statuses=await Promise.allSettled(['normal','fallback','empty'].map(scenario))
 for(const s of statuses)if(s.status==='rejected')throw s.reason
}finally{await browser.close()}
