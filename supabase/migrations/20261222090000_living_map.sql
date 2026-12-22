create table public.map_stories (
  id uuid primary key,
  story text not null check (char_length(btrim(story)) between 1 and 8000),
  signature text not null default '' check (char_length(signature) <= 40),
  place text not null check (char_length(btrim(place)) between 1 and 120),
  lng numeric(6,2) not null check (lng between -180 and 180),
  lat numeric(5,2) not null check (lat between -85 and 85),
  categories text[] not null default '{}',
  status text not null default 'published' check (status in ('published','hidden','removed')),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create index map_stories_bounds on public.map_stories (lng, lat) where status = 'published';
create index map_stories_newest on public.map_stories (created_at desc, id desc) where status = 'published';
alter table public.map_stories enable row level security;
revoke all on public.map_stories from anon, authenticated;
grant select (id,story,signature,place,lng,lat,categories,created_at) on public.map_stories to anon, authenticated;
create policy "Published map stories are readable" on public.map_stories for select to anon, authenticated using (status = 'published');
grant all on public.map_stories to service_role;

create table public.map_story_ownership (
  story_id uuid primary key references public.map_stories(id) on delete cascade,
  removal_hash text not null check (removal_hash ~ '^[0-9a-f]{64}$'),
  fingerprint text not null check (fingerprint ~ '^[0-9a-f]{64}$'),
  consent_version text not null default 'public-map-v1' check (consent_version = 'public-map-v1')
);
alter table public.map_story_ownership enable row level security;
revoke all on public.map_story_ownership from anon, authenticated;
grant all on public.map_story_ownership to service_role;

create table public.map_story_reports (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references public.map_stories(id) on delete cascade,
  reporter_hash text not null check (reporter_hash ~ '^[0-9a-f]{64}$'),
  reason text not null check (reason in ('privacy','hate','spam','other')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  unique (story_id, reporter_hash)
);
alter table public.map_story_reports enable row level security;
revoke all on public.map_story_reports from anon, authenticated;
grant all on public.map_story_reports to service_role;

create function public.publish_map_story(story_id uuid, story_text text, story_signature text, place_name text,
  longitude numeric, latitude numeric, story_categories text[], token_hash text, content_fingerprint text)
returns uuid language plpgsql set search_path = '' as $$
declare existing public.map_story_ownership;
begin
  perform pg_advisory_xact_lock(hashtextextended(story_id::text, 2));
  select * into existing from public.map_story_ownership where map_story_ownership.story_id = publish_map_story.story_id;
  if found then
    if existing.removal_hash <> token_hash or existing.fingerprint <> content_fingerprint then raise exception 'submission_conflict'; end if;
    return story_id;
  end if;
  insert into public.map_stories(id,story,signature,place,lng,lat,categories)
    values(story_id,story_text,story_signature,place_name,round(longitude,2),round(latitude,2),story_categories);
  insert into public.map_story_ownership(story_id,removal_hash,fingerprint) values(story_id,token_hash,content_fingerprint);
  return story_id;
end;
$$;
revoke all on function public.publish_map_story(uuid,text,text,text,numeric,numeric,text[],text,text) from public, anon, authenticated;
grant execute on function public.publish_map_story(uuid,text,text,text,numeric,numeric,text[],text,text) to service_role;
