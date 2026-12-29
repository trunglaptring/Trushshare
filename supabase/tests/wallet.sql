begin;
do $$
declare
  buyer uuid:=gen_random_uuid();
  outsider uuid:=gen_random_uuid();
  business uuid:=gen_random_uuid();
  channel uuid:=gen_random_uuid();
  job uuid:=gen_random_uuid();
  request_id uuid:=gen_random_uuid();
  code1 text;
begin
  insert into auth.users(id,email) values(buyer,buyer||'@example.invalid'),(outsider,outsider||'@example.invalid');
  insert into public.profiles(id,full_name,display_name) values(buyer,'Wallet Test','Buyer'),(outsider,'Wallet Test','Other') on conflict do nothing;
  insert into public.businesses(id,owner_id,legal_name,brand_name,business_type,headquarters_address)
    values(business,buyer,'Test Store','Store Test','Cafe','Test Address');
  insert into public.channels(id,business_id,name,slug,store_address,district,city)
    values(channel,business,'Test location',channel::text,'Test Address','D1','HCM');
  insert into public.jobs(id,channel_id,title,role_type,description,employment_type,pay_rate_amount,pay_unit,schedule_summary,work_location,status)
    values(job,channel,'Test Barista','Barista','Prepare espresso beverages during evening shifts.','part_time',35000,'hourly','18:00-22:00','Test Address','open');
  perform set_config('request.jwt.claim.sub',buyer::text,true);
  set local role authenticated;
  assert not has_function_privilege('public.settle_sepay(text,integer,bigint)','execute');
  assert not has_table_privilege('public.wallet_entries','insert');
  assert not has_column_privilege('public.wallet_orders','sepay_id','insert');
  assert public.buy_promotion(job,'boost',request_id,29000)='insufficient';
  insert into public.wallet_orders(amount) values(100000) returning code into code1;
  reset role;
  assert not public.settle_sepay(code1,50000,9999999999999);
  assert public.settle_sepay(code1,100000,9999999999999);
  assert public.settle_sepay(code1,100000,9999999999999);
  assert not public.settle_sepay(code1,100000,9999999999998);
  set local role authenticated;
  assert public.wallet_balance()=100000;
  assert public.buy_promotion(job,'boost',request_id,1)='invalid';
  assert public.buy_promotion(job,'boost',request_id,29000)='ok';
  assert public.buy_promotion(job,'boost',request_id,29000)='ok';
  assert public.buy_promotion(job,'boost',gen_random_uuid(),29000)='active';
  assert public.buy_promotion(job,'urgent',gen_random_uuid(),49000)='ok';
  assert public.wallet_balance()=22000;
  perform set_config('request.jwt.claim.sub',outsider::text,true);
  assert public.wallet_balance()=0;
  assert not exists(select from public.wallet_entries where owner_id=buyer);
  assert public.buy_promotion(job,'urgent',gen_random_uuid(),49000)='forbidden';
  set local role anon;
  assert (select count(*) from public.current_promotions() where job_id=job)=2;
  assert not has_function_privilege('public.buy_promotion(uuid,text,uuid,integer)','execute');
end $$;
rollback;
