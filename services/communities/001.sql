-- Run once as a private owner, never via a mobile credential.
begin;
create schema tf_gt;
revoke all on schema tf_gt from public;
set local search_path=tf_gt,pg_catalog;
create table policy (
 singleton boolean primary key default true check(singleton), communities boolean not null default false,
 sales boolean not null default false, withdrawals boolean not null default false, promotions boolean not null default false,
 channel text check(channel in ('direct','play','card')), receiver text, support text, terms text,
 pay_weekdays int[] check(pay_weekdays <@ array[0,1,2,3,4,5,6]), release_days int check(release_days>=0), attribution_hours int check(attribution_hours>0),
 lifetime_terms text, periods text[] default array['once'], retention_days int check(retention_days>0)
);
insert into policy default values;
-- Only the trusted validation process can attest region, distribution and plan.
create table people (
 uid text primary key, attested_at timestamptz, handle text unique not null, description text default '',premium_source text, account_country text, channel_country text, channel text,
 reviewed boolean not null default false, premium_until timestamptz, identity_verified boolean not null default false,
 staff text[] not null default '{}', mfa_key text, active boolean not null default true
);
create view local_users as select * from people where account_country='GT' and channel_country='GT' and reviewed and active;
create table verification (
 id uuid primary key default gen_random_uuid(), uid text references people, sealed text, bank text, kind text, last4 text,
 state text not null default 'pending' check(state in ('pending','current','rejected','old')),
 created timestamptz default now(), expires timestamptz not null, reviewer text
);
create unique index current_bank on verification(uid) where state='current';
create view sellers as select p.uid,v.id bank_id from local_users p join verification v using(uid)
 where nullif(btrim(p.premium_source),'') is not null and p.premium_until>now() and p.identity_verified and v.state='current' and v.sealed is not null and v.expires>now();
create table audit (seq bigint generated always as identity primary key, actor text not null, action text not null, ref text, detail text, at timestamptz default now());
create table retries (uid text, action text, nonce uuid, fingerprint text, result jsonb, primary key(uid,action,nonce));
create table challenges_mfa(id uuid primary key default gen_random_uuid(), uid text, op text, fingerprint text, expires timestamptz, used boolean default false, tries int default 0);
create table assets(id uuid primary key default gen_random_uuid(), owner text, mime text, storage_key text unique, checked boolean default false, purpose text check(purpose in ('chat','cover','lesson','proof')), bytes int check(bytes>0));
create table drafts(id uuid primary key default gen_random_uuid(), creator text references people, data jsonb, updated timestamptz default now());
create table offers(id uuid primary key references drafts, creator text references people, kind text check(kind in ('curso','rutina','grupo','colección')),
 version int not null, published boolean default true, private boolean, promote boolean default false, official boolean default false,
 title text, topic text, price int check(price>=0), days int, mode text, summary jsonb, updated timestamptz default now());
create index by_topic on offers(topic,updated desc);
create index explore on offers(published,private,updated desc);
create table versions(id uuid references offers, version int, data jsonb not null, primary key(id,version));
create table bundle(id uuid,version int,position int, child uuid, edition int,primary key(id,version,child),unique(id,version,position),foreign key(id,version) references versions,foreign key(child,edition) references versions);
create table orders(id uuid primary key default gen_random_uuid(), buyer text references people, creator text references people, item uuid, version int,
 price int check(price>=0), channel text, receipt jsonb, state text, created timestamptz default now(),
 confirmed timestamptz, release_at timestamptz, released boolean not null default false, refunded int not null default 0 check(refunded between 0 and price),
 disputed boolean not null default false, cancelled boolean default false,foreign key(item,version) references versions);
create unique index waiting on orders(buyer,item) where state in ('pending','checking','review');
create index history on orders(buyer,created desc);
create index members_by_activity on orders(creator,created desc);
create index earnings on orders(creator,state,release_at);
create table payments(channel text, external_id text, event_id text, order_id uuid unique references orders, amount int, paid_at timestamptz, primary key(channel,external_id),unique(channel,event_id));
create table adjustments(external_id text primary key,order_id uuid references orders,amount int, reason text, at timestamptz default now());
create table grants(id uuid primary key default gen_random_uuid(), uid text, item uuid, version int, sale uuid unique references orders,foreign key(item,version) references versions);
create unique index free_access on grants(uid,item,version) where sale is null;
create table rights(uid text, item uuid, version int, source uuid references grants, starts timestamptz default now(), ends timestamptz, revoked boolean default false,primary key(uid,item,source),foreign key(item,version) references versions);
create index access_by_user on rights(uid,item,ends);
create view access_now as select distinct on(uid,item) * from rights where not revoked and starts<=now() and (ends is null or ends>now()) order by uid,item,version desc,starts desc;
create table enrollment(uid text, item uuid references offers, pinned boolean default false, paused boolean default false, schedule jsonb default '{}', cycle int default 1,started_at timestamptz, updated timestamptz default now(), primary key(uid,item));
create index routine_queue on enrollment(uid,pinned desc,updated desc);
create table progress(uid text, item uuid, cycle int, activity uuid, done boolean default false, linked boolean default false,
 seconds int default 0, rev int default 1, updated timestamptz default now(), primary key(uid,item,cycle,activity),foreign key(uid,item) references enrollment);
create index habits on progress(uid,linked) where linked;
create table bookmarks(uid text, name text, item uuid references offers, primary key(uid,name,item));
create table members(room uuid references offers, uid text references people, joined_at timestamptz default now(),role text default 'member', status text, muted boolean default false, restricted boolean default false, primary key(room,uid));
create index my_groups on members(uid,status);
create table invites(id uuid primary key default gen_random_uuid(),room uuid references offers, target text, expires timestamptz, accepted text);
create table room_settings(room uuid primary key references offers,rules text,locked boolean);
create table messages(id uuid primary key default gen_random_uuid(),room uuid references offers, uid text references people, body text, file uuid references assets, reply uuid references messages, pinned boolean default false, hidden boolean default false, created timestamptz default now());
create index chat on messages(room,created desc,id);
create index volume on messages(uid,created);
create table reactions(msg uuid references messages,uid text,primary key(msg,uid));
create table blocks(uid text,other text,primary key(uid,other));
create table events(id uuid primary key default gen_random_uuid(),room uuid references offers, kind text, title text, first_day date,last_day date, goal int, routine uuid references offers, method text,promotable boolean default false);
create table participation(event uuid references events,uid text,show_score boolean default false, answer text,primary key(event,uid));
create table scores(event uuid,uid text,activity uuid,cycle int,day date,primary key(event,uid,activity,cycle),foreign key(event,uid) references participation);
create table moderation(room uuid,actor text,target text,reason text,decision text,at timestamptz default now());
create table reports(id uuid primary key default gen_random_uuid(),uid text,kind text,target text, reason text, evidence jsonb, assignee text, resolution text, appeal text,created timestamptz default now());
create table outbox(id uuid primary key default gen_random_uuid(),uid text,topic text,ref text,body text,created timestamptz default now(),read_at timestamptz,unique(uid,topic,ref));
create index inbox on outbox(uid,created desc);
-- Every row posts two equal and opposite legs. Balance is derived, never overwritten.
create table ledger(seq bigint generated always as identity primary key,uid text,ref uuid,kind text,src text not null,dst text not null,amount int check(amount>0) not null,
 at timestamptz default now(), check(src<>dst), unique(ref,kind,src,dst));
create index statement on ledger(uid,seq desc);
create view balances as select uid,account,sum(delta)::bigint amount from ledger cross join lateral (values(src,-amount),(dst,amount)) legs(account,delta) group by uid,account;
create table settlements(day date,operator text,receipt_total bigint,refund_total bigint,payout_total bigint,external_fees bigint,fx_difference bigint,created timestamptz default now());
create table payouts(id uuid primary key default gen_random_uuid(),uid text references people,bank_id uuid references verification,amount int not null check(amount>=60000),
 state text,operator text, created timestamptz default now(), updated timestamptz default now(), reason text);
create index pay_queue on payouts(state,created);
create table transfers(id uuid primary key references payouts, reference text unique, paid_at timestamptz,amount int, proof uuid unique references assets);
create table differences(id uuid primary key default gen_random_uuid(),ref text,amount int,cause text,owner text,action text,created timestamptz default now(),resolved text);
create table clicks(token uuid primary key,uid text,owner text,item uuid,version int,campaign text,opened timestamptz,foreign key(item,version) references versions);
create table attribution(order_id uuid primary key references orders,token uuid references clicks);
create table promotion_grants(item uuid references offers,uid text references people,primary key(item,uid));
-- Private, parameterized input from the account/channel verifier only. The client cannot
-- submit credentials, select its country, promote itself to staff or grant itself Premium.
create function attest(
  account_id text, public_alias text, country_account text, country_channel text,
  distribution text, evidence_id text, observed_at timestamptz, plan_reference text default null,
  plan_through timestamptz default null
) returns boolean language plpgsql security invoker set search_path=pg_catalog,tf_gt as $$
begin
 if account_id is null or account_id !~ '^[A-Za-z0-9_-]{3,128}$'
    or public_alias is null or length(btrim(public_alias)) not between 1 and 65
    or evidence_id is null or evidence_id !~ '^[A-Za-z0-9_-]{3,128}$'
    or observed_at is null or observed_at>clock_timestamp()
    or coalesce(country_account,'') !~ '^[A-Z]{2}$' or coalesce(country_channel,'') !~ '^[A-Z]{2}$'
    or coalesce(distribution,'') not in ('direct','play','card')
    or (nullif(btrim(plan_reference),'') is null)<>(plan_through is null)
 then raise exception 'Invalid private account evidence'; end if;
 insert into people(uid,handle,account_country,channel_country,channel,reviewed,premium_source,premium_until,attested_at)
 values(account_id,btrim(public_alias),country_account,country_channel,distribution,country_account=country_channel,
        nullif(btrim(plan_reference),''),plan_through,observed_at)
 on conflict(uid) do update set handle=excluded.handle,account_country=excluded.account_country,
   channel_country=excluded.channel_country,channel=excluded.channel,reviewed=excluded.reviewed,
   premium_source=excluded.premium_source,premium_until=excluded.premium_until,attested_at=excluded.attested_at
 where people.attested_at is null or people.attested_at<excluded.attested_at;
 if not found then return false; end if;
 insert into audit(actor,action,ref,detail) values(session_user,'attest',account_id,evidence_id);
 return true;
end $$;
-- Remove the expired ciphertext, preserving the masked references of past payouts.
create function purge_expired() returns bigint language plpgsql security invoker set search_path=pg_catalog,tf_gt as $$
declare n bigint;
begin
 update verification set sealed=null,state='old' where expires<=now() and sealed is not null;
 get diagnostics n=row_count;
 delete from challenges_mfa where expires<=now();
 if n>0 then insert into audit(actor,action,detail) values(session_user,'purge_expired',n::text); end if;
 return n;
end $$;
create function immutable() returns trigger language plpgsql set search_path=pg_catalog as $$ begin raise exception 'append only'; end $$;
do $$ declare t text;begin
 foreach t in array array['ledger','versions','bundle','payments','adjustments','transfers','audit','moderation'] loop
 execute format('create trigger immutable before update or delete or truncate on %I for each statement execute function immutable()',t);end loop;
 for t in select tablename from pg_tables where schemaname='tf_gt' loop execute format('alter table %I enable row level security',t);end loop;
end $$;
revoke all on all tables in schema tf_gt from public;
revoke all on all functions in schema tf_gt from public;
revoke all on all sequences in schema tf_gt from public;
commit;
