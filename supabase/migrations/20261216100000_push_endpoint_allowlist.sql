create or replace function public.check_push_endpoint_host()
returns trigger language plpgsql set search_path = '' as $$
declare host text;
begin
  host := lower((regexp_match(new.endpoint, '^https://([^/]+)'))[1]);
  if host is null then
    raise exception 'push endpoint host is missing';
  end if;
  if not (
    host = 'fcm.googleapis.com'
    or host like '%.push.googleapis.com'
    or host = 'updates.push.services.mozilla.com'
    or host = 'web.push.apple.com'
    or host like '%.notify.windows.com'
    or host like '%.wns.windows.com'
  ) then
    raise exception 'unsupported push endpoint';
  end if;
  return new;
end $$;

delete from public.push_subscriptions
where not (
  lower((regexp_match(endpoint, '^https://([^/]+)'))[1]) = 'fcm.googleapis.com'
  or lower((regexp_match(endpoint, '^https://([^/]+)'))[1]) like '%.push.googleapis.com'
  or lower((regexp_match(endpoint, '^https://([^/]+)'))[1]) = 'updates.push.services.mozilla.com'
  or lower((regexp_match(endpoint, '^https://([^/]+)'))[1]) = 'web.push.apple.com'
  or lower((regexp_match(endpoint, '^https://([^/]+)'))[1]) like '%.notify.windows.com'
  or lower((regexp_match(endpoint, '^https://([^/]+)'))[1]) like '%.wns.windows.com'
);

create trigger push_subscriptions_endpoint_host
before insert or update of endpoint on public.push_subscriptions
for each row execute function public.check_push_endpoint_host();
