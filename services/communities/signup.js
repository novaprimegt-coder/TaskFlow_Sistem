// Shared by the browser and the account service. No storage, network or device identity here.
;(() => {
  'use strict'
  const policy = 'gt-retiro30-paypal-v1'
  const allDays = [1, 2, 3, 4, 5, 6, 0]
  const categories = { study:'Estudios', travel:'Transporte', meals:'Comidas', family:'Familia y hogar',
    nap:'Siesta', recovery:'Descanso', other:'Otras ocupaciones' }
  const modes = { none:'No trabajo', fixed:'Horario fijo', variable:'Variable por día',
    shift:'Turnos rotativos', alternate:'Turno de 24 × 24' }
  const goals = ['Organización','Estudio','Actividad física','Lectura','Proyectos','Bienestar','Otro']
  const activities = ['Leer','Estudiar','Escuchar audio','Tareas breves','Otras']
  function requireValue(ok, message) {
    if (!ok) throw Object.assign(new Error(message), {status:422})
  }
  function field(v, limit, label) {
    requireValue(typeof v === 'string' && v.trim().length <= limit && /[\p{L}\p{N}]/u.test(v) &&
      !/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(v), 'Revisa ' + label + '.')
    return v.trim().normalize('NFC')
  }
  function brand(v) {
    requireValue(['empresa','emprendimiento'].includes(v?.type), 'Elige Empresa o Emprendimiento.')
    const name = field(v.name, 80, 'el nombre visible de la marca')
    requireValue(!/^(personal|cuenta personal|taskflow\s*(oficial)?)$/i.test(name) && !name.includes('@'),
      'Usa el nombre comercial de tu marca.')
    const slogan = field(v.slogan, 100, 'el eslogan')
    const activity = field(v.activity, 300, 'la actividad de la marca')
    requireValue(v.representative === true, 'Confirma que representas a la marca.')
    requireValue(v.taskflow === true && v.paypal === true && v.policy === policy,
      'Lee y acepta ambas condiciones de comisión.')
    return {type:v.type, name, slogan, activity, representative:true, taskflow:true, paypal:true, policy}
  }
  const number = (v, min, max, name) => {
    requireValue(Number.isInteger(v) && v >= min && v <= max, 'Revisa ' + name + ' (' + min + ' a ' + max + ').')
    return v
  }
  const clock = v => {
    requireValue(typeof v==='string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(v), 'Completa las horas de inicio y fin.')
    return v
  }
  const minutes = t => Number(t.slice(0,2))*60+Number(t.slice(-2))
  const dayId = s => Math.floor(Date.parse(s+'T00:00:00Z')/86400000)
  const iso = n => new Date(n*86400000).toISOString().slice(0,10)
  function days(v) {
    requireValue(Array.isArray(v) && v.length && v.length<=7 && v.every(d=>Number.isInteger(d)&&d>=0&&d<=6)
      && new Set(v).size===v.length, 'Selecciona al menos un día para cada horario.')
    return [...v]
  }
  function interval(v) {
    const start=clock(v?.start), end=clock(v.end)
    requireValue(start!==end,'La hora de inicio y la de fin deben ser diferentes.')
    return {start,end,days:days(v.days)}
  }
  const blocks = (v, min=0) => {
    requireValue(Array.isArray(v) && v.length>=min && v.length<=40,'Revisa los bloques de horario.')
    return v.map(interval)
  }
  function choices(v, options, label) {
    requireValue(Array.isArray(v) && v.length && v.length<=options.length && v.every(x=>options.includes(x)),label)
    return [...new Set(v)]
  }
  function sleep(v) {
    const nights=blocks(v,1)
    const selected=nights.flatMap(n=>n.days)
    requireValue(selected.length===7 && new Set(selected).size===7, 'Asigna un solo horario de sueño a cada día de la semana.')
    return nights
  }
  function work(v) {
    requireValue(typeof v?.mode==='string' && Object.hasOwn(modes,v.mode),'Selecciona tu jornada laboral.')
    const out={mode:v.mode}
    if (out.mode==='none') return out
    requireValue(['fixed','mobile','remote'].includes(v.place),'Indica dónde trabajas.')
    out.place=v.place
    const rotating=['shift','alternate'].includes(out.mode)
    if (rotating) {
      requireValue(typeof v.anchor==='string' && /^\d{4}-\d\d-\d\d$/.test(v.anchor)
        && Number.isFinite(dayId(v.anchor)) && iso(dayId(v.anchor))===v.anchor, 'Indica una fecha de inicio válida para el turno.')
      out.anchor=v.anchor
      out.start=clock(v.start)
      out.on=out.mode==='alternate'?24:number(v.on,1,168,'las horas de turno')
      out.off=out.mode==='alternate'?24:number(v.off,1,336,'las horas libres entre turnos')
    } else out.shifts=blocks(v.shifts,1)
    out.rest=number(v.rest,0,1440,'los minutos de recuperación después del trabajo')
    requireValue(typeof v.flex==='boolean','Indica si tienes tiempo autorizado en el trabajo.')
    out.flex=v.flex
    if (v.flex) {
      out.activities=choices(v.activities,activities,'Elige qué puedes hacer durante tus pausas.')
      out.breaks=blocks(v.breaks,1)
    }
    return out
  }
  function other(v) {
    const times=blocks(v)
    return times.map((t,i)=>{
      const category=v[i].category
      requireValue(typeof category==='string' && Object.hasOwn(categories,category),'Elige el tipo de ocupación.')
      return {...t,category}
    })
  }
  function personal(v) {
    const nights=sleep(v?.sleep), job=work(v.work), busy=other(v.busy)
    const rest=number(v.rest,0,1440,'la reserva diaria de descanso')
    const buffer=number(v.buffer,0,1440,'el margen para imprevistos')
    requireValue(rest+buffer<=1440,'Las reservas superan un día completo.')
    return {sleep:nights,work:job,busy,rest,buffer,goals:choices(v.goals,goals,'Selecciona al menos un objetivo.')}
  }
  const duration = n => (n>=60?Math.floor(n/60)+' h':'')+(n>=60&&n%60?' ':'')+(n%60||!n?n%60+' min':'')
  const time = n => String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')
  // Wall-clock minutes. Recurring shifts are anchored to a known civil date, never to the current weekday.
  function week(profile, from, reservations=[], count=7) {
    const p=personal(profile), w=p.work
    const origin=dayId(from), size=count*1440, flags=new Uint8Array(size)
    const fill=(start,end,flag)=>{
      for(let t=Math.max(start,0);t<Math.min(size,end);t++)flags[t]|=flag
    }
    function repeat(items, flag, rest=0) {
      for(let d=-2;d<count;d++) {
        const weekday=new Date((origin+d)*86400000).getUTCDay()
        for(const item of items||[])if(item.days.includes(weekday)){
          const start=d*1440+minutes(item.start)
          const end=start+(item.length||((minutes(item.end)-minutes(item.start)+1440)%1440))
          fill(start,end,flag)
          if(rest)fill(end,end+rest,1)
        }
      }
    }
    repeat(p.sleep,1);repeat(p.busy,1);repeat(reservations,1)
    if(w.anchor) {
      const first=(dayId(w.anchor)-origin)*1440+minutes(w.start), cycle=(w.on+w.off)*60
      for(let start=first+Math.floor((-1440-first)/cycle)*cycle;start<size;start+=cycle) {
        const end=start+w.on*60
        fill(start,end,2);fill(end,end+w.rest,1)
      }
    } else repeat(w.shifts,2,w.rest)
    repeat(w.breaks,4)
    return Array.from({length:count},(_,d)=>{
      let raw=0, flex=0
      const slots=[]
      for(let i=0;i<1440;i++) {
        const bits=flags[d*1440+i]
        if(bits&1)continue
        if(bits&2){if(bits&4)flex++;continue}
        raw++
        if(slots.at(-1)?.[1]===i)slots.at(-1)[1]++
        else slots.push([i,i+1])
      }
      const free=Math.max(0,raw-p.rest-p.buffer)
      return {date:iso(origin+d),day:new Date((origin+d)*86400000).getUTCDay(),raw,free,flex,slots,
        largest:Math.min(free,Math.max(0,...slots.map(([a,b])=>b-a)))}
    })
  }
  globalThis.TaskFlowSignupModel=Object.freeze({policy,allDays,categories,modes,goals,activities,brand,personal,
    sleep,work,other,week,minutes,time,duration})
})()
