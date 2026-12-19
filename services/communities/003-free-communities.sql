begin;
-- No se debe aplicar una segunda comisión a ventas de la política anterior.
do $$
begin
  if exists (select 1 from tf_gt.ledger where kind='sale' and dst='commission')
     or exists (select 1 from tf_gt.payouts) then
    raise exception 'Conciliar primero los retiros y comisiones anteriores';
  end if;
end $$;

create or replace view tf_gt.sellers as
  select p.uid,v.id bank_id from tf_gt.local_users p join tf_gt.verification v using(uid)
  where p.identity_verified and v.state='current' and v.sealed is not null and v.expires>now();

alter table tf_gt.offers add constraint free_community
  check (kind <> 'grupo' or (price is not distinct from 0 and mode is not distinct from 'free' and days is null));

-- Guardar bruto y comisión en centavos, con un único redondeo por retiro.
alter table tf_gt.payouts add column fee integer not null;
alter table tf_gt.payouts add constraint payout_fee
  check (fee = (30::bigint * amount + 50) / 100);
commit;
