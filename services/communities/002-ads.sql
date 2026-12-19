-- Prerequisite: the existing ADS service role and delivery tables.
begin;
create table tf_gt.targets(token uuid primary key,uid text,owner text,item uuid,version int,campaign text,creative text);
alter table tf_gt.targets enable row level security;
create function public.tf_gt_target(actor text,owner_id text,item_id uuid,edition int,category text,selection uuid default null,ad_id text default null,piece text default null)
returns boolean language plpgsql security definer set search_path=pg_catalog,tf_gt,pg_temp as $$
declare product_id uuid:=item_id; product_kind text:=category;
begin
 if category='reto' then
   select room into product_id from events where id=item_id and kind='challenge' and promotable
    and (now() at time zone 'America/Guatemala')::date between first_day and last_day;
   if product_id is null then return false; end if;
   product_kind:='grupo';
 end if;
 if not exists(select 1 from policy,offers o join local_users seller on seller.uid=o.creator
   where communities and promotions and o.id=product_id and o.version=edition and o.kind=product_kind and published and (not private or promote)
   and (o.price=0 or (sales and exists(select 1 from sellers where uid=o.creator)))
   and (o.creator=owner_id or exists(select 1 from promotion_grants g where g.uid=owner_id and g.item=o.id))
   and exists(select 1 from local_users where uid=owner_id)
   and exists(select 1 from local_users where uid=actor)) then return false; end if;
 if selection is not null then
   if not exists(select 1 from public.taskflow_ads_delivery_selections t join public.taskflow_ads_delivery_campaigns c using(campaign_id)
    where t.selection_token=selection and t.campaign_id=ad_id and c.owner_uid=owner_id and t.creative_id=piece and c.is_eligible) then return false; end if;
   insert into targets values(selection,actor,owner_id,item_id,edition,ad_id,piece);
 end if;
 return true;
end $$;
revoke all on function public.tf_gt_target from public;
-- Supabase can grant these roles EXECUTE directly through default privileges.
do $$ begin
 if exists(select 1 from pg_roles where rolname='anon') then
  revoke all on function public.tf_gt_target from anon;
 end if;
 if exists(select 1 from pg_roles where rolname='authenticated') then
  revoke all on function public.tf_gt_target from authenticated;
 end if;
end $$;
grant execute on function public.tf_gt_target to service_role;
commit;
