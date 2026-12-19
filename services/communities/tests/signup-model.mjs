import assert from 'node:assert/strict'
import '../signup.js'
const m=globalThis.TaskFlowSignupModel
const block=(start,end,days=[...m.allDays])=>({start,end,days})
export const standard={sleep:[block('22:00','06:00')],rest:30,buffer:15,work:{mode:'none'},busy:[],goals:['Estudio']}
export const commercial={type:'empresa',name:'Aula de ejemplo',slogan:'Aprende hoy',activity:'Educación',representative:true,policy:m.policy,paypal:true,taskflow:true}
const start='2026-12-19'
const week=p=>m.week({...standard,...p},start)
assert.equal(week({})[0].free,915)
const normal={mode:'fixed',place:'fixed',shifts:[block('08:00','17:00')],flex:false,rest:60}
const busy=[{...block('12:00','13:00'),category:'meals'},{...block('17:30','19:00'),category:'study'}]
const first=week({work:normal,busy})[0]
assert.deepEqual(first.slots,[[360,480],[1140,1320]])
assert.equal(first.free,255)
assert.equal(first.largest,180)
const night={...normal,mode:'variable',shifts:[block('18:00','08:00',[5])]}
assert.equal(week({work:night})[0].free,735)
assert.equal(week({work:night})[1].free,915)
const turn={mode:'alternate',start:'08:00',anchor:start,place:'fixed',rest:120,flex:true,
  activities:['Leer'],breaks:[block('13:00','14:00')]}
const rotation=week({work:turn})
assert.equal(rotation[0].free,75)
assert.equal(rotation[1].free,675)
assert.equal(rotation[0].flex,60)
assert.equal(rotation[1].flex,0)
assert.equal(m.week({...standard,work:turn},'2026-12-26')[0].free,675)
assert.equal(week({work:{...turn,mode:'shift',on:12,off:36}})[0].free,75)
assert.equal(week({buffer:1440,rest:0})[0].free,0)
assert.equal(week({work:normal,busy,rest:0,buffer:0})[0].largest,180)
assert.equal(m.week(standard,start,[{start:'20:00',days:[6],length:60}])[0].free,855)
assert.equal(week({sleep:[block('23:00','07:00',[6,0]),block('22:00','06:00',[1,2,3,4,5])]})[0].free,975)
for(const bad of [null,{}, {...standard,rest:-2}, {...standard,sleep:[block('00:00','00:00')]},
  {...standard,work:{...turn,anchor:'2026-02-29'}},{...standard,work:{...turn,mode:'shift',off:0,on:2}},
  {...standard,work:{...turn,rest:null}},{...standard,goals:[]},{...standard,work:{...turn,breaks:[]}},
  {...standard,sleep:[block('25:10','10:00')]},{...standard,sleep:[block('17:00','19:00',[1])]}])
  assert.throws(()=>m.personal(bad),e=>e.status===422)
for(const change of [{type:'personal'},{type:''},{name:'   '},{name:'a@localhost'},{name:'TaskFlow Oficial'},
  {name:'Personal'},{slogan:' '},{activity:' '},{taskflow:false},{representative:0},{paypal:1},{policy:'v0'}])
  assert.throws(()=>m.brand({...commercial,...change}),e=>e.status===422)
assert.equal(m.brand({...commercial,type:'emprendimiento',uid:'other'}).uid,undefined)
console.log('PASS availability, overnight, periods, 24×24, rotating, overlapping, buffers, brand validation')
