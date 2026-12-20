// Verificar el recorrido completo de un visitante en la versión publicada.
// No iniciar sesión, seleccionar publicidad facturable, confirmar eventos ni abrir destinos.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const site='https://novaprimegt-coder.github.io/TaskFlow_Sistem/'
const browser=await chromium.launch({channel:'chrome',headless:true})
const p=await browser.newPage({viewport:{width:360,height:780},hasTouch:true,isMobile:true,
 timezoneId:'America/Guatemala',locale:'es-GT',serviceWorkers:'block'})
const blocked=[],requests=[],errors=[]
let approved=[]
try{
 await p.addInitScript(()=>{
  localStorage.setItem('taskflow_policy_acceptance','2026-12-08.v213')
  localStorage.setItem('taskflow_permissions_intro_v53','done')
  localStorage.setItem('taskflow_location_decision_v52','device-timezone')
 })
 p.on('pageerror',e=>errors.push(e.name))
 await p.route('**/taskflow-ads-delivery/**',async route=>{
  const r=route.request()
  const path=new URL(r.url()).pathname
  if(path.endsWith('/general/v1')&&r.method()==='POST'&&!r.headers().authorization&&r.postData()==='{}')return route.continue()
  blocked.push(path.split('/').pop())
  return route.abort()
 })
 p.on('response',r=>{
  const path=new URL(r.url()).pathname
  if(path.endsWith('/general/v1')||path.includes('/taskflow-ads-rendition-')||path.endsWith('/taskflow-ads-bridge.js')){
   requests.push([path.split('/').slice(3,5).join('/'),r.status(),Math.round(Date.now()-start)])
  }
 })
 const start=Date.now()
 const inventory=p.waitForResponse(r=>r.url().endsWith('/general/v1')&&r.ok(),{timeout:45000})
 await p.goto(site+'?ads-check='+start,{waitUntil:'commit'})
 const result=await (await inventory).json()
 approved=result.items
 assert.ok(approved.some(x=>x.piece.ads[0].placement==='entry'),'Sin inventario general de inicio')
 assert.ok(approved.every(x=>!x.selectionToken))
 async function visible(slot){
  const selector=slot==='entry'?'#tfEntryAdV56[open]':'#tfInteractionAdV57[open]'
  await p.waitForFunction(sel=>{
   const box=document.querySelector(sel),media=box?.querySelector('video,img')
   if(!media||document.getElementById('tfEntryCover')||box.querySelector('.tf158-promo'))return false
   const r=media.getBoundingClientRect()
   if(r.width<120||r.height<210||!box.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)))return false
   return media.tagName==='VIDEO'?media.currentTime>1.25&&!media.paused&&media.readyState>=2:media.complete&&media.naturalWidth>0
  },selector,{timeout:20000})
  const actual=await p.locator(selector).evaluate((box,slot)=>{
   const media=box.querySelector('video,img')
   const x=(slot==='entry'?window.TaskFlowEntryAdV56:window.TaskFlowInteractionAdV57).getCreative()
   return {cid:x.campaignId,id:x.creativeId,code:x.adCode,src:x.src,type:x.type,
     label:box.querySelector('.tf159-ad-label').textContent,seconds:media.currentTime,
     width:media.videoWidth||media.naturalWidth,height:media.videoHeight||media.naturalHeight}
  },slot)
  assert.ok(approved.some(({piece,adCode})=>adCode===actual.code&&actual.label.includes(adCode)&&
   piece.status==='active'&&piece.approvalStatus==='approved'&&piece.campaignId===actual.cid&&
   piece.ads.some(ad=>ad.id===actual.id&&ad.placement===slot&&ad.src===actual.src)))
  assert.ok(actual.width>=1080&&actual.height>=1920)
  console.log('PASS visible',slot,actual.type,actual.width,actual.height,Math.round(1000*actual.seconds),'ms played')
  return actual
 }
 const entry=await visible('entry')
 await p.locator('#tfEntryAdV56[open] button.tf159-ad-continue').click({timeout:20000})
 if(approved.some(x=>x.piece.ads[0].placement==='interaction'&&x.piece.campaignId!==entry.cid)){
  // Superficie inerte de prueba para no accionar controles reales de TaskFlow.
  await p.evaluate(()=>{
   const b=document.createElement('button')
   b.id='tfPlaybackProbe'
   b.style='position:fixed;top:100px;left:32px;z-index:2147483600;width:44px;height:44px'
   document.body.appendChild(b)
  })
  for(let i=0;i<10;i++)await p.locator('#tfPlaybackProbe').tap({timeout:3000})
  const second=await visible('interaction')
  assert.notEqual(second.code,entry.code)
  assert.notEqual(second.cid,entry.cid)
 }
 assert.deepEqual(blocked,[])
 assert.deepEqual(errors,[])
 console.log('PASS published TaskFlow',new Set(approved.map(x=>x.piece.campaignId)).size,'campaigns, no billable calls')
}finally{
 console.log('Transport',JSON.stringify(requests),'errors',errors,'blocked',blocked)
 console.log('Playback state',await p.evaluate(()=>({
   version:window.TaskFlowADS?.version,mode:window.TaskFlowFirebase?.getMode?.(),
   permitted:window.TaskFlowNoAds?.canShowAds?.(),catalog:window.TaskFlowADS?.connection?.().adsLoaded,
   promo:window.TaskFlowEntryAdV56?.isPromo?.(),tap:window.TaskFlowInteractionAdV57?.getCount?.(),
   covered:!!document.getElementById('tfEntryCover'),gate:!!document.querySelector('#tfPermissionGateT52:not([hidden])')
 })).catch(()=>null))
 await browser.close()
}
