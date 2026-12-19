import { check } from './common.mjs'

export async function workspace(db, uid, requested) {
  if (requested !== undefined) {
    check(['business','personal','ads'].includes(requested), 'Tipo de cuenta inválido', 422)
    await db`insert into tf_gt.account_roles(uid,kind) values(${uid},${requested}) on conflict do nothing`
  }
  const [row] = await db`select kind from tf_gt.account_roles where uid=${uid}`
  check(row, 'Completa el registro de la cuenta')
  check(!requested || requested === row.kind, 'Esta cuenta ya tiene otro tipo. Usa un correo diferente.')
  return row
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
