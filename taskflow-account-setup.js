/* TaskFlow 12.34. The draft stays in memory until the owner submits registration. */
;(() => {
  'use strict'
  if (window.TaskFlowAccountSetup) return
  const m=window.TaskFlowSignupModel
  if (!m) return
  const api='https://vgjpzvkfzahziwzwwkbx.supabase.co/functions/v1/taskflow-communities'
  const days=['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado']
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
  const byId=id=>document.getElementById(id)
  const today=(zone)=>{
    const parts=new Intl.DateTimeFormat('en-CA',{timeZone:zone,day:'2-digit',month:'2-digit',year:'numeric'}).formatToParts(new Date())
    return ['year','month','day'].map(key=>parts.find(x=>x.type===key).value).join('-')
  }
  const styles=`<style>
  :host{display:block;min-width:0;width:100%;color:#f1f8ff;--mint:#62eedb;--soft:#bed1e6;font:14px/1.45 system-ui;color-scheme:dark;text-align:left}
  *{box-sizing:border-box;min-width:0} :host([hidden]),[hidden]{display:none!important}
  .sheet{border:1px solid #30516d;border-radius:18px;background:linear-gradient(145deg,#102b42,#161c37 78%);padding:14px;display:grid;gap:13px;margin:0 0 16px}
  h3,p,fieldset{margin:0;padding:0;border:0} h3{font-size:18px;line-height:1.2;letter-spacing:-.4px}p,.hint,small{color:var(--soft);font-size:13px}
  b{color:white} label,legend{font-size:13px;font-weight:650} label{display:grid;gap:6px}
  .row{display:flex;align-items:center;gap:8px;justify-content:space-between}.columns{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
  input,select,textarea,button{font:inherit;color:inherit;max-width:100%;width:100%;border:1px solid #416581;border-radius:11px;padding:10px;background:#0b1a30;min-height:44px}
  input:not([type=checkbox]),textarea,select{font-size:16px}textarea{resize:vertical;min-height:80px}input[type=time]{padding-inline:6px;font-size:15px}input::placeholder,textarea::placeholder{color:#8aa5c2;font-size:14px}
  button{font-weight:700;font-size:13px;cursor:pointer;line-height:1.28;color:#c8e2fc}button.primary{background:linear-gradient(110deg,#68efd8,#66cbff);color:#072034;border:none}
  button:disabled{opacity:.62}button.small{padding:6px 9px;width:auto;min-height:36px;font-size:12px}button.remove{color:#ffc0b6}
  :focus-visible,.chip:focus-within{outline:2px solid #ffdb95;outline-offset:2px} h3:focus{outline:none}
  .eyebrow{font-size:11px;letter-spacing:1.5px;font-weight:800;color:var(--mint);text-transform:uppercase}
  .stack,fieldset{display:grid;gap:10px}.period{display:grid;gap:9px;padding-block:10px;border-block-start:1px solid #34516b}
  .tags{display:flex;gap:6px;flex-wrap:wrap}.week{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px}
  .chip{position:relative;display:flex;align-items:center;justify-content:center;cursor:pointer;font-size:12px;border:1px solid #47637e;border-radius:9px;padding:8px;min-height:37px;color:var(--soft)}
  .week .chip{padding:5px 0}.chip:has(:checked){background:#10475b;color:#abfff1;border-color:#4ddac7}
  .chip input{position:absolute;inset:0;height:100%;width:100%;min-height:0;opacity:0;margin:0;cursor:pointer}
  .choice{display:flex;gap:10px;align-items:flex-start;font-weight:500;cursor:pointer}
  .choice input{width:20px;height:20px;min-height:0;padding:0;flex:none;margin:1px 0 0;accent-color:var(--mint)}
  .note{padding:11px;background:#0d2035;border-radius:12px;display:grid;gap:6px;color:#c5ddef;font-size:13px}
  a{color:#85eadd} [role=alert]:empty{display:none} [role=alert]{color:#ffda9c;font-weight:600;font-size:13px}
  .bar{height:5px;background:#293f5b;border-radius:6px;overflow:hidden}.bar span{display:block;height:100%;background:linear-gradient(90deg,#59e8d1,#57c9ff)}
  summary{cursor:pointer;font-size:13px;padding:7px 0}summary strong{float:right;color:var(--mint)}details p{padding:3px 0 8px}
  .metric{font-size:23px;font-weight:800;color:var(--mint)}.metric small{display:block;font-size:12px;font-weight:500}
  @container (max-width:280px){.columns{grid-template-columns:1fr}.sheet{padding:10px}}
  :host{container-type:inline-size}
  dialog{color:inherit;padding:0;background:#0b1b30;border:1px solid #335b74;border-radius:20px;width:min(440px,96vw);max-height:90dvh;overflow:auto;overscroll-behavior:contain}
  dialog::backdrop{background:#000a}dialog>.sheet{margin:0}
  .sheet{background:linear-gradient(155deg,#102b43,#0b1b31 56%);padding:15px;border:1px solid #284961;gap:15px;box-shadow:inset 0 1px #ffffff0a}
  h3{font-size:20px;letter-spacing:-.5px}.bar{height:4px}
  fieldset.pickers{display:grid;gap:7px}.pickers legend{margin:0 0 9px;color:#d1e5fa;font-size:14px}
  .pick{display:flex;position:relative;align-items:center;gap:11px;padding:11px 12px;min-height:46px;border:1px solid #304f6b;border-radius:14px;background:#0b1e34;cursor:pointer;line-height:1.32}
  .pick b{font-size:14px;font-weight:650}.pick small{display:block;font-weight:450;margin-top:4px;font-size:12px}
  .pick:has(:checked){border-color:#4ce3d1;background:linear-gradient(110deg,#0a3e4a,#123247)}
  .pick:has(:checked) b{color:#87ffed}
  .pick input{appearance:none;min-height:0;flex:0 0 18px;width:18px;height:18px;margin:0;padding:0;border-radius:50%;border:1.5px solid #7c9ab9;cursor:pointer}
  .pick input:checked{box-shadow:inset 0 0 0 3px #0a3345;background:#60e9d7;border-color:#60e9d7}
  .pick:focus-within{outline:2px solid #74dcea;outline-offset:1px}
  .period{border:0;padding:0;gap:10px}.period+.period{padding-top:14px;border-top:1px solid #2a445a}
  .period .row:has(:only-child){display:none}

  .week .chip{min-height:40px}input,button,textarea{border-radius:13px}
  button.primary{min-height:47px;font-size:15px}button:only-child{width:100%}
  .chip,.pick,button{touch-action:manipulation}
  summary{padding:12px 0}details+details{border-top:1px solid #28435c}
  .note{background:#091a2f;border:1px solid #2d4a60;padding:14px}
  @container(max-width:295px){.sheet{padding:12px}.pick{padding:10px}.week .chip{font-size:11px}}
  </style>`
  const button=(action,label,style='')=>`<button type="button" data-do="${action}" class="${style}">${label}</button>`
  const input=(id,label,type,value='',attrs='')=>`<label>${label}<input type="${type}" id="${id}" value="${esc(value)}" ${attrs}></label>`
  const num=(id,label,value,max=1440)=>input(id,label,'number',value,`min="0" step="1" max="${max}" inputmode="numeric"`)
  const examples={
    fixed:'Entro y salgo a la misma hora los días que trabajo.',
    variable:'Por ejemplo, el lunes salgo a las 4 y el martes a las 6.',
    shift:'Repito un ciclo de trabajo y descanso, por ejemplo, 12 y 36 horas.',
    alternate:'Trabajo 24 horas y descanso las siguientes 24.'
  }
  const select=(id,label,items,current='')=>`<fieldset class="pickers" id="${id}"><legend>${label}</legend>
    ${Object.entries(items).map(([key,text])=>`<label class="pick"><input type="radio" name="${id}" value="${key}" ${key===current?'checked':''}><span><b>${esc(text)}</b>${id==='workMode'&&examples[key]?`<small>${examples[key]}</small>`:''}</span></label>`).join('')}</fieldset>`
  const tags=(key,items,list=[])=>`<div class="tags">${items.map(value=>`<label class="chip"><input type="checkbox" name="${key}" value="${value}" ${list.includes(value)?'checked':''}>${value}</label>`).join('')}</div>`
  const consent=(key,label)=>`<label class="choice"><input id="${key}" type="checkbox"><span>${label}</span></label>`
  const defaultBlock=(extra={})=>({start:'',end:'',days:[...m.allDays],...extra})
  const draft=()=>({sleep:[defaultBlock()],work:{mode:''},busy:[],rest:30,buffer:15,goals:[]})
  const ids=(key,i,part)=>key+i+'_'+part
  function periods(key,items,label,addLabel,optional=false) {
    return `<div class="stack">${items.map((item,i)=>{
      const id=part=>ids(key,i,part)
      const title=item.category?m.categories[item.category]:label
      return `<div class="period ${key}"><div class="row"><b>${title}</b>${optional||items.length>1?button('remove:'+key+':'+i,'Quitar','small remove'):''}</div>
       <div class="columns">${input(id('start'),key==='sleep'?'Me duermo':'Desde','time',item.start)}${input(id('end'),key==='sleep'?'Me levanto':'Hasta','time',item.end)}</div>
       <fieldset><legend>${key==='sleep'?'¿Qué noches sigues este horario?':'¿Qué días empieza este horario?'}</legend><div class="week">${m.allDays.map(d=>`<label class="chip"><input type="checkbox" name="${id('days')}" aria-label="${days[d]}" value="${d}" ${item.days.includes(d)?'checked':''}>${days[d].slice(0,2)}</label>`).join('')}</div></fieldset>
      </div>`
    }).join('')}${addLabel?button('add:'+key,'+ '+addLabel):''}</div>`
  }
  function job(w) {
    const shift=w.mode==='shift'||w.mode==='alternate'
    return select('workMode','¿Qué horario de trabajo tienes?',{...m.modes,variable:'Cambia según el día',shift:'Otros turnos rotativos',alternate:'Turno de 24 × 24'},w.mode)+(!w.mode||w.mode==='none'?'':`
      ${select('place','¿Dónde trabajas?',{fixed:'Lugar fijo',mobile:'Distintos lugares',remote:'En casa'},w.place)}
      ${shift?input('anchor','¿Qué día empiezas un turno?','date',w.anchor)+input('shiftStart','Hora de entrada','time',w.start)+
        (w.mode==='shift'?`<div class="columns">${num('on','Horas de turno',w.on,168)}${num('off','Horas libres',w.off,336)}</div>`:
          '<p>Se repiten 24 horas de trabajo y 24 libres a partir de esa referencia.</p>'):
        periods('shifts',w.shifts,'Trabajo','Añadir otro horario')}
      ${num('after','Minutos de descanso después del trabajo',w.rest)}
      ${select('flex','¿Puedes hacer alguna actividad personal en tus pausas?',{no:'No',yes:'Sí, en horarios específicos'},w.flex===true?'yes':w.flex===false?'no':'')}
      ${w.flex?'<p>Las pausas se cuentan aparte, solo mientras trabajas y fuera del descanso.</p><b>¿Qué puedes hacer?</b>'+tags('activities',m.activities,w.activities)+periods('breaks',w.breaks,'Pausa autorizada','Añadir pausa'):''}`)
  }
  function summary(plan) {
    const week=m.week(plan,today()), total=week.reduce((sum,x)=>sum+x.free,0)
    return `<div class="row"><div class="metric">${m.duration(total)}<small>Próximos 7 días</small></div><div class="metric">${m.duration(Math.round(total/7))}<small>Promedio diario</small></div></div>
      <p>Tiempo libre estimado después de reservar ${m.duration(plan.rest+plan.buffer)} al día para descanso e imprevistos. Toca un día para revisar tus horarios.</p>
      <div>${week.map(d=>`<details><summary><strong>${m.duration(d.free)}</strong>${days[d.day]} ${d.date.slice(-2)}</summary>
        <div class="bar"><span style="width:${100*d.free/1440}%"></span></div>
        <p>${d.slots.length?'Intervalos antes de la reserva diaria · '+d.slots.map(([a,b])=>m.time(a)+'–'+m.time(b)).join(', '):'Sin intervalos libres.'}<br>
        Bloque máximo utilizable · ${m.duration(d.largest)}${d.flex?'<br>Pausas laborales aparte · '+m.duration(d.flex):''}</p></details>`).join('')}</div>
      ${plan.work.flex?'<p>Pausas laborales · '+plan.work.activities.join(', ')+' · '+m.duration(week.reduce((a,d)=>a+d.flex,0))+' esta semana. No se suman al tiempo libre.</p>':''}
      <p>Objetivos · ${plan.goals.join(' · ')}</p>`
  }
  const brandHtml=()=>`<div class="eyebrow">Business · Guatemala</div><h3>Registra tu marca</h3>
    <p>Tu nombre comercial, eslogan y actividad aparecerán en tus publicaciones.</p>
    ${select('brandType','Tipo de marca',{empresa:'Empresa',emprendimiento:'Emprendimiento'})}
    ${input('brandName','Nombre visible de la marca','text','','maxlength="80" autocomplete="organization" placeholder="Ej. Estudio Norte"')}
    ${input('slogan','Eslogan','text','','maxlength="100" placeholder="Ej. Aprende a tu ritmo"')}
    <label>¿A qué se dedica tu marca?<textarea id="activity" maxlength="300" placeholder="Describe lo que ofreces"></textarea></label>
    ${consent('representative','Represento a esta empresa o emprendimiento. La cuenta será de uso comercial.')}
    <div class="note"><b>Comisiones por separado</b>
    <span>TaskFlow descuenta el 30 % del monto solicitado al retirar. El mínimo para solicitar un retiro es Q600.00.</span>
    <span>Por Q600.00, TaskFlow descuenta Q180.00. Quedan Q420.00 antes de cualquier tarifa externa.</span>
    <span>Cuando intervenga PayPal, su tarifa se aplica aparte y puede incluir un porcentaje y un cargo fijo según la operación.</span>
    <a href="https://www.paypal.com/gt/business/paypal-business-fees" target="_blank" rel="noopener noreferrer">Ver tarifas de PayPal Guatemala</a></div>
    ${consent('acceptFee','Acepto la comisión del 30 % de TaskFlow al retirar.')}
    ${consent('acceptPaypal','Acepto la tarifa adicional que corresponda a PayPal cuando se utilice.')}
    <p>El registro es gratuito. La edad y la región del responsable son privadas.</p>`
  let session=null, panel, editor
  function own(){
    const f=window.TaskFlowFirebase
    return f?.workspaceKind?.()==='personal'&&f?.getUser?.()?.uid===session?.uid?session:null
  }
  async function post(action,input) {
    const current=own()
    if(!current)throw Error('Inicia sesión con tu cuenta Personal.')
    const token=await window.TaskFlowFirebase.getIdToken(false)
    if(!token||current!==own())throw Error('La sesión cambió.')
    const response=await fetch(api,{method:'POST',cache:'no-store',credentials:'omit',
      headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({action,input}),
      signal:AbortSignal.timeout(12000)})
    const data=await response.json()
    if(current!==own())throw Error('La sesión cambió.')
    if(!response.ok)throw Error(data.error||'No se pudo guardar tu horario. Inténtalo de nuevo.')
    return data
  }
  function questionnaire(root, pane, edit=false) {
    let brandDraft=[],plan=draft(),step=0,type='personal',savedRevision=0,sending=false
    const at=id=>root.querySelector('#'+id)
    const value=id=>at(id)?.querySelector('input:checked')?.value??at(id)?.value??''
    const numeric=id=>at(id)?.valueAsNumber
    const selected=name=>Array.from(root.querySelectorAll('input[name="'+name+'"]:checked'),e=>e.value)
    const target=edit?root.querySelector('dialog'):root
    const list=k=>k==='sleep'||k==='busy'?plan[k]:plan.work[k]
    function collect(key) {
      list(key)?.forEach((v,i)=>{
        if(!at(ids(key,i,'start')))return
        v.start=value(ids(key,i,'start'));v.end=value(ids(key,i,'end'))
        v.days=selected(ids(key,i,'days')).map(Number)
      })
    }
    function capture(){
      if(type!=='personal')return
      if(step===0){
        collect('sleep');plan.rest=numeric('rest');plan.buffer=numeric('buffer')
      }else if(step===1){
        const w=plan.work
        collect('shifts');collect('breaks')
        if(at('anchor')){w.anchor=value('anchor');w.start=value('shiftStart')}
        if(at('on')){w.on=numeric('on');w.off=numeric('off')}
        if(at('place')){w.place=value('place');w.rest=numeric('after')}
        if(w.flex)w.activities=selected('activities')
      }else if(step===2){
        collect('busy');plan.goals=selected('goals')
      }
    }
    function body(){
      if(step===0)return `<p>Elige a qué hora te duermes y cuándo te levantas. Si duermes de noche, contamos hasta la mañana siguiente.</p>
        ${periods('sleep',plan.sleep,'Sueño','Otro horario para algunos días')}
        <b>Tiempo que quieres dejar libre cada día</b><div class="columns">${num('rest','Descanso (min)',plan.rest)}${num('buffer','Imprevistos (min)',plan.buffer)}</div>
        <p>Estos minutos se reservan antes de sugerirte rutinas. Podrás cambiarlos en Perfil.</p>`
      if(step===1)return job(plan.work)
      if(step===2)return `<p>Elige una actividad para indicar su horario. Si no tienes otras ocupaciones, pasa a tus metas.</p>
        <div class="tags">${Object.entries(m.categories).map(([k,v])=>button('busy:'+k,'+ '+v,'small')).join('')}</div>
        ${periods('busy',plan.busy,'Ocupación','',true)}
        <fieldset><legend>¿Qué quieres priorizar?</legend>${tags('goals',m.goals,plan.goals)}</fieldset>`
      return summary(plan)
    }
    function error(msg){
      const el=at('setupError')
      if(!el)return
      el.textContent=msg
      if(msg)el.scrollIntoView({block:'center'})
    }
    function show(focus=true) {
      if(!edit) pane.classList.toggle('tfSettingUp',type==='personal'&&step<3)
      if(type==='ads'){target.innerHTML='';return}
      const brand=type==='business'
      target.innerHTML=styles+'<section class="sheet">'+(brand?brandHtml():
        `<div class="row"><span class="eyebrow">Mi disponibilidad</span><span class="hint">${step+1} de 4</span></div>
        <div class="bar"><span style="width:${(step+1)*25}%"></span></div>
        <h3 tabindex="-1">${['Sueño y descanso','Trabajo y turnos','Ocupaciones y metas','Tu tiempo disponible'][step]}</h3>
        ${body()}`)+'<div id="setupError" role="alert"></div>'+
        (brand?'':`<div class="row">${step>0&&step<3?button('back','Atrás'):''}${step<3?button('next',step===2?'Ver mi semana':'Continuar','primary'):button('change','Modificar horarios')+ (edit?button('save','Guardar','primary'):'')}</div>`)+
        (edit?button('cancel','Cerrar sin guardar'):'')+'</section>'
      if(focus){
        if(edit)target.scrollTop=0
        else root.host.scrollIntoView({block:'start'})
        root.querySelector('h3')?.focus({preventScroll:true})
      }
    }
    root.addEventListener('input',()=>error(''))
    root.addEventListener('change',e=>{
      if(type!=='personal'||step!==1)return
      const key=e.target.name||e.target.id
      if(!['workMode','flex'].includes(key))return
      capture()
      const w=plan.work
      if(key==='workMode'){
        w.mode=value(key)
        if(!w.shifts)w.shifts=[defaultBlock({days:[1,2,3,4,5]})]
        if(w.rest==null)w.rest=0
      }else {
        w.flex=value(key)===''?undefined:value(key)==='yes'
        if(w.flex&&!w.breaks)w.breaks=[defaultBlock()]
      }
      show(false)
      at(key)?.querySelector('input:checked')?.focus({preventScroll:true})
    })
    root.addEventListener('click',async e=>{
      const b=e.target.closest('button[data-do]')
      if(!b||sending||type!=='personal')return
      const [action,key,index]=b.dataset.do.split(':')
      try{
        if(action==='cancel')return target.close()
        capture()
        if(action==='save'){
          const self=own()
          if(!self)return target.close()
          sending=true;b.disabled=true;b.textContent='Guardando…'
          try{
            const result=await post('availability',{revision:savedRevision,setup:m.personal(plan)})
            if(self!==own())return
            self.setup=result.setup;self.revision=result.revision
            target.close();updateButton()
          }finally{sending=false;b.disabled=false;b.textContent='Guardar'}
          return
        }
        if(action==='next'){
          if(step===0){
            m.sleep(plan.sleep)
            if(!Number.isInteger(plan.rest)||!Number.isInteger(plan.buffer)||plan.rest<0||plan.buffer<0||plan.rest+plan.buffer>1440)
              throw Error('Completa las reservas en minutos. No pueden superar 1,440 minutos al día.')
          }
          if(step===1)m.work(plan.work)
          if(step===2)plan=m.personal(plan)
          step++
        }else if(action==='back')step--
        else if(action==='change')step=0
        else if(action==='remove'){
          const [removed]=list(key).splice(Number(index),1)
          if(key==='sleep')plan.sleep[0].days=[...new Set([...plan.sleep[0].days,...removed.days])]
        }else if(action==='add'||action==='busy'){
          const targetList=action==='busy'?plan.busy:list(key)
          const unfinished=targetList.findIndex(block=>(action!=='busy'||block.category===key)&&(!block.start||!block.end))
          if(unfinished>=0){
            const part=targetList[unfinished].start?'end':'start'
            const field=at(ids(action==='busy'?'busy':key,unfinished,part))
            field?.focus();field?.scrollIntoView({block:'center'})
            throw Error('Completa este horario antes de añadir otro.')
          }
          if(targetList.length>=40)throw Error('Se alcanzó el máximo de horarios.')
          let next=action==='busy'?defaultBlock({category:key}):defaultBlock()
          if(key==='sleep'){
            const assigned=plan.sleep.flatMap(n=>n.days)
            let free=m.allDays.filter(d=>!assigned.includes(d))
            if(!free.length){
              const current=plan.sleep.find(n=>n.days.length>=2)
              if(!current)throw Error('Ya hay un horario para cada día.')
              free=current.days.length===7?[6,0]:[current.days.at(-1)]
              current.days=current.days.filter(day=>!free.includes(day))
            }
            next.days=free
          }
          targetList.push(next)
          show(false)
          at(ids(action==='busy'?'busy':key,targetList.length-1,'start')).scrollIntoView({block:'center'})
          return
        }
        show(['next','back','change'].includes(action))
      }catch(e){error(e.message)}
    })
    return {
      choose(kind){
        if(type==='personal'&&target.querySelector('.sheet'))capture()
        if(type==='business')brandDraft=[...target.querySelectorAll('input,textarea')].map(f=>[f.value,f.checked])
        type=kind;root.host.hidden=type==='ads'
        show(false)
        if(type==='business')target.querySelectorAll('input,textarea').forEach((f,i)=>{
          if(!brandDraft[i])return
          if(['radio','checkbox'].includes(f.type))f.checked=brandDraft[i][1]
          else f.value=brandDraft[i][0]
        })
      },
      open(profile){
        type='personal';plan=structuredClone(profile.setup||draft());savedRevision=profile.revision
        step=profile.setup?3:0
        show(false);target.showModal();target.scrollTop=0
      },
      reset(){brandDraft=[];type='personal';step=0;plan=draft();savedRevision=0;if(!edit)show(false)},
      name:()=>type==='business'?value('brandName').trim():byId('tfProfileName')?.value.trim()||'',
      read(){
        try{
          if(type==='business')return m.brand({type:value('brandType'),name:value('brandName'),slogan:value('slogan'),
            activity:value('activity'),representative:at('representative').checked,taskflow:at('acceptFee').checked,
            paypal:at('acceptPaypal').checked,policy:m.policy})
          if(type!=='personal'||step!==3)throw Error('Revisa tu disponibilidad antes de crear la cuenta.')
          return m.personal(plan)
        }catch(e){error(e.message);throw e}
      }
    }
  }
  function updateButton(){
    const box=byId('tfProfileUserBox')
    if(!box)return
    let anchor=byId('tfAvailability')
    if(!anchor){
      anchor=document.createElement('div');anchor.id='tfAvailability'
      const shadow=anchor.attachShadow({mode:'open'})
      shadow.innerHTML=styles+button('edit','Mi disponibilidad')+'<dialog aria-label="Mi disponibilidad"></dialog>'
      box.prepend(anchor)
      editor=questionnaire(shadow,null,true)
      shadow.querySelector('button').onclick=()=>{if(own())editor.open(own())}
      const dialog=shadow.querySelector('dialog')
      dialog.addEventListener('close',()=>{if(!dialog.open){editor.reset();dialog.replaceChildren()}})
    }
    const current=own()
    anchor.hidden=!current
    if(!current){
      const dialog=anchor.shadowRoot.querySelector('dialog')
      if(dialog.open)dialog.close()
    }else{
      const text=current.setup?m.duration(m.week(current.setup,today())[0].free)+' libres hoy':'Configurar'
      anchor.shadowRoot.querySelector('button').textContent='Mi disponibilidad · '+text
    }
  }
  function mount(pane,choices){
    const host=document.createElement('div')
    host.id='tfAccountDetails'
    choices.after(host)
    const shadow=host.attachShadow({mode:'open'})
    panel=questionnaire(shadow,pane)
    updateButton()
    return panel
  }
  function setSession(uid,kind,data){
    session=kind==='personal'?{uid,setup:data.setup||null,revision:data.revision||0}:null
  }
  function reset(){
    panel?.reset()
    const personal=document.querySelector('[name=tfAccountType][value=personal]')
    if(personal){personal.checked=true;personal.dispatchEvent(new Event('change',{bubbles:true}))}
  }
  document.addEventListener('taskflow:firebase-auth-changed',()=>{
    if(!own())session=null
    updateButton()
  })
  function capacity(routines,exclude){
    const profile=own()?.setup
    if(!profile)return []
    const reservations=(routines||[]).filter(r=>r.item!==exclude&&r.day&&!r.paused&&r.minutes>0&&r.schedule?.time&&r.schedule?.days?.length)
      .map(r=>({start:r.schedule.time,days:r.schedule.days,length:Math.min(r.minutes,1440)}))
    return m.week(profile,today('America/Guatemala'),reservations)
  }
  function suggestion(routines,id,length){
    if(!Number.isInteger(length)||length<=0)return ''
    const schedule=capacity(routines,id)
    if(!schedule.length)return ''
    const t=new Date().toLocaleTimeString('en-GB',{timeZone:'America/Guatemala',hourCycle:'h23',hour:'2-digit',minute:'2-digit'})
    const now=m.minutes(t)
    for(const [index,day] of schedule.entries()){
      if(day.free<length)continue
      for(const [a,b] of day.slots){
        const start=Math.max(a,index===0?now:0)
        if(start+length<=b)return `Para ${m.duration(length)} de práctica, tienes espacio ${index?days[day.day]+' '+day.date.slice(-2):'hoy'} a las ${m.time(start)}. Estimación según tu horario y tus rutinas programadas.`
      }
    }
    return `Tu semana no tiene un bloque continuo de ${m.duration(length)}. Revisa tus horarios antes de empezar. Tu descanso se mantiene reservado.`
  }
  function conflicts(routines,id,time,selected,length){
    const start=m.minutes(time)
    return capacity(routines,id).some(d=>selected.includes(d.day) &&
      (d.free<length || !d.slots.some(([a,b])=>a<=start&&b>=start+length)))
  }
  async function ready(){
    const r=await fetch(api+'/health',{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(9000)})
    const data=r.ok?await r.json():null
    if(!data?.ok||data.signup!==1)throw Error('REGISTRATION_SERVICE')
  }
  window.TaskFlowAccountSetup=Object.freeze({mount,setSession,reset,ready,suggestion,conflicts})
})()
