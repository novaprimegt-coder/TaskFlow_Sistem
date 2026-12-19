import { schedule, brand } from './signup-flow.mjs'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined})
try {
  const p=await browser.newPage({viewport:{width:360,height:820}})
  await p.route('**/*', route=>route.fulfill({contentType:'text/html',body:'<div id="tf130119CreatePanel"><div class="tf-profile-actions"></div></div>'}))
  await p.goto('https://example.test/')
  await p.evaluate(()=>{
    window.calls=[]
    window.TaskFlowFirebase={getUser:()=>({uid:'test'}),getIdToken:async()=>'fake'}
    window.fetch=async(url,init)=>{
      const data=JSON.parse(init.body)
      if(url.includes('registration-region'))return Response.json({country:'GT',region:'Huehuetenango'})
      if(url.includes('firestore'))return Response.json({...data,name:url.split('/v1/')[1]})
      window.calls.push(data.action)
      return Response.json({business:true,enabled:true})
    }
  })
  for(const file of ['services/communities/signup.js','taskflow-account-setup.js','taskflow-registration-v204.js'])await p.addScriptTag({path:fileURLToPath(new URL('../../../'+file,import.meta.url))})
  await schedule(p)
  await p.fill('#tf203Age','24')
  await p.check('[name=tf205Gender][value=male]')
  for (const type of ['personal','business']) {
    await p.check('[name=tfAccountType][value='+type+']')
    if(type==='business')await brand(p)
    assert.equal(await p.evaluate(async()=>{
      const api=window.TaskFlowRegistrationV204
      const data=await api.prepare()
      if(!await api.saveNew(data))throw Error('Registro fallido')
      return data.accountType
    }),type)
  }
  assert.deepEqual(await p.evaluate(()=>window.calls),['home'])
  console.log('PASS registro Personal y Business, sin cambio de permisos para Personal')
} finally {await browser.close()}
