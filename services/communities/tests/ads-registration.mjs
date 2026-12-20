import { schedule } from './signup-flow.mjs'
import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
const files=fileURLToPath(new URL('../../../',import.meta.url))
const ads=process.env.TF_ADS_REPO
assert(ads)
const root='https://novaprimegt-coder.github.io/TaskFlow_Sistem/'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined})
const p=await browser.newPage({viewport:{width:360,height:820},isMobile:true,hasTouch:true,serviceWorkers:'block'})
p.setDefaultTimeout(6000)
const calls=[],errors=[]
p.on('pageerror',err=>errors.push(err.message))
try {
 await p.addInitScript(()=>{
   localStorage.setItem('taskflow_policy_acceptance','2026-12-08.v213')
   localStorage.setItem('taskflow_permissions_intro_v53','done')
   localStorage.setItem('taskflow_location_decision_v52','device-timezone')
   if(!location.pathname.includes('TaskFlow_ADS_Manager'))return
   const user={uid:'test_ads',getIdToken:async()=>'fake',getIdTokenResult:async()=>({claims:{}}),updateProfile:async()=>{}}
   const auth={setPersistence:async()=>{},onAuthStateChanged(fn){this.listener=fn;fn(null)},
    async createUserWithEmailAndPassword(){this.currentUser=user;this.listener(user);return {user}}}
   const doc={collection:()=>doc,doc:()=>doc,enablePersistence:async()=>{},
    get:async()=>({exists:!!window.profile,data:()=>window.profile}),set:async data=>{window.profile=data}}
   window.firebase={apps:[],initializeApp:(config,name)=>({name,auth:()=>auth,firestore:()=>doc,storage:()=>({})}),
    auth:{Auth:{Persistence:{LOCAL:'local'}}},firestore:{FieldValue:{serverTimestamp:()=>0}}}
 })
 await p.route('**/*',r=>{
   const req=r.request(),url=new URL(req.url()),path=decodeURIComponent(url.pathname)
   if(path.endsWith('/taskflow-communities')){
     const {action,input}=req.postDataJSON()
     calls.push([action,input.register])
     return r.fulfill({headers:{'Access-Control-Allow-Origin':'*'},json:{kind:'ads'}})
   }
   if(url.origin===new URL(root).origin){
     const inAds=path.startsWith('/TaskFlow_ADS_Manager/')
     const file=(inAds?ads+'/':files)+(path.split('/').slice(2).join('/')||'index.html')
     if(!path.includes('..')&&existsSync(file))return r.fulfill({path:file})
   }
   if(req.resourceType()==='script')return r.fulfill({contentType:'text/javascript',body:''})
   return r.abort()
 })
 await p.goto(root,{waitUntil:'commit'})
 await p.waitForSelector('.wrap',{timeout:22000})
 await p.locator('#tfEntryAdV56[open] button').first().click({timeout:17000})
 await p.evaluate(()=>{TaskFlowFirebase.openProfile();document.getElementById('tf13051CreateTab').click()})
 const tab=k=>p.locator('#tfAccountChoices label').filter({hasText:k}).click()
 await schedule(p)
 await p.locator('#tfProfileName').fill('Autora')
 assert.equal(await p.locator('#tfAdsSignup iframe').count(),0)
 await tab('ADS')
 const frame=p.frameLocator('#tfAdsSignup iframe')
 await frame.locator('#companyName').fill('Empresa de prueba')
 assert.equal(await p.locator('#tfProfileCreate').isVisible(),false)
 assert.equal(await p.evaluate(async()=>(await TaskFlowRegistrationV204.prepare()).ok),false)
 for(const width of [320,360,430]){
   await p.setViewportSize({width,height:820})
   await p.waitForTimeout(200)
   assert(await frame.locator('#companyName').evaluate(el=>el.getBoundingClientRect().right<=innerWidth))
   assert(await frame.locator('#authSubmit').evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight))
 }
 await tab('Business')
 assert.equal(await p.locator('#tfProfileName').inputValue(),'Autora')
 await tab('Personal')
 assert(await p.locator('#tfProfileCreate').isVisible())
 await tab('ADS')
 assert.equal(await frame.locator('#companyName').inputValue(),'Empresa de prueba')
 await frame.locator('#fullName').fill('Persona de prueba')
 assert.equal(await frame.locator('#businessCountryField button:visible').count(),1)
 await frame.locator('#tfCountryButton').click()
 await frame.locator('#tfCountryOptions input').fill('guatemala')
 await frame.locator('.tf-country-results button').filter({hasText:'Guatemala'}).first().click()
 assert.equal(await frame.locator('#businessCountry').inputValue(),'GT')
 await frame.locator('#email').fill('synthetic@example.org')
 await frame.locator('#password').fill('fake-password')
 await frame.locator('#confirmPassword').fill('fake-password')
 const image=await p.evaluate(()=>{const c=document.createElement('canvas');c.width=c.height=200;return c.toDataURL().split(',')[1]})
 await frame.locator('#profilePhotoInput').setInputFiles({name:'test.png',mimeType:'image/png',buffer:Buffer.from(image,'base64')})
 // Deslizar desde el iframe con archivo cargado y poco alto para el teclado.
 const cdp=await p.context().newCDPSession(p)
 const card=p.locator('#tfProfileOverlay .tf-profile-card')
 const scroll=()=>card.evaluate(el=>el.scrollTop)
 const swipe=async direction=>{
  for(let i=0;i<14;i++){
   const y=direction>0?352-15*i:155+15*i
   await cdp.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{x:182,y}]})
   await p.waitForTimeout(16)
  }
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  await p.waitForTimeout(170)
 }
 await p.setViewportSize({width:360,height:440})
 await frame.locator('#email').focus()
 await p.waitForTimeout(280)
 await card.evaluate(el=>el.scrollTop=(el.scrollHeight-el.clientHeight)/2)
 const middle=await scroll()
 await swipe(1)
 assert((await scroll())>middle+90,'No baja en ADS')
 await swipe(-1)
 assert(Math.abs((await scroll())-middle)<70,'No sube en ADS')
 for(let i=0;i<5;i++)await swipe(1)
 assert(await card.evaluate(el=>el.scrollHeight-el.clientHeight-el.scrollTop<5),'No se llega al final')
 const submit=await frame.locator('#authSubmit').boundingBox()
 assert(submit.y>=0&&submit.y+submit.height<=440)
 for(let i=0;i<6;i++)await swipe(-1)
 assert((await scroll())<5,'No se vuelve al inicio')
 assert.equal(await frame.locator('#email').inputValue(),'synthetic@example.org')
 await frame.locator('#authSubmit').click()
 await frame.locator('#tfSignupDone a').waitFor()
 assert.equal(await frame.locator('body').evaluate(()=>window.profile.businessName),'Empresa de prueba')
 assert.equal(await p.evaluate(()=>TaskFlowFirebase.getUser()),null)
 assert.deepEqual(calls.filter(x=>x[1]),[['account','ads']])
 assert.deepEqual(errors,[])
 console.log('PASS alta ADS integrada, 320/360/430, cambio de tipo, sesión y perfil comercial simulados')
} finally {
 await p.screenshot({path:'/tmp/ads-signup.png'})
 await browser.close()
}
