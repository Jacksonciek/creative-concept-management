-- Media processing queue (CLAUDE.md 6.7). The worker calls these with the service role.

-- Claims one job. Stale `processing` jobs (worker crashed) are reclaimed after 30 minutes.
create or replace function public.claim_next_media()
returns setof public.media
language sql
security definer
set search_path = ''
as $$
  update public.media m
  set status = 'processing', locked_at = now(), attempts = m.attempts + 1, error = null
  where m.id = (
    select q.id
    from public.media q
    where q.status = 'pending'
       or (q.status = 'processing' and q.locked_at < now() - interval '30 minutes')
    order by q.created_at
    for update skip locked
    limit 1
  )
  returning m.*;
$$;

revoke all on function public.claim_next_media() from public, anon, authenticated;
grant execute on function public.claim_next_media() to service_role;
