import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const part=readFileSync(new URL('../../../t57/runtime-06.txt',import.meta.url),'utf8')
const auth=JSON.parse(part.split('const TF_PROFILE_AUTH_T36_JS=')[1].split('\n')[0].replace(/;$/,''))
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined})
try{
 for(const kind of ['personal','business','ads']){
  const p=await browser.newPage()
  await p.route('**/*',r=>{
    const path=r.request().url()
    if(path.endsWith('/taskflow-communities'))return r.fulfill({json:{kind},headers:{'Access-Control-Allow-Origin':'*'}})
    if(path.includes('identitytoolkit'))return r.fulfill({json:{localId:'sample',email:'test@example.org',idToken:'test',refreshToken:'fake'},headers:{'Access-Control-Allow-Origin':'*'}})
    if(path.startsWith('https://example.test'))return r.fulfill({contentType:'text/html',body:'<div class="top-bar-left"></div>'})
    return r.abort()
  })
  await p.goto('https://example.test/')
  await p.addScriptTag({content:auth})
  await p.evaluate(async()=>{
   await TaskFlowFirebase.initialize()
   document.querySelector('#tfProfileEmail').value='test@example.org'
   document.querySelector('#tfProfilePassword').value='fake-password'
   document.querySelector('#tfProfileSignIn').click()
  })
  await p.waitForFunction(()=>!document.querySelector('#tfProfileSignIn').disabled)
  const access=await p.evaluate(()=>[TaskFlowFirebase.workspaceKind(),!!TaskFlowFirebase.getUser(),!!TaskFlowFirebase.workspaceUser()])
  assert.deepEqual(access,[kind==='ads'?undefined:kind,kind==='personal',kind!=='ads'])
  await p.close()
  console.log('PASS TaskFlow login',kind)
 }
} finally {await browser.close()}
