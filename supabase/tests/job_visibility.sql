begin;
do $$
declare
  buyer uuid:=gen_random_uuid();
  outsider uuid:=gen_random_uuid();
  business uuid:=gen_random_uuid();
  channel uuid:=gen_random_uuid();
  job uuid:=gen_random_uuid();
begin
  insert into auth.users(id,email) values(buyer,buyer||'@example.invalid'),(outsider,outsider||'@example.invalid');
  insert into public.profiles(id,full_name,display_name) values(buyer,'Visibility Test','Buyer'),(outsider,'Visibility Test','Other') on conflict do nothing;
  insert into public.businesses(id,owner_id,legal_name,brand_name,business_type,headquarters_address)
    values(business,buyer,'Test Store','Store Test','Cafe','Test Address');
  insert into public.channels(id,business_id,name,slug,store_address,district,city)
    values(channel,business,'Test location',channel::text,'Test Address','D1','HCM');
  insert into public.jobs(id,channel_id,title,role_type,description,employment_type,pay_rate_amount,pay_unit,schedule_summary,work_location,status)
    values(job,channel,'Test Barista','Barista','Prepare espresso beverages during evening shifts.','part_time',35000,'hourly','18:00-22:00','Test Address','open');
  insert into public.worker_profiles(user_id,bio,is_student) values(outsider,'Part time barista',true);
  set local role anon;
  assert exists(select from public.jobs where id=job);
  assert exists(select from public.channels where id=channel);
  assert exists(select from public.public_businesses where id=business);
  assert not exists(select from public.businesses where id=business);
  reset role;
  perform set_config('request.jwt.claim.sub',outsider::text,true);
  set local role authenticated;
  assert exists(select from public.jobs where id=job);
  insert into public.applications(job_id,worker_id,cover_note) values(job,outsider,'Available for all shifts');
  reset role;
  update public.jobs set status='paused' where id=job;
  set local role authenticated;
  assert not exists(select from public.jobs where id=job);
  assert not public.is_job_open_for_application(job);
  reset role;
  update public.jobs set status='open' where id=job;
  update public.channels set is_active=false where id=channel;
  set local role anon;
  assert not exists(select from public.jobs where id=job);
  reset role;
  update public.channels set is_active=true where id=channel;
  update public.businesses set verification_status='rejected' where id=business;
  set local role anon;
  assert not exists(select from public.jobs where id=job);
  assert not exists(select from public.public_businesses where id=business);
  assert not public.is_job_open_for_application(job);
end $$;
rollback;
