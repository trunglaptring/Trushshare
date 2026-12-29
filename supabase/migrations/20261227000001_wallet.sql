-- All monetary amounts are integer VND. Only the RPCs can write.
create table public.wallet_orders (
  code text primary key default ('TS' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,16))),
  owner_id uuid not null default auth.uid() references public.profiles(id),
  amount integer not null check (amount between 10000 and 10000000),
  created_at timestamptz not null default now(),
  sepay_id bigint unique check (sepay_id > 0)
);
create table public.wallet_entries (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id),
  amount integer not null,
  kind text not null,
  job_id uuid references public.jobs(id),
  order_code text unique references public.wallet_orders(code),
  created_at timestamptz not null default now(),
  check ((kind='deposit' and amount>0 and order_code is not null and job_id is null)
    or (order_code is null and job_id is not null and
      ((kind='boost' and amount=-29000) or (kind='urgent' and amount=-49000))))
);
create index wallet_history on public.wallet_entries(owner_id,created_at desc);
create index wallet_promos on public.wallet_entries(job_id,kind,created_at desc) where job_id is not null;
alter table public.wallet_orders enable row level security;
alter table public.wallet_entries enable row level security;
revoke all on public.wallet_entries,public.wallet_orders from anon, authenticated, public;
grant select on public.wallet_entries,public.wallet_orders to authenticated;
grant insert(amount) on public.wallet_orders to authenticated;
create policy read_own_orders on public.wallet_orders for select to authenticated using (owner_id=auth.uid());
create policy create_own_orders on public.wallet_orders for insert to authenticated
  with check (owner_id=auth.uid() and sepay_id is null);
create policy read_own_entries on public.wallet_entries for select to authenticated using (owner_id=auth.uid());

create function public.settle_sepay(p_code text,p_amount integer,p_event bigint)
returns boolean language plpgsql security definer set search_path='' as $$
declare v_owner uuid;
begin
  update public.wallet_orders set sepay_id=p_event
    where code=p_code and amount=p_amount and sepay_id is null and p_event>0
    returning owner_id into v_owner;
  if not found then
    return exists(select 1 from public.wallet_orders where code=p_code and amount=p_amount and sepay_id=p_event);
  end if;
  insert into public.wallet_entries(owner_id,amount,kind,order_code)
    values(v_owner,p_amount,'deposit',p_code);
  return true;
end $$;
revoke all on function public.settle_sepay from public,anon,authenticated;
grant execute on function public.settle_sepay to service_role;

create function public.wallet_balance() returns bigint language sql stable security definer set search_path='' as $$
  select coalesce(sum(amount),0) from public.wallet_entries where owner_id=auth.uid()
$$;
revoke all on function public.wallet_balance from public,anon;
grant execute on function public.wallet_balance to authenticated;

create function public.buy_promotion(p_job uuid,p_kind text,p_request uuid,p_price integer)
returns text language plpgsql security definer set search_path='' as $$
declare v_user uuid:=auth.uid();
  cost integer:=case p_kind when 'boost' then 29000 when 'urgent' then 49000 end;
begin
  if v_user is null or cost is null or cost is distinct from p_price then return 'invalid'; end if;
  perform pg_advisory_xact_lock(hashtextextended(v_user::text,42));
  if exists(select 1 from public.wallet_entries where id=p_request and owner_id=v_user and job_id=p_job and kind=p_kind)
    then return 'ok'; end if;
  perform 1 from public.jobs j join public.channels c on c.id=j.channel_id
    join public.businesses b on b.id=c.business_id
    where j.id=p_job and j.status='open' and c.is_active and b.owner_id=v_user
    for update of j,c,b;
  if not found then return 'forbidden'; end if;
  if exists(select 1 from public.wallet_entries where job_id=p_job and kind=p_kind
    and created_at>now()-case when p_kind='urgent' then interval '24 hours' else interval '1 hour' end)
    then return 'active'; end if;
  if public.wallet_balance()<cost then return 'insufficient'; end if;
  insert into public.wallet_entries(id,owner_id,amount,kind,job_id)
    values(p_request,v_user,-cost,p_kind,p_job);
  return 'ok';
end $$;
revoke all on function public.buy_promotion from public,anon;
grant execute on function public.buy_promotion to authenticated;

create function public.current_promotions()
returns table(job_id uuid,kind text,started timestamptz,expires timestamptz)
language sql stable security definer set search_path='' as $$
  select e.job_id,e.kind,e.created_at,
    e.created_at+case when e.kind='boost' then interval '1 hour' else interval '24 hours' end
  from public.wallet_entries e join public.jobs j on j.id=e.job_id
  join public.channels c on c.id=j.channel_id
  where j.status='open' and c.is_active and e.created_at>
    now()-case when e.kind='boost' then interval '1 hour' else interval '24 hours' end
$$;
revoke all on function public.current_promotions from public;
grant execute on function public.current_promotions to anon,authenticated;
