-- Required by api/social.js to check the creator role.
grant select (id,account_role) on public.profiles to service_role;
