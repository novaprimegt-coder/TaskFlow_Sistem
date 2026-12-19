import { check } from './common.mjs'

// The account lock serializes subscriptions. Never grant from a browser return URL.
export async function badge({ s, u, me, cfg, ops, gt, a }) {
  check(gt && cfg.communities && me.business)
  const gateway = ops.businessPay
  check(gateway, 'Pagos de verificación en pausa', 409)
  if (a === 'startBadge') await s`insert into business_checks(uid) values(${u}) on conflict do nothing`
  const [r] = await s`select * from business_checks where uid=${u} for update`
  check(r && !r.revoked_at, 'Verificación no disponible', 409)
  if (!r.subscription) {
    check(a === 'startBadge')
    const sub = await gateway.create(r.reference)
    const link = sub.links?.find(x => x.rel === 'approve')?.href
    check(/^I-[A-Z0-9]+$/.test(sub.id || '') && /^https:\/\/www\.paypal\.com\//.test(link), 'Solicitud inválida', 409)
    await s`update business_checks set subscription=${sub.id},approval=${link} where uid=${u}`
    return { link }
  }
  const sub = await gateway.read(r.subscription)
  check(sub.id === r.subscription && sub.plan_id === gateway.plan && sub.custom_id === r.reference &&
    !sub.plan_overridden, 'Suscripción incorrecta', 409)
  if (sub.status === 'APPROVAL_PENDING' && a === 'startBadge') return { link:r.approval }
  const payment = sub.billing_info?.last_payment
  const paid = Date.parse(payment?.time)
  if (sub.status === 'ACTIVE' && payment?.amount?.currency_code === 'USD' && payment.amount.value === '4.00' &&
      paid <= Date.now() && paid > Date.now()-32*86400000 && (!r.paid_at || paid > +r.paid_at)) {
    const next = Date.parse(sub.billing_info.next_billing_time)
    check(next > paid && next <= paid+32*86400000, 'Revisa el período facturado', 409)
    await s`update business_checks set paid_at=${new Date(paid)},paid_until=${new Date(next)} where uid=${u}`
    return { paid: next > Date.now() }
  }
  if (['EXPIRED','CANCELLED'].includes(sub.status) && !(r.paid_until > new Date())) {
    await s`delete from business_checks where uid=${u}`
    return { expired:true }
  }
  return { paid: r.paid_until > new Date() }
}
export function paypalBusiness(client, secret, plan, request = fetch) {
  const origin = 'https://api-m.paypal.com'
  const back = 'https://novaprimegt-coder.github.io/TaskFlow_Sistem/#business'
  async function call(path, options) {
    const res = await request(origin+path, {...options, redirect:'error',signal:AbortSignal.timeout(8000)})
    check(res.ok,'No se pudo verificar PayPal. Reintenta sin pagar de nuevo.',503)
    return res.json()
  }
  async function api(path, options={}) {
    const token = await call('/v1/oauth2/token', {method:'POST',headers:{
      Authorization:'Basic '+btoa(client+':'+secret),'Content-Type':'application/x-www-form-urlencoded'
    },body:'grant_type=client_credentials'})
    return call('/v1/billing/'+path,{...options,headers:{Authorization:'Bearer '+token.access_token,
      'Content-Type':'application/json',...options.headers}})
  }
  return {
    plan,
    read: id => api('subscriptions/'+encodeURIComponent(id)),
    async create(reference) {
      const p = await api('plans/'+encodeURIComponent(plan))
      const cycle = p.billing_cycles?.[0], price = cycle?.pricing_scheme?.fixed_price
      check(p.id === plan && p.status === 'ACTIVE' && p.billing_cycles.length === 1 &&
        cycle.tenure_type === 'REGULAR' && cycle.frequency.interval_unit === 'MONTH' &&
        cycle.frequency.interval_count === 1 && cycle.total_cycles === 0 &&
        price?.currency_code === 'USD' && price.value === '4.00' &&
        Number(p.payment_preferences?.setup_fee?.value ?? 0) === 0 && !Number(p.taxes?.percentage),
        'El plan debe costar USD 4 al mes',409)
      return api('subscriptions',{method:'POST',headers:{'PayPal-Request-Id':reference},
        body:JSON.stringify({plan_id:plan,custom_id:reference,application_context:{
          shipping_preference:'NO_SHIPPING',user_action:'SUBSCRIBE_NOW',return_url:back,cancel_url:back}})})
    }
  }
}
