import assert from 'node:assert/strict'
import {standard,commercial} from './signup-model.mjs'
import {workspace,saveAvailability} from '../accounts.mjs'
import { fresh, sql, publish, act, sale } from './fixtures.mjs'
try{
  await fresh()
  for(const [type,profile] of [['personal',{}],['business',null],['business',{...commercial,taskflow:false}],['business',{...commercial,representative:false}],['business',{...commercial,policy:'obsolete'}],['business',{...commercial,paypal:false}],['business',{...commercial,type:'personal'}]]){
    await assert.rejects(workspace(sql,'invalid',type,profile),e=>e.status===422)
    assert.equal((await sql`select 1 from tf_gt.account_roles where uid='invalid'`).length,0)
  }
  const personal=await workspace(sql,'user_a','personal',standard)
  assert.deepEqual(personal,{kind:'personal',setup:standard,revision:1})
  assert.deepEqual(await workspace(sql,'user_a'),personal)
  const edits=await Promise.allSettled([20,45].map(buffer=>saveAvailability(sql,'user_a',{setup:{...standard,buffer},revision:1})))
  assert.equal(edits.filter(e=>e.status==='fulfilled').length,1)
  assert.equal(edits.find(e=>e.status==='rejected').reason.status,409)
  assert.equal((await workspace(sql,'user_a')).revision,2)
  assert.deepEqual(await workspace(sql,'otro'),{kind:'personal'})
  assert.equal((await saveAvailability(sql,'otro',{setup:standard,revision:0})).revision,1)
  for(const type of ['empresa','emprendimiento']){
    const data=await workspace(sql,type,'business',{...commercial,type,private:'ignore'})
    assert.deepEqual(data.setup,{...commercial,type})
    const [a]=await sql`select accepted_at,policy from tf_gt.signup_profiles where uid=${type}`
    assert(a.accepted_at && a.policy===commercial.policy)
    await workspace(sql,type,'business',{...commercial,name:'Replacement'})
    assert.deepEqual(await workspace(sql,type),data)
    await assert.rejects(saveAvailability(sql,type,{setup:standard,revision:1}),e=>e.status===403)
    await assert.rejects(workspace(sql,type,'personal',standard),e=>e.status===403)
  }
  const races=await Promise.allSettled(['personal','ads','business'].map(t=>workspace(sql,'one_user',t,t==='business'?commercial:standard)))
  assert.equal(races.filter(x=>x.status==='fulfilled').length,1)
  await sql`insert into tf_gt.signup_profiles(uid,kind,profile,policy,accepted_at) values('aula','business',${sql.json(commercial)},${commercial.policy},now())`
  const item=await publish({})
  const detail=await act('otro','detail',item)
  assert.equal(detail.seller,commercial.name)
  assert.equal(detail.slogan,commercial.slogan)
  assert.equal(detail.activity,commercial.activity)
  for (const field of ['paypal','taskflow','policy','setup','sleep','work','goals','accepted_at'])assert(!(field in detail))
  assert.deepEqual((await act('aula','creator')).brand,{name:commercial.name,slogan:commercial.slogan,activity:commercial.activity})
  await sale('otro',item)
  assert.equal((await act('otro','home')).routines[0].minutes,22)
  assert.equal((await sql`select relrowsecurity as enabled from pg_class where oid='tf_gt.signup_profiles'::regclass`)[0].enabled,true)
  assert.equal((await sql`select has_table_privilege('tf_test_only','tf_gt.signup_profiles','select') as allowed`)[0].allowed,false)
  console.log('PASS isolated profiles, transaction rollback, concurrent roles and revisions, business policy and private visibility')
} finally {await sql.end()}
