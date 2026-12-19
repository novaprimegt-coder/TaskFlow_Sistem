-- Existing authors retain their catalog. Group membership alone is not a business.
alter table tf_gt.people add column business boolean not null default false;
update tf_gt.people p set business=true where
 exists (select from tf_gt.drafts d where d.creator=p.uid and d.data->>'kind'<>'grupo')
 or exists (select from tf_gt.offers o where o.creator=p.uid and o.kind<>'grupo')
 or exists (select from tf_gt.orders o where o.creator=p.uid);
create table tf_gt.business_checks (
 uid text primary key references tf_gt.people(uid),
 reference uuid unique not null default gen_random_uuid(),
 subscription text unique, approval text, created timestamptz not null default now(),
 paid_until timestamptz, paid_at timestamptz, revoked_at timestamptz,
 amount_usd integer not null default 400 check(amount_usd=400),
 check ((paid_until is null)=(paid_at is null)),
 check (paid_until is null or subscription is not null)
);
revoke all on tf_gt.business_checks from public;
create view tf_gt.badges as select c.uid from tf_gt.business_checks c join tf_gt.people p using(uid)
 where p.business and p.active and c.paid_until > now() and c.revoked_at is null;
revoke all on tf_gt.badges from public;
