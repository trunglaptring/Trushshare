-- Keep the verified directory. Pending stores appear only while hiring.
create or replace view public.public_businesses as
select b.id, b.brand_name, b.business_type, b.verification_status,
       b.verified_at, b.created_at, b.short_description
from public.businesses b
where b.verification_status = 'verified'
   or (b.verification_status = 'pending' and exists (
     select 1 from public.channels c join public.jobs j on j.channel_id = c.id
     where c.business_id = b.id and c.is_active and j.status = 'open'
   ));

-- Avoid circular RLS between channels and jobs. Only disclose visibility.
create function public.is_channel_listed(p_channel_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.channels c join public.businesses b on b.id = c.business_id
    where c.id = p_channel_id and c.is_active
      and (b.verification_status = 'verified' or (
        b.verification_status = 'pending' and exists (
          select 1 from public.jobs j where j.channel_id = c.id and j.status = 'open'
        )
      ))
  );
$$;
revoke all on function public.is_channel_listed(uuid) from public;
grant execute on function public.is_channel_listed(uuid) to anon, authenticated;

alter policy "Active channels of verified businesses are viewable" on public.channels
  using (public.is_channel_listed(id) or public.is_business_owner(business_id) or public.is_admin());
alter policy "Active channels of verified businesses are viewable" on public.channels
  rename to "Listed channels are viewable by the public";

create or replace function public.is_job_open_for_application(p_job_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.jobs j where j.id = p_job_id
      and j.status = 'open' and public.is_channel_listed(j.channel_id)
  );
$$;

alter policy "Open jobs are viewable by public and all jobs by owner or admin" on public.jobs
  using ((status = 'open' and public.is_channel_listed(channel_id))
    or public.is_job_owner(id) or public.is_admin());
