create table public.community_posters (
  id uuid primary key default gen_random_uuid(),
  group_hash text not null unique check (group_hash ~ '^[0-9a-f]{64}$'),
  kind text not null check (kind in ('story','quote')),
  story text not null check (char_length(btrim(story)) between 1 and 12000),
  signature text not null default '' check (char_length(signature) <= 40),
  quote_reference text not null default '',
  image_paths text[] not null check (cardinality(image_paths) between 1 and 24),
  contribution_count integer not null default 1 check (contribution_count > 0),
  created_at timestamptz not null default now()
);
create index community_posters_newest on public.community_posters (created_at desc, id desc);
create index community_posters_kind on public.community_posters (kind, created_at desc, id desc);
alter table public.community_posters enable row level security;
revoke all on public.community_posters from anon, authenticated;
grant select (id,kind,story,signature,quote_reference,image_paths,contribution_count,created_at) on public.community_posters to anon, authenticated;
grant all on public.community_posters to service_role;
create policy "Shared posters are publicly readable" on public.community_posters for select to anon, authenticated using (true);

create table public.community_submissions (
  id uuid primary key,
  poster_id uuid not null references public.community_posters(id) on delete cascade,
  submission_hash text not null check (submission_hash ~ '^[0-9a-f]{64}$'),
  contributor_hash text not null check (contributor_hash ~ '^[0-9a-f]{64}$'),
  consent_version text not null default 'public-gallery-v2' check (consent_version = 'public-gallery-v2'),
  created_at timestamptz not null default now()
);
create index community_submissions_contributor on public.community_submissions(poster_id,contributor_hash);
alter table public.community_submissions enable row level security;
revoke all on public.community_submissions from anon, authenticated;
grant all on public.community_submissions to service_role;

-- The group lock serializes concurrent submissions, so retries cannot add cards or counts.
create function public.publish_community_poster(submission_id uuid, fingerprint text, group_key text, contributor_key text,
  poster_kind text, poster_story text, poster_signature text, quote_ref text, paths text[])
returns jsonb language plpgsql set search_path = '' as $$
declare
  existing public.community_submissions;
  poster public.community_posters;
  kept boolean := false;
begin
  perform pg_advisory_xact_lock(hashtextextended(submission_id::text,0));
  select * into existing from public.community_submissions where id=submission_id;
  if found then
    if existing.submission_hash <> fingerprint then raise exception 'submission_conflict'; end if;
    return jsonb_build_object('id',existing.poster_id,'kept_images',false);
  end if;
  perform pg_advisory_xact_lock(hashtextextended(group_key,1));
  select * into poster from public.community_posters where group_hash=group_key;
  if not found then
    insert into public.community_posters(group_hash,kind,story,signature,quote_reference,image_paths)
    values(group_key,poster_kind,poster_story,poster_signature,quote_ref,paths) returning * into poster;
    kept := true;
  elsif not exists(select 1 from public.community_submissions where poster_id=poster.id and contributor_hash=contributor_key) then
    update public.community_posters set contribution_count=contribution_count+1 where id=poster.id;
  end if;
  insert into public.community_submissions(id,poster_id,submission_hash,contributor_hash)
    values(submission_id,poster.id,fingerprint,contributor_key);
  return jsonb_build_object('id',poster.id,'kept_images',kept);
end;
$$;
revoke all on function public.publish_community_poster(uuid,text,text,text,text,text,text,text,text[]) from public,anon,authenticated;
grant execute on function public.publish_community_poster(uuid,text,text,text,text,text,text,text,text[]) to service_role;

-- Only the submission function can reserve upload capacity; this table is never public.
create table public.community_submission_limits (
  scope text not null,
  window_start timestamptz not null,
  attempts integer not null default 0,
  primary key (scope, window_start)
);
alter table public.community_submission_limits enable row level security;
revoke all on public.community_submission_limits from anon, authenticated;
grant all on public.community_submission_limits to service_role;

create function public.reserve_community_submission(visitor_hash text)
returns boolean language plpgsql set search_path = '' as $$
declare
  hour_start timestamptz := date_trunc('hour', now());
  day_start timestamptz := date_trunc('day', now());
  visitor_attempts integer;
  daily_attempts integer;
begin
  if visitor_hash !~ '^[0-9a-f]{64}$' then return false; end if;
  perform pg_advisory_xact_lock(631824105);
  delete from public.community_submission_limits where window_start < now() - interval '2 days';
  select attempts into visitor_attempts from public.community_submission_limits where scope = visitor_hash and window_start = hour_start;
  select attempts into daily_attempts from public.community_submission_limits where scope = 'all' and window_start = day_start;
  if coalesce(visitor_attempts, 0) >= 5 or coalesce(daily_attempts, 0) >= 500 then return false; end if;
  insert into public.community_submission_limits(scope, window_start, attempts) values (visitor_hash, hour_start, 1)
    on conflict (scope, window_start) do update set attempts = public.community_submission_limits.attempts + 1;
  insert into public.community_submission_limits(scope, window_start, attempts) values ('all', day_start, 1)
    on conflict (scope, window_start) do update set attempts = public.community_submission_limits.attempts + 1;
  return true;
end;
$$;
revoke all on function public.reserve_community_submission(text) from public, anon, authenticated;
grant execute on function public.reserve_community_submission(text) to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('community-posters', 'community-posters', true, 2097152, array['image/png']) on conflict (id) do nothing;
-- No browser upload/update/delete policy: the Edge Function handles all writes.
