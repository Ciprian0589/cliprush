begin;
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
  cid:=(payload->>'campaign')::uuid;
  clip_url:=split_part(trim(payload->>'url'), '?',1);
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
 elsif action_name='review' and r='admin' then
  update public.clips set status=payload->>'status' where id=(payload->>'id')::uuid and status='pending' and payload->>'status' in ('approved','rejected');
  if not found then raise exception 'Clip indisponibil'; end if;
 elsif action_name is distinct from 'read' then raise exception 'Acțiune nepermisă'; end if;
 select jsonb_build_object('profile',(select to_jsonb(p) from public.profiles p where id=u),
 'campaigns',coalesce((select jsonb_agg(to_jsonb(c)||jsonb_build_object('brand',b.name,'platforms',(select jsonb_agg(to_jsonb(f)) from public.campaign_platforms f where f.campaign_id=c.id)) order by c.created_at desc) from public.campaigns c join public.brands b on c.brand_id=b.id where r='admin' or b.owner_id=u or (r='creator' and (c.status in ('active','closed') or exists(select 1 from public.clips x where x.creator_id=u and x.campaign_id=c.id)))),'[]'::jsonb),
 'clips',coalesce((select jsonb_agg(jsonb_build_object('id',x.id,'url',x.url,'status',x.status,'title',c.title,'platform',x.platform,'views',(select m.views from public.clip_metrics m where m.clip_id=x.id order by observed_at desc limit 1)) order by x.submitted_at desc) from public.clips x join public.campaigns c on x.campaign_id=c.id join public.brands b on b.id=c.brand_id where r='admin' or x.creator_id=u or b.owner_id=u),'[]'::jsonb)) into res;
 return res;
end; $$;
revoke all on function public.cliprush(text,jsonb) from public,anon;
grant execute on function public.cliprush(text,jsonb) to authenticated;
commit;
revoke all on public.profiles,public.brands,public.campaigns,public.campaign_platforms,public.clips,public.clip_metrics from anon,authenticated;
