import { fresh,sql,act,draft } from './fixtures.mjs'
import { standard, commercial } from './signup-model.mjs'
import { workspace } from '../accounts.mjs'
import assert from 'node:assert/strict'
try {
  await fresh()
  const choices = ['personal','business','ads']
  const race = await Promise.allSettled(choices.map(k=>workspace(sql,'new_user',k,k==='personal'?standard:k==='business'?commercial:undefined)))
  assert.equal(race.filter(x=>x.status==='fulfilled').length,1)
  for (const [u,kind] of [['otro','personal'],['aula','business'],['ads','ads']]) {
    assert.equal((await workspace(sql,u)).kind,kind)
    for(const type of choices)if(type!==kind)await assert.rejects(workspace(sql,u,type),/otro tipo/)
    await assert.rejects(act(u,'business'),/cambiar/)
    if(kind!=='business')for(const a of ['creator','wallet','save','publish','startBadge'])
      await assert.rejects(act(u,a,draft()),e=>e.status===403)
    if(kind!=='personal')for(const a of ['purchases','order','join','plan','library','progress','openAd'])
      await assert.rejects(act(u,a),e=>e.status===403)
    if(kind!=='ads'){
      for(const a of ['promotions','stats','checkTarget'])await assert.rejects(act(u,a),e=>e.status===403)
      await assert.rejects(sql`insert into public.taskflow_ads_advertiser_enrollment(owner_uid) values(${u})`,/ADS Manager/)
      await assert.rejects(sql`insert into public.taskflow_ads_drive_uploads values(${u})`,/ADS Manager/)
    }
  }
  assert.equal((await act('otro','home')).business,false)
  assert.deepEqual((await act('aula','home')).routines,[])
  assert.deepEqual(await act('ads','promotions'),[])
  console.log('PASS cuentas exclusivas, registro simultáneo, roles inmutables, campañas y archivos')
} finally {await sql.end()}
