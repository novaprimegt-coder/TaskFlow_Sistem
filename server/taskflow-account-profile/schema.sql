-- V203 candidate. Do not apply in production until guardian verification and account erasure are reviewed.
begin;
create table if not exists public.taskflow_private_registration_v203 (
 uid text primary key,
 declared_age smallint not null check (declared_age between 13 and 120),
 minor_ever boolean not null,
 gender text check (gender in ('female','male','other','undisclosed')),
 country text check (country is null or country ~ '^[A-Z]{2}$'),
 region text check (region is null or char_length(region)<=100),
 location_consent boolean not null default false,
 guardian_requested_at timestamptz,
 created_at timestamptz not null default now()
);
create table if not exists public.taskflow_guardian_verified_v203 (
 uid text primary key references public.taskflow_private_registration_v203(uid) on delete cascade,
 approved_until timestamptz not null,
 verified_at timestamptz not null default now(),
 reviewer_reference text not null check (char_length(reviewer_reference) between 1 and 160)
);
alter table public.taskflow_private_registration_v203 enable row level security;
alter table public.taskflow_guardian_verified_v203 enable row level security;
revoke all on public.taskflow_private_registration_v203,public.taskflow_guardian_verified_v203 from public,anon,authenticated;
grant select,insert,update,delete on public.taskflow_private_registration_v203 to service_role;
grant select on public.taskflow_guardian_verified_v203 to service_role;
commit;
