-- Only expose the review, never the underlying transaction or author identity.
create function public.public_reviews(p_target uuid, p_kind text, p_offset integer default 0)
returns table (
  review_id uuid, posted_on date, review_text text,
  as_agreed boolean, clear_communication boolean, work_again boolean
)
language sql stable security definer set search_path = '' as $$
  select f.id, (f.created_at at time zone 'Asia/Ho_Chi_Minh')::date,
    regexp_replace(f.comment,
      '[^[:space:]]+@[^[:space:]]+|[+]?([0-9][[:space:]().-]*){8,}|https?://[^[:space:]]+',
      '[đã ẩn liên hệ]', 'gi'),
    f.work_completed_as_agreed, f.communication_clear, f.would_work_again
  from public.feedbacks f
  join public.work_transactions t on t.id = f.transaction_id
  where t.status = 'completed' and (
    (p_kind = 'business' and t.business_id = p_target
      and f.author_role = 'worker' and f.author_id = t.worker_id and f.recipient_id = t.employer_id
      and exists (select 1 from public.public_businesses b where b.id = p_target))
    or
    (p_kind = 'worker' and t.worker_id = p_target
      and f.author_role = 'employer' and f.author_id = t.employer_id and f.recipient_id = t.worker_id
      and exists (select 1 from public.worker_profiles w where w.user_id = p_target))
  )
  order by f.created_at desc, f.id
  limit 11 offset greatest(p_offset,0)
$$;
revoke all on function public.public_reviews(uuid,text,integer) from public;
grant execute on function public.public_reviews(uuid,text,integer) to anon, authenticated;
