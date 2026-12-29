begin;
do $$
declare
  store uuid;
  person uuid;
  tx uuid;
begin
  select t.business_id,t.worker_id,t.id into store,person,tx
  from public.work_transactions t
  join public.public_businesses b on b.id=t.business_id
  join public.worker_profiles w on w.user_id=t.worker_id
  where t.status='completed' and (select count(*) from public.feedbacks f where f.transaction_id=t.id)=2
  limit 1;
  assert tx is not null, 'Requires a completed transaction with both reviews';
  set local role anon;
  assert exists(select from public.public_reviews(store,'business'));
  assert exists(select from public.public_reviews(person,'worker'));
  assert not exists(select from public.public_reviews(store,'worker'));
  assert not exists(select from public.public_reviews(person,'business'));
  assert not exists(select from public.public_reviews(store,'other'));
  assert not exists(select from public.work_transactions where id=tx);
  assert not exists(select from public.feedbacks where transaction_id=tx);
  assert not has_table_privilege('anon','public.feedbacks','insert')
    or not exists(select from pg_policies where schemaname='public' and tablename='feedbacks'
      and cmd in ('ALL','INSERT') and roles && array['public','anon']::name[]);
end $$;
rollback;
