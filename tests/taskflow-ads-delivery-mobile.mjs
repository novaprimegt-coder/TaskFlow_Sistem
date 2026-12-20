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
 const seen=[],errors=[],events=[],details=[],general=[]
 const guest=['guest','retry','cap','lost','switch','sdk-ads','sdk-unknown'].includes(mode)
 const contextual=guest||mode==='business'
 const build=(placement,id)=>({campaignId:id,status:'active',approvalStatus:'approved',objective:'awareness',ads:[{id:'ad_'+id,placement,src:'https://qa.invalid/'+id+'.png',type:'image',width:1080,height:1920}]})
 const items=[build('entry','cmp_one'),build('interaction','cmp_two')]
 if(contextual)items.forEach(item=>Object.assign(item,{country:'ALL',ageMin:18,ageMax:65}))
 const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Guatemala'}).format(new Date())
 const field=v=>Array.isArray(v)?{arrayValue:{values:v.map(field)}}:typeof v==='object'?{mapValue:{fields:Object.fromEntries(Object.entries(v).map(([k,x])=>[k,field(x)]))}}:typeof v==='number'?{integerValue:v}:{stringValue:v}
 p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(({guest,mode,day})=>{
  if(mode.startsWith('sdk-')){
   const currentUser={uid:'restored_user',email:'qa@example.org',getIdToken:async()=>'qa'}
   const session={currentUser,setPersistence:async()=>{},onAuthStateChanged(next){queueMicrotask(()=>next(currentUser));return ()=>{}}}
   const auth=Object.assign(()=>session,{Auth:{Persistence:{LOCAL:'local'}}})
   const app={auth,name:'[DEFAULT]'}
   window.firebase={apps:[app],auth,app:()=>app,initializeApp:()=>app}
  }else if(!guest||mode==='lost')localStorage.setItem('taskflow_firebase_session_v1',JSON.stringify({user:{uid:'test_viewer',email:'demo@example.org'},refreshToken:'local_test',savedAt:Date.now()}))
  if(mode==='cap')localStorage.setItem('taskflow_general_ads_day_v1',JSON.stringify({day,views:[{campaign:'cmp_one',code:'123456',slot:'entry',at:Date.now()-300000}]}))
  localStorage.setItem('taskflow_policy_acceptance','2026-12-08.v213')
  localStorage.setItem('taskflow_permissions_intro_v53','done')
  localStorage.setItem('taskflow_location_decision_v52','device-timezone')
 },{guest,mode,day})
 await p.route('**/*',async route=>{
  const req=route.request(),url=new URL(req.url()),path=url.pathname
  const reply=(json,status=200)=>route.fulfill({json,status,headers:{'Access-Control-Allow-Origin':'*'}})
  if(req.url().startsWith(root)){
   const part=decodeURIComponent(path.slice('/TaskFlow_Sistem/'.length))||'index.html'
   if(!part.includes('..')&&existsSync(files+part))return route.fulfill({path:files+part})
  }
  if(url.hostname==='securetoken.googleapis.com')return mode==='lost'?reply({},503):reply({user_id:'test_viewer',id_token:'qa',refresh_token:'qa',expires_in:3600})
  if(path.endsWith('/taskflow-communities'))return mode==='sdk-unknown'?reply({},503):reply({kind:mode==='business'?'business':mode==='sdk-ads'?'ads':'personal',enabled:false})
  if(path.endsWith('/general/v1')){
    general.push([req.postDataJSON(),req.headers().authorization])
    if(mode==='retry'&&general.length===1)return reply({},503)
    if(mode==='switch')await new Promise(r=>setTimeout(r,1000))
    return reply({day,items:items.map((piece,i)=>({piece,adCode:i?'234567':'123456',cap:1}))})
  }
  if(path.includes('/adsPublicCampaigns'))return mode==='fallback'?reply({},503):reply({documents:items.map(c=>({name:'campaigns/'+c.campaignId,fields:field(c).mapValue.fields}))})
  if(url.hostname==='firestore.googleapis.com')return reply({},404)
  if(path.includes('/profile/'))return reply({ok:true,age:mode==='minor'?16:29})
  if(path.includes('/choose/')){
    const data=req.postDataJSON()
    seen.push(data)
    const c=items.find(x=>x.ads[0].placement===data.placement)
    if(!c||mode==='empty'||mode==='minor')return reply({campaignId:null})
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
  if(path.includes('noads'))return reply({ok:true,active:mode==='paid',canShowAds:mode!=='paid',paidUntil:Date.now()+60000})
  if(/\/sync\/owned|\/geo\/withdraw|\/api\/analytics/.test(path))return reply({ok:true})
  if(req.resourceType()==='script')return route.fulfill({contentType:'text/javascript',body:''})
  if(details.length<7)details.push(path.slice(-44))
  return route.abort()
 })
 try{
  await p.goto(root,{waitUntil:'commit'})
  if(mode==='switch'){
   await p.waitForRequest(r=>r.url().endsWith('/general/v1'),{timeout:13000})
   await p.evaluate(()=>{
    window.TaskFlowFirebase.getUser=()=>({uid:'switch'})
    window.TaskFlowFirebase.getIdToken=async()=>null
    document.dispatchEvent(new Event('taskflow:firebase-auth-changed'))
   })
  }
  if(['switch','paid','lost','minor','cap','sdk-unknown'].includes(mode)){
   await p.waitForFunction(()=>!!window.TaskFlowADS&&!document.getElementById('tfEntryCover'),null,{timeout:17000})
   await p.waitForTimeout(500)
   assert.equal(await p.evaluate(()=>TaskFlowEntryAdV56.isSponsored()),false)
   assert.equal(events.length,0)
   if(!['switch','cap'].includes(mode))assert.equal(general.length,0)
   if(mode==='paid'||mode==='lost')assert.equal(seen.length,0)
   if(mode==='cap')assert.ok(general.length)
   console.log('PASS protected',mode)
   return
  }
  await p.waitForFunction(()=>window.TaskFlowEntryAdV56?.isRunning()&&!document.getElementById('tfEntryCover'),null,{timeout:18000})
  await p.waitForTimeout(1800)
  assert.equal(await p.evaluate(()=>TaskFlowEntryAdV56.isSponsored()),mode!=='empty')
  if(contextual){
   if(mode==='sdk-ads')assert.deepEqual(await p.evaluate(()=>[TaskFlowFirebase.isAdsVisitor(),TaskFlowFirebase.getUser(),TaskFlowFirebase.workspaceUser()]),[true,null,null])
   assert.deepEqual(general[0],mode==='business'?[{business:true},'Bearer qa']:[{},undefined])
   if(mode==='retry')assert.equal(general.length,2)
   assert.equal(seen.length,0)
   assert.equal(events.length,0)
   assert.ok(await p.locator('#tfEntryAdV56[open] img').isVisible())
   assert.ok(await p.evaluate(()=>!!document.elementFromPoint(innerWidth/2,innerHeight/2)?.closest('#tfEntryAdV56')))
   assert.equal(await p.evaluate(()=>JSON.parse(localStorage.taskflow_general_ads_day_v1).views.length),1)
   await p.locator('#tfEntryAdV56[open] button').first().click({timeout:14000})
   if(mode==='business')assert.ok(await p.locator('tf-community-view dialog').isVisible())
   else{
    await p.evaluate(()=>{const button=document.createElement('button');button.id='tapGuest';button.style='position:fixed;top:90px;left:50px;z-index:9000;padding:20px';document.body.append(button)})
    for(let i=0;i<10;i++)await p.locator('#tapGuest').tap({timeout:2500})
    await p.waitForFunction(()=>TaskFlowInteractionAdV57.isSponsored(),null,{timeout:5000})
    await p.waitForTimeout(1300)
    assert.equal(events.length,0)
    assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.taskflow_general_ads_day_v1).views.map(x=>x.slot)),['entry','interaction'])
   }
   assert.deepEqual(errors,[])
   console.log('PASS contextual',mode)
   return
  }
  assert.equal(general.length,0)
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
 const cases=process.argv.slice(2)
 const runs=cases.length?cases:['normal','fallback','empty','guest','retry','business','paid','minor','lost','cap','switch','sdk-unknown','sdk-ads','sdk-personal']
 for(let i=0;i<runs.length;i+=4){
  const statuses=await Promise.allSettled(runs.slice(i,i+4).map(scenario))
  for(const s of statuses)if(s.status==='rejected')throw s.reason
 }
}finally{await browser.close()}
