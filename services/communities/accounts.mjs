import { check } from './common.mjs'
import './signup.js'

const model=globalThis.TaskFlowSignupModel
async function own(s, uid, kind) {
  if (kind==='ads') return {kind}
  const [row] = await s`select profile as setup,revision from tf_gt.signup_profiles where uid=${uid} and kind=${kind}`
  return {kind,...row}
}

export async function workspace(db, uid, requested, setup) {
  if (requested === undefined) {
    const [row] = await db`select kind from tf_gt.account_roles where uid=${uid}`
    check(row,'Completa el registro de la cuenta')
    return own(db,uid,row.kind)
  }
  check(['business','personal','ads'].includes(requested), 'Tipo de cuenta inválido', 422)
  return db.begin(async s => {
    const [added] = await s`insert into tf_gt.account_roles(uid,kind) values(${uid},${requested}) on conflict do nothing returning kind`
    const [row] = await s`select kind from tf_gt.account_roles where uid=${uid}`
    check(row?.kind === requested, 'Esta cuenta ya tiene otro tipo. Usa un correo diferente.')
    if (added && requested!=='ads') {
      const business = requested==='business'
      const profile = business ? model.brand(setup) : model.personal(setup)
      await s`insert into tf_gt.signup_profiles(uid,kind,profile,policy,accepted_at)
        values (${uid},${requested},${s.json(profile)},${business?model.policy:null},case when ${business} then now() end)`
    }
    return own(s,uid,requested)
  })
}

export async function saveAvailability(db, uid, input) {
  const profile = model.personal(input?.setup)
  check(Number.isSafeInteger(input.revision) && input.revision>=0,'Revisa tu versión',422)
  const row=await db.begin(async s=>{
    const [role]=await s`select kind from tf_gt.account_roles where uid=${uid} for update`
    check(role?.kind==='personal','Solo para cuentas personales')
    const rows=input.revision===0
      ? await s`insert into tf_gt.signup_profiles(uid,kind,profile) values(${uid},'personal',${s.json(profile)})
          on conflict do nothing returning revision`
      : await s`update tf_gt.signup_profiles set profile=${s.json(profile)},revision=revision+1,updated_at=now()
          where uid=${uid} and kind='personal' and revision=${input.revision} returning revision`
    check(rows.length,'El horario cambió en otro dispositivo. Vuelve a abrirlo antes de editar.',409)
    return rows[0]
  })
  return {setup:profile,revision:row.revision}
}

const marketing = new Set(['stats','promotions','checkTarget'])
const publishing = new Set(['creator','bio','bank','publish','save','withdrawOffer','wallet','payout','startBadge','confirmBadge'])
const buying = new Set(['catalog','order','purchases','receipt','sent','cancel','saves','bookmark','detail','join','library','lesson','plan','progress','repeat','openAd','participate','rejoin'])
export function permit(kind, action, p) {
  check(kind && action !== 'business', 'El tipo de cuenta no se puede cambiar')
  if (kind === 'ads' || marketing.has(action)) {
    check(kind === 'ads' && marketing.has(action), 'Acceso exclusivo de ADS Manager')
    return
  }
  if (publishing.has(action) || (action === 'upload' && ['lesson','cover'].includes(p.purpose)) ||
      (action === 'challenge' && ['bank','payout'].includes(p.op)))
    check(kind === 'business', 'Solo Business puede crear y vender productos')
  if (buying.has(action)) check(kind === 'personal', 'Esta función requiere una cuenta Personal')
}
