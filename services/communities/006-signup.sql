-- Additive only. No profile or consent is invented for an existing account.
create table tf_gt.signup_profiles (
  uid text primary key references tf_gt.account_roles(uid) on delete cascade,
  kind text not null check (kind in ('personal','business')),
  profile jsonb not null check (jsonb_typeof(profile)='object' and octet_length(profile::text)<=40000),
  revision integer not null default 1 check (revision>0),
  policy text,
  accepted_at timestamptz,
  updated_at timestamptz not null default now(),
  constraint signup_fields check (
    (kind='personal' and policy is null and accepted_at is null and profile ?& array['sleep','work','busy','goals','rest','buffer'])
    or (kind='business' and policy is not null and policy='gt-retiro30-paypal-v1' and accepted_at is not null
      and profile ?& array['name','slogan','activity','type','policy']
      and profile->>'type' in ('empresa','emprendimiento')
      and profile->>'policy'=policy
      and profile @> '{"representative":true,"taskflow":true,"paypal":true}'::jsonb)
  )
);
revoke all on tf_gt.signup_profiles from public;
alter table tf_gt.signup_profiles enable row level security;
-- The private server connects as table owner. No requests from client roles.
