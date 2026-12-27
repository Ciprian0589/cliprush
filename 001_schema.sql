begin;
create table public.profiles (
 id uuid primary key references auth.users(id), display_name text not null,
 account_role text not null check(account_role in ('creator','brand','admin')),
 created_at timestamptz not null default now());
create table public.brands (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references public.profiles(id),
 name text not null, created_at timestamptz not null default now());
create table public.campaigns (
 id uuid primary key default gen_random_uuid(), brand_id uuid not null references public.brands(id),
 title text not null, brief text not null, requirements text[] not null default '{}', restrictions text[] not null default '{}', captions text[] not null default '{}',
 status text not null default 'draft' check(status in ('draft','pending','active','paused','closed','rejected')),
 budget_bani bigint not null check(budget_bani>0), used_bani bigint not null default 0 check(used_bani between 0 and budget_bani),
 base_rate_bani_per_1000 integer not null check(base_rate_bani_per_1000>0),
 starts_at timestamptz, ends_at timestamptz, check(ends_at>starts_at), created_at timestamptz not null default now());
create table public.campaign_platforms (
 campaign_id uuid references public.campaigns(id), platform text check(platform in ('tiktok','instagram','facebook')),
 rate_bani_per_1000 integer check(rate_bani_per_1000>0), minimum_views integer not null default 0 check(minimum_views>=0),
 cap_bani bigint check(cap_bani>0), primary key(campaign_id,platform));
create table public.clips (
 id uuid primary key default gen_random_uuid(), creator_id uuid not null references public.profiles(id),
 campaign_id uuid not null, platform text not null, external_id text not null, url text not null,
 status text not null default 'pending' check(status in ('pending','approved','rejected','review','archived')),
 submitted_at timestamptz not null default now(), unique(platform,external_id),
 foreign key(campaign_id,platform) references public.campaign_platforms(campaign_id,platform));
create table public.clip_metrics (
 clip_id uuid references public.clips(id), observed_at timestamptz not null default now(),
 views bigint not null check(views>=0), eligible_views bigint check(eligible_views between 0 and views),
 likes bigint check(likes>=0), primary key(clip_id,observed_at));
create index clips_by_creator on public.clips(creator_id,submitted_at);
create index clips_by_campaign on public.clips(campaign_id,platform);
create index campaigns_by_brand on public.campaigns(brand_id);
create index brands_by_owner on public.brands(owner_id);
alter table public.profiles enable row level security;
alter table public.brands enable row level security;
alter table public.campaigns enable row level security;
alter table public.campaign_platforms enable row level security;
alter table public.clips enable row level security;
alter table public.clip_metrics enable row level security;
commit;
