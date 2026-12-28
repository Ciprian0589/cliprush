-- Profil social complet: cifre curente pe conexiune + istoric pentru grafice si antifrauda.
-- Se ruleaza INAINTE de a face deploy la api/social.js care scrie coloanele noi.
begin;

alter table public.social_connections
 add column if not exists account_type text,
 add column if not exists avatar_url text,
 add column if not exists followers integer check(followers is null or followers>=0),
 add column if not exists follows integer check(follows is null or follows>=0),
 add column if not exists media_count integer check(media_count is null or media_count>=0),
 add column if not exists avg_likes numeric(12,2) check(avg_likes is null or avg_likes>=0),
 add column if not exists avg_comments numeric(12,2) check(avg_comments is null or avg_comments>=0),
 add column if not exists engagement_rate numeric(6,3) check(engagement_rate is null or engagement_rate>=0),
 add column if not exists sampled_posts smallint check(sampled_posts is null or sampled_posts>=0),
 add column if not exists profile_synced_at timestamptz;

-- Istoricul nu are cheie straina catre social_connections: deconectarea sterge conexiunea,
-- dar seria temporala ramane. O crestere brusca de followeri se vede doar in istoric.
create table if not exists public.social_profile_snapshots(
 creator_id uuid not null references public.profiles(id) on delete cascade,
 provider text not null check(provider in ('instagram','tiktok')),
 captured_at timestamptz not null default now(),
 followers integer check(followers is null or followers>=0),
 follows integer check(follows is null or follows>=0),
 media_count integer check(media_count is null or media_count>=0),
 avg_likes numeric(12,2) check(avg_likes is null or avg_likes>=0),
 avg_comments numeric(12,2) check(avg_comments is null or avg_comments>=0),
 engagement_rate numeric(6,3) check(engagement_rate is null or engagement_rate>=0),
 sampled_posts smallint check(sampled_posts is null or sampled_posts>=0),
 primary key(creator_id,provider,captured_at)
);
create index if not exists snapshots_by_creator on public.social_profile_snapshots(creator_id,provider,captured_at desc);

alter table public.social_profile_snapshots enable row level security;
revoke all on public.social_profile_snapshots from public,anon,authenticated;
grant select,insert on public.social_profile_snapshots to service_role;

commit;

select has_table_privilege('service_role','public.social_profile_snapshots','INSERT') as poate_scrie_istoric,
       has_table_privilege('anon','public.social_profile_snapshots','SELECT') as anon_citeste;
