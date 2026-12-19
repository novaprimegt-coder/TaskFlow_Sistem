-- One Firebase identity, one immutable workspace. Admin sync alone is not an ADS enrollment.
-- Revert only the previous voluntary upgrade without products, sales, or a subscription.
update tf_gt.people p set business=false where p.business
 and exists(select from tf_gt.audit where actor=p.uid and action='business')
 and not exists(select from tf_gt.drafts where creator=p.uid)
 and not exists(select from tf_gt.offers where creator=p.uid)
 and not exists(select from tf_gt.orders where creator=p.uid)
 and not exists(select from tf_gt.business_checks where uid=p.uid);
create table tf_gt.account_roles (
 uid text primary key,
 kind text not null check (kind in ('personal','business','ads')),
 created_at timestamptz not null default now()
);
revoke all on tf_gt.account_roles from public;
insert into tf_gt.account_roles(uid,kind)
 select owner_uid,'ads' from public.taskflow_ads_advertiser_enrollment
 union select uid,'ads' from public.taskflow_ads_registered_users;
insert into tf_gt.account_roles(uid,kind)
 select uid,case when business then 'business' else 'personal' end from tf_gt.people
 on conflict do nothing;
insert into tf_gt.account_roles(uid,kind)
 select uid,'personal' from public.taskflow_admin_registered_users on conflict do nothing;
create function tf_gt.guard_workspace() returns trigger language plpgsql security definer
 set search_path=pg_catalog,tf_gt as $$
declare target text; assigned text;
begin
 target := to_jsonb(new)->>tg_argv[0];
 select kind into assigned from account_roles where uid=target;
 if tg_table_name='people' then
   if assigned is null then raise exception 'Cuenta sin tipo'; end if;
   new.business := assigned='business';
 elsif assigned is distinct from 'ads' then
   raise exception 'Se necesita una cuenta exclusiva de ADS Manager';
 end if;
 return new;
end $$;
create trigger workspace_people before insert or update of business,uid on tf_gt.people
 for each row execute function tf_gt.guard_workspace('uid');
create trigger workspace_advertiser before insert or update of owner_uid on public.taskflow_ads_advertiser_enrollment
 for each row execute function tf_gt.guard_workspace('owner_uid');
create trigger workspace_commercial before insert or update of uid on public.taskflow_ads_registered_users
 for each row execute function tf_gt.guard_workspace('uid');
create trigger workspace_campaign before insert or update of owner_uid on public.taskflow_ads_delivery_campaigns
 for each row execute function tf_gt.guard_workspace('owner_uid');
create trigger workspace_drive before insert or update of owner_uid on public.taskflow_ads_drive_uploads
 for each row execute function tf_gt.guard_workspace('owner_uid');
