begin;
create table if not exists public.social_connections(
 creator_id uuid not null references public.profiles(id) on delete cascade,
 provider text not null check(provider in ('instagram','tiktok')),
 external_id text not null,
 display_name text not null,
 credentials text not null,
 expires_at timestamptz not null,
 connected_at timestamptz not null default now(),
 primary key(creator_id,provider),
 unique(provider,external_id)
);
alter table public.social_connections enable row level security;
revoke all on public.social_connections from public,anon,authenticated;
grant select,insert,update,delete on public.social_connections to service_role;
commit;
select has_table_privilege('anon','public.social_connections','SELECT') as anon_read,
has_table_privilege('authenticated','public.social_connections','SELECT') as user_read,
has_table_privilege('service_role','public.social_connections','INSERT') as server_write;
