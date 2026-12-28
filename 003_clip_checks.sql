-- ClipRush: manual observations, review queue and private audit trail.
begin;
create table if not exists public.clip_checks (
  id uuid primary key default gen_random_uuid(),
  clip_id uuid not null references public.clips(id),
  operator_id uuid not null references public.profiles(id),
  recorded_at timestamptz not null default clock_timestamp(),
  kind text not null check (kind in ('sample','review','approved','rejected')),
  note text not null check (length(note) between 5 and 500),
  views bigint, likes bigint, comments bigint, shares bigint,
  flags text[] not null default '{}'
);
alter table public.clip_checks enable row level security;
revoke all on public.clip_checks from public, anon, authenticated;
create index if not exists clip_checks_timeline on public.clip_checks(clip_id,recorded_at desc);
create or replace function public.cliprush(action_name text, payload jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
 u uuid := auth.uid();
 r text;
 cid uuid;
 platform_name text;
 clip_url text;
 ext text;
 amount bigint;
 rate integer;
 res jsonb;
 prev_status text; next_status text; reason text;
 prior public.clip_checks%rowtype;
 v bigint; l bigint; cm bigint; sh bigint;
 flags_arr text[]:='{}';
begin
 if u is null then raise exception 'Autentificare necesară'; end if;
 select account_role into r from public.profiles where id=u;
 if action_name='join' and r is null then
  r:=payload->>'role';
  if r is null or r not in ('creator','brand') or coalesce(length(trim(payload->>'name')),0) not between 2 and 80 then raise exception 'Profil invalid'; end if;
  insert into public.profiles(id,display_name,account_role) values(u,trim(payload->>'name'),r);
  if r='brand' then insert into public.brands(owner_id,name) values(u,trim(payload->>'name')); end if;
 elsif r is null then return jsonb_build_object('profile',null);
 elsif action_name='campaign' and r='brand' then
  amount:=(payload->>'budget')::bigint;
  rate:=(payload->>'rate')::integer;
  if amount not between 100 and 1000000000 or rate not between 1 and 1000000 or length(trim(payload->>'title')) not between 3 and 100 or length(trim(payload->>'brief')) not between 10 and 4000 then raise exception 'Campanie invalidă'; end if;
  insert into public.campaigns(brand_id,title,brief,status,budget_bani,base_rate_bani_per_1000)
  values((select id from public.brands where owner_id=u),trim(payload->>'title'),trim(payload->>'brief'),'pending',amount,rate) returning id into cid;
  foreach platform_name in array array['instagram','tiktok','facebook'] loop
   if payload->'platforms' ? platform_name then
    insert into public.campaign_platforms(campaign_id,platform,rate_bani_per_1000,minimum_views,cap_bani)
    values(cid,platform_name,nullif(payload->'platforms'->>platform_name,'')::integer,(payload->>'minimum')::integer,(payload->>'cap')::bigint);
   end if;
  end loop;
  if not exists(select 1 from public.campaign_platforms where campaign_id=cid) then raise exception 'Alege o platformă'; end if;
 elsif action_name='submit' and r='creator' then
  if payload->>'organic' is distinct from 'true' then raise exception 'Confirmă regulile de trafic organic.'; end if;
  cid:=(payload->>'campaign')::uuid;
  clip_url:=split_part(split_part(trim(payload->>'url'), '?',1),'#',1);
  if length(clip_url)>500 then raise exception 'Link prea lung'; end if;
  case
   when clip_url ~ '^https://(www[.])?instagram[.]com/(reel|p)/[a-zA-Z0-9_-]+/?$' then platform_name:='instagram';
   when clip_url ~ '^https://(www[.])?tiktok[.]com/@[a-zA-Z0-9._-]+/video/[0-9]+/?$' then platform_name:='tiktok';
   when clip_url ~ '^https://(www[.])?facebook[.]com/reel/[0-9]+/?$' then platform_name:='facebook';
   else raise exception 'Folosește linkul complet al clipului public'; end case;
  ext:=substring(rtrim(clip_url,'/') from '[^/]+$');
  perform 1 from public.campaigns c join public.campaign_platforms p on c.id=p.campaign_id where c.id=cid and c.status='active' and c.used_bani<c.budget_bani and p.platform=platform_name and (c.starts_at is null or c.starts_at<=now()) and (c.ends_at is null or c.ends_at>now()) for update of c;
  if not found then raise exception 'Campania nu acceptă acest clip'; end if;
  insert into public.clips(creator_id,campaign_id,platform,external_id,url) values(u,cid,platform_name,ext,clip_url);
 elsif action_name='moderate' and r='admin' then
  update public.campaigns set status=payload->>'status' where id=(payload->>'id')::uuid and ((status='pending' and payload->>'status' in ('active','rejected')) or (status='active' and payload->>'status' in ('paused','closed')) or (status='paused' and payload->>'status'='active'));
  if not found then raise exception 'Schimbare indisponibilă'; end if;
 elsif action_name in ('sample','review') and r='admin' then
  cid:=(payload->>'id')::uuid;
  select status into prev_status from public.clips where id=cid for update;
  if not found or prev_status not in ('pending','review','approved') then raise exception 'Clip indisponibil'; end if;
  if payload->>'expected' is distinct from prev_status or
    (payload->>'last') is distinct from (select h.id::text from public.clip_checks h where h.clip_id=cid order by h.recorded_at desc limit 1)
  then raise exception 'Date modificate. Actualizează pagina.'; end if;
  reason:=trim(coalesce(payload->>'note',''));
  if length(reason) not between 5 and 500 then raise exception 'Scrie o justificare de 5–500 caractere.'; end if;
  select * into prior from public.clip_checks h where h.clip_id=cid and h.kind='sample' order by h.recorded_at desc limit 1;
  if action_name='sample' then
    v:=(payload->>'views')::bigint;
    l:=nullif(payload->>'likes','')::bigint;
    cm:=nullif(payload->>'comments','')::bigint;
    sh:=nullif(payload->>'shares','')::bigint;
    if v is null or v not between 0 and 1000000000000 or least(l,cm,sh)<0 or greatest(l,cm,sh)>1000000000000 then raise exception 'Statistici invalide'; end if;
    if l>v then flags_arr:=array_append(flags_arr,'Mai multe aprecieri decât vizualizări.'); end if;
    if v>=50000 and l*1000<v then flags_arr:=array_append(flags_arr,'Sub 0,1% aprecieri la cel puțin 50.000 de vizualizări.'); end if;
    if prior.id is not null then
      if v<prior.views then flags_arr:=array_append(flags_arr,'Numărul de vizualizări a scăzut.'); end if;
      if v-prior.views>=10000 and (v-prior.views)*60>10000*extract(epoch from clock_timestamp()-prior.recorded_at) then flags_arr:=array_append(flags_arr,'Creștere de peste 10.000 de vizualizări pe minut între observații.'); end if;
      if v-prior.views>=10000 and (l-prior.likes)*1000 < v-prior.views then flags_arr:=array_append(flags_arr,'Creștere mare cu puține aprecieri noi.'); end if;
    end if;
    insert into public.clip_checks(clip_id,operator_id,kind,note,views,likes,comments,shares,flags)
    values(cid,u,'sample',reason,v,l,cm,sh,flags_arr);
    if cardinality(flags_arr)>0 then update public.clips set status='review' where id=cid; end if;
  else
    next_status:=payload->>'status';
    if next_status is null or next_status not in ('approved','rejected','review') or next_status=prev_status then raise exception 'Decizie invalidă'; end if;
    if next_status='approved' and (prior.id is null or payload->>'verified' is distinct from 'true') then raise exception 'Înregistrează o observație și verifică postarea înainte de aprobare.'; end if;
    update public.clips set status=next_status where id=cid;
    insert into public.clip_checks(clip_id,operator_id,kind,note) values(cid,u,next_status,reason);
  end if;
 elsif action_name is distinct from 'read' then raise exception 'Acțiune nepermisă'; end if;
 select jsonb_build_object('profile',(select to_jsonb(p) from public.profiles p where id=u),
 'campaigns',coalesce((select jsonb_agg(to_jsonb(c)||jsonb_build_object('brand',b.name,'platforms',(select jsonb_agg(to_jsonb(f)) from public.campaign_platforms f where f.campaign_id=c.id)) order by c.created_at desc) from public.campaigns c join public.brands b on c.brand_id=b.id where r='admin' or b.owner_id=u or (r='creator' and (c.status in ('active','closed') or exists(select 1 from public.clips x where x.creator_id=u and x.campaign_id=c.id)))),'[]'::jsonb),
 'clips',coalesce((select jsonb_agg(jsonb_build_object('id',x.id,'submitted_at',x.submitted_at,'url',x.url,'status',x.status,'title',c.title,'platform',x.platform,'views',(select m.views from public.clip_metrics m where m.clip_id=x.id order by observed_at desc limit 1)) || case when r='admin' then jsonb_build_object(
 'creator',(select p.display_name from public.profiles p where p.id=x.creator_id),
 'creator_id',x.creator_id,'checks',coalesce((select jsonb_agg(jsonb_build_object(
 'id',h.id,'kind',h.kind,'at',h.recorded_at,'note',h.note,'flags',h.flags,'views',h.views,
 'likes',h.likes,'comments',h.comments,'shares',h.shares,'by',op.display_name)
 order by h.recorded_at desc) from public.clip_checks h join public.profiles op on op.id=h.operator_id where h.clip_id=x.id),'[]'::jsonb))
 else '{}'::jsonb end order by x.submitted_at desc) from public.clips x join public.campaigns c on x.campaign_id=c.id join public.brands b on b.id=c.brand_id where r='admin' or x.creator_id=u or b.owner_id=u),'[]'::jsonb)) into res;
 return res;
end; $$;
commit;
select 'ClipRush checks ready' as result;
