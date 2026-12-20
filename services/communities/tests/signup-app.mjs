// Run against the disposable database only. Block every external request.
import { chromium } from 'playwright'
import { existsSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { fresh,sql,api } from './fixtures.mjs'
import { workspace,saveAvailability } from '../accounts.mjs'
import { openFreeProfile } from '../region.mjs'
import { schedule,brand } from './signup-flow.mjs'
const files=fileURLToPath(new URL('../../../',import.meta.url))
const base='https://novaprimegt-coder.github.io/TaskFlow_Sistem/'
const shots=process.env.TF_EVIDENCE || '/tmp/tf-gt-shots'
mkdirSync(shots,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined})
async function run(kind,width,mode){
  const id='demo_'+kind+'_'+width, personal=kind==='personal'
  const p=await browser.newPage({viewport:{width,height:812},isMobile:width<768,hasTouch:true,serviceWorkers:'block'})
  p.setDefaultTimeout(7000)
  const errors=[], calls=[], docs={}
  let ready=false,creates=0
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(({id,mode})=>{
    localStorage.setItem('taskflow_policy_acceptance','2026-12-08.v213')
    localStorage.setItem('taskflow_permissions_intro_v53','done')
    localStorage.setItem('taskflow_location_decision_v52','device-timezone')
    window.created=0
    if(mode!=='sdk')return
    const user={uid:id,email:id+'@example.org',getIdToken:async()=>id,async updateProfile(data){this.displayName=data.displayName}}
    const auth={setPersistence:async()=>{},onAuthStateChanged(fn){this.listener=fn;fn(null)},
      async createUserWithEmailAndPassword(){window.created++;this.currentUser=user;this.listener(user);return {user}},
      async signOut(){this.currentUser=null;this.listener(null)}}
    const app={auth:()=>auth}
    window.firebase={apps:[],initializeApp:()=>app,auth:Object.assign(()=>auth,{Auth:{Persistence:{LOCAL:'local'}}})}
  },{id,mode})
  await p.route('**/*',async route=>{
    const req=route.request(),u=new URL(req.url()),path=u.pathname
    const reply=(json,status=200)=>route.fulfill({json,status,headers:{'Access-Control-Allow-Origin':'*'}})
    if(req.url().startsWith(base)){
      const name=decodeURIComponent(path.slice('/TaskFlow_Sistem/'.length))||'index.html'
      if(!name.includes('..')&&existsSync(files+name))return route.fulfill({path:files+name})
    }
    if(path.endsWith('/taskflow-communities/health'))return reply({ok:true,signup:ready?1:0})
    if(path.endsWith('/taskflow-registration-region'))return reply({country:'GT',region:'Huehuetenango'})
    if(u.hostname==='securetoken.googleapis.com')return reply({user_id:id,id_token:id,refresh_token:'fake',expires_in:'3600'})
    if(u.hostname==='identitytoolkit.googleapis.com'){
      if(path.endsWith(':signUp'))creates++
      return reply({localId:id,email:id+'@example.org',idToken:id,refreshToken:'fake',expiresIn:'3600',displayName:req.postDataJSON().displayName})
    }
    if(u.hostname==='firestore.googleapis.com'){
      if(path.includes('/profile/registrationV204')&&req.method()==='PATCH'){
        docs.profile=req.postDataJSON().fields
        return reply({name:path.split('/v1/')[1],fields:docs.profile})
      }
      if(path.includes('adsPublicCampaigns'))return reply({documents:[]})
      return reply({},404)
    }
    if(path.endsWith('/taskflow-communities')){
      const {action,input}=req.postDataJSON()
      calls.push({action,input})
      try{
        assert.equal(req.headers().authorization,'Bearer '+id)
        if(action==='account')return await reply(await workspace(sql,id,input.register,input.setup))
        if(action==='availability')return await reply(await saveAvailability(sql,id,input))
        if(action==='home')await openFreeProfile(sql,id,{sub:id,firebase:{sign_in_provider:'password'}},async()=>docs.profile)
        return await reply(await api(id,action,input))
      }catch(e){return reply({error:e.message},e.status||500)}
    }
    if(path.includes('/profile/'))return reply({age:28,ok:true})
    if(/\/sync\/owned|\/geo\/withdraw|\/api\/analytics/.test(path))return reply({ok:true})
    if(req.resourceType()==='script')return route.fulfill({contentType:'text/javascript',body:''})
    return route.abort()
  })
  const el=s=>p.locator(s)
  const shot=async name=>{await p.waitForTimeout(150);await p.screenshot({path:shots+'/'+id+'-'+name+'.png'})}
  const tab=async type=>el('#tfAccountChoices label').filter({hasText:type}).click()
  const submit=async()=>{
    await el('#tfProfileCreate').click()
    await p.waitForFunction(()=>!document.querySelector('#tfProfileCreate').disabled)
  }
  try{
    await p.goto(base,{waitUntil:'commit'})
    await p.waitForSelector('.wrap',{timeout:22000})
    await el('#tfEntryAdV56[open] button').first().click({timeout:17000})
    await p.evaluate(()=>{TaskFlowFirebase.openProfile();document.getElementById('tf13051CreateTab').click()})
    await el('#tfAccountDetails').waitFor()
    if(personal){
      await shot('sleep')
      assert.equal(await el('#tfProfileCreate').isVisible(),false)
      await el('[data-do=next]').click()
      assert.match(await el('#setupError').textContent(),/horas/)
      await schedule(p,true)
      await shot('review')
      await el('#tfProfileName').fill('Cuenta de prueba')
      await el('[name=tf205Gender][value=female]').check()
    }else{
      await tab('Business')
      assert(!await el('#tfProfileName').isVisible())
      assert(!await el('#tf203Gender').isVisible())
      assert.equal(await el('#brandType input[type=radio]').count(),2)
      await shot('brand')
      await brand(p,kind)
      await el('#acceptPaypal').uncheck()
    }
    await el('#tf203Age').fill('28')
    await el('#tfProfileEmail').fill(id+'@example.org')
    await el('#tfProfilePassword').fill('not-a-real-password')
    if(!personal){
      await submit()
      assert.match(await el('#setupError').textContent(),/ambas/)
      assert.equal(creates+await p.evaluate(()=>window.created),0)
      await shot('fees')
      await el('#acceptPaypal').check()
    }
    for(const size of [320,360,390,430,768,1280]){
      await p.setViewportSize({width:size,height:812})
      await p.waitForTimeout(70)
      const overflow=await el('#tfAccountDetails').evaluate(x=>[...x.shadowRoot.querySelectorAll('input,button,textarea,select,.sheet')].filter(n=>{
        const b=n.getBoundingClientRect();return b.width&&(b.left< -1||b.right>innerWidth+1)
      }).map(x=>x.id||x.tagName))
      assert.deepEqual(overflow,[],kind+' overflow at '+size)
    }
    await p.setViewportSize({width,height:812})
    await submit()
    assert.equal(creates+await p.evaluate(()=>window.created),0,'No Firebase account without a ready service')
    ready=true
    await submit()
    await p.waitForFunction(()=>window.TaskFlowFirebase.workspaceKind())
    assert.equal(creates+await p.evaluate(()=>window.created),1)
    assert.equal(await p.evaluate(()=>TaskFlowFirebase.workspaceKind()),personal?'personal':'business')
    assert.equal(await p.evaluate(()=>TaskFlowFirebase.getMode()),mode)
    assert.equal(calls.filter(x=>x.action==='account'&&x.input?.register).length,1)
    assert.deepEqual(Object.keys(docs.profile).sort(),['country','gender','locationConsent','region'])
    assert(!JSON.stringify(calls).includes('not-a-real-password'))
    const profile=await workspace(sql,id)
    if(personal){
      assert.equal(profile.setup.work.mode,'alternate')
      const btn=el('#tfAvailability button').first()
      await p.evaluate(()=>TaskFlowFirebase.openProfile())
      await btn.click()
      await el('#tfAvailability [data-do=change]').click()
      await el('#tfAvailability #buffer').fill('60')
      for(let i=0;i<3;i++)await el('#tfAvailability [data-do=next]').click()
      await el('#tfAvailability [data-do=save]').click()
      await el('#tfAvailability dialog').waitFor({state:'hidden'})
      assert.equal((await workspace(sql,id)).setup.buffer,60)
      assert.equal(await p.evaluate(()=>!!TaskFlowAccountSetup.suggestion([],null,30)),true)
      const occupied=await p.evaluate(()=>TaskFlowAccountSetup.conflicts([],null,'23:00',[0,1,2,3,4,5,6],30))
      assert(occupied)
      if(mode==='rest'){
        await p.reload({waitUntil:'commit'})
        await p.waitForFunction(()=>window.TaskFlowFirebase?.workspaceKind()==='personal',{},{timeout:22000})
        await el('.wrap').waitFor({timeout:24000})
        const ad=el('#tfEntryAdV56[open] button').first()
        if(await ad.isVisible())await ad.click()
        await p.evaluate(()=>TaskFlowFirebase.openProfile())
        await btn.click()
        await el('#tfAvailability [data-do=change]').click()
        assert.equal(await el('#tfAvailability #buffer').inputValue(),'60')
      }
      await p.evaluate(()=>TaskFlowFirebase.logout())
      assert.equal(await p.evaluate(()=>TaskFlowAccountSetup.suggestion([],null,30)),'')
      assert.equal(await el('#tfAvailability').isVisible(),false)
      assert.equal(await el('#tfAccountDetails #sleep0_start').inputValue(),'')
      assert.equal(await el('#tfProfileName').inputValue(),'')
      assert.equal(await el('#tfProfileEmail').inputValue(),'')
      await p.waitForFunction(()=>!document.getElementById('tfAvailability').shadowRoot.querySelector('dialog').children.length)
    }else{
      assert.equal(profile.setup.type,kind)
      assert.equal(profile.setup.name,'Escuela de Ejemplo')
      assert.equal(await p.evaluate(()=>TaskFlowFirebase.getUser()),null)
      await el('tf-community-view').getByText('Perfil público',{exact:true}).click()
      await el('tf-community-view').getByText('Escuela de Ejemplo',{exact:true}).first().waitFor()
    }
    assert.deepEqual(errors,[])
    console.log('PASS',kind,width,mode,'real T57 onboarding, database, blocked invalid submissions, display & scope')
  }catch(e){
    console.log(kind,width,mode,errors,await p.evaluate(()=>document.querySelector('#tfProfileMessage')?.textContent),calls.map(x=>x.action))
    await shot('failure');throw e
  }finally{await p.close()}
}
try{
  await fresh()
  const tests=[['personal',360,'rest'],['empresa',390,'sdk'],['emprendimiento',320,'rest'],['personal',768,'sdk']]
  const results=await Promise.allSettled(tests.map(params=>run(...params)))
  for(const r of results)if(r.status==='rejected')console.error(r.reason)
  assert(results.every(r=>r.status==='fulfilled'))
}finally{await browser.close();await sql.end()}
