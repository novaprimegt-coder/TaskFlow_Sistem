// Only verified Firebase claims and private server reads enter this path.
// A free profile cannot sign orders, handle money, grant roles or assert a plan.
export async function openFreeProfile(db, uid, claims, readRegistration) {
  if (!claims || claims.sub !== uid || claims.firebase?.sign_in_provider === 'anonymous') return
  const [row] = await db`select e.registration_country,role.kind from tf_gt.policy p join tf_gt.account_roles role on role.uid=${uid}
    left join public.taskflow_ads_advertiser_enrollment e on e.owner_uid=${uid}
    where p.singleton and p.communities and not exists(select 1 from tf_gt.people where uid=${uid})`
  if (!row) return
  const country = row.registration_country
  const phone = claims.phone_number
  if ((country && country !== 'GT') || (phone && !/^\+502\d{8}$/.test(phone))) return
  if (row.kind === 'ads') {
    if (country !== 'GT') return
  } else {
    if (!phone && !claims.firebase?.sign_in_provider) return
    const profile = await readRegistration().catch(() => null)
    if (profile?.country?.stringValue !== 'GT' || profile.locationConsent?.booleanValue !== true) return
  }
  const alias = 'Miembro ' + crypto.randomUUID().slice(0, 12)
  const source = country === 'GT' ? 'registration+ads' : phone ? 'registration+firebase-phone' : 'registration+firebase'
  await db`with added as (
    insert into tf_gt.people(uid,handle,account_country,channel_country,reviewed)
    select ${uid},${alias},'GT','GT',true from tf_gt.policy
    where singleton and communities and not exists (
      select 1 from public.taskflow_ads_advertiser_enrollment
      where owner_uid=${uid} and registration_country is not null and registration_country<>'GT'
    ) on conflict(uid) do nothing returning uid
  ) insert into tf_gt.audit(actor,action,ref,detail) select uid,'free_access',uid,${source} from added`
}
