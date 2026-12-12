create schema if not exists chumchoo_private;
revoke all on schema chumchoo_private from public, anon, authenticated;
grant usage on schema chumchoo_private to authenticated;

create table public.player_profiles (
  player uuid primary key references auth.users on delete cascade default auth.uid(),
  name text not null check (char_length(name) between 1 and 80),
  age smallint not null check (age between 18 and 120),
  city text not null check (char_length(city) <= 100),
  country text not null check (country ~ '^[A-Z]{2}$'),
  activity jsonb not null default '[]' check (jsonb_typeof(activity) = 'array' and jsonb_array_length(activity) <= 8 and octet_length(activity::text) <= 2400),
  sharing boolean not null default false
);

create table public.player_links (
  first_player uuid not null references auth.users on delete cascade,
  second_player uuid not null references auth.users on delete cascade,
  kind text not null check (kind in ('friend', 'partner')),
  primary key (first_player, second_player),
  check (first_player < second_player)
);
create index player_links_second on public.player_links(second_player);
create table chumchoo_private.invites (
  owner uuid primary key references auth.users on delete cascade,
  code uuid not null unique default gen_random_uuid(),
  kind text not null check (kind in ('friend', 'partner')),
  expires timestamptz not null default (now() + interval '48 hours')
);
create table public.player_activities (
  id uuid primary key default gen_random_uuid(),
  sender uuid not null references auth.users on delete cascade,
  recipient uuid not null references auth.users on delete cascade,
  activity text not null check (activity in ('club', 'sauna', 'parapente', 'golf', 'bowling', 'billard', 'cinema', 'escape', 'balade', 'diner')),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  check (sender <> recipient)
);
create index player_activities_sender on public.player_activities(sender, created_at desc);
create index player_activities_recipient on public.player_activities(recipient, created_at desc);
create unique index player_activity_pending on public.player_activities(sender, recipient, activity) where status = 'pending';

alter table public.player_profiles enable row level security;
alter table public.player_links enable row level security;
alter table public.player_activities enable row level security;
alter table chumchoo_private.invites enable row level security;
revoke all on public.player_profiles, public.player_links, public.player_activities from anon, authenticated;
grant select, insert, update, delete on public.player_profiles to authenticated;
grant select on public.player_links, public.player_activities to authenticated;
create policy read_my_links on public.player_links for select to authenticated
  using ((select auth.uid()) in (first_player, second_player));
create policy read_shared_profiles on public.player_profiles for select to authenticated
  using (player = (select auth.uid()) or (sharing and exists (
    select 1 from public.player_links l
      where l.first_player = least(player, (select auth.uid())) and l.second_player = greatest(player, (select auth.uid()))
  )));
create policy create_my_profile on public.player_profiles for insert to authenticated with check (player = (select auth.uid()));
create policy edit_my_profile on public.player_profiles for update to authenticated using (player = (select auth.uid())) with check (player = (select auth.uid()));
create policy remove_my_profile on public.player_profiles for delete to authenticated using (player = (select auth.uid()));
create policy read_link_activities on public.player_activities for select to authenticated using (
  (select auth.uid()) in (sender, recipient) and exists (
    select 1 from public.player_links l
      where l.first_player = least(sender, recipient) and l.second_player = greatest(sender, recipient)
  )
);

create function chumchoo_private.invite(link_kind text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); token uuid;
begin
  if uid is null or link_kind is null or link_kind not in ('friend','partner') then raise exception 'Invitation invalide'; end if;
  insert into chumchoo_private.invites(owner, kind) values (uid, link_kind)
    on conflict(owner) do update set kind = excluded.kind, code = gen_random_uuid(), expires = now() + interval '48 hours'
    returning code into token;
  return token;
end;
$$;
create function chumchoo_private.join_link(token uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); inviter uuid; link_kind text;
begin
  if uid is null then raise exception 'Connexion requise'; end if;
  delete from chumchoo_private.invites where code = token and expires > now() and owner <> uid
    returning owner, kind into inviter, link_kind;
  if inviter is null then raise exception 'Code invalide, expiré ou déjà utilisé'; end if;
  insert into public.player_links(first_player, second_player, kind)
    values (least(uid, inviter), greatest(uid, inviter), link_kind)
    on conflict (first_player, second_player) do update set kind = excluded.kind;
end;
$$;
create function chumchoo_private.unlink(other_player uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null or other_player is null then raise exception 'Connexion requise'; end if;
  delete from public.player_links where first_player = least(uid, other_player) and second_player = greatest(uid, other_player);
  delete from public.player_activities
    where (sender = uid and recipient = other_player) or (sender = other_player and recipient = uid);
end;
$$;
create function chumchoo_private.propose(other_player uuid, outing text) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null or other_player is null then raise exception 'Connexion requise'; end if;
  perform 1 from public.player_links
    where first_player = least(uid, other_player) and second_player = greatest(uid, other_player) for update;
  if not found then raise exception 'Ce lien a été retiré'; end if;
  if (select count(*) from public.player_activities where sender = uid and recipient = other_player and status = 'pending') >= 5 then
    raise exception 'Cinq propositions sont déjà en attente pour ce contact';
  end if;
  insert into public.player_activities(sender, recipient, activity) values (uid, other_player, outing) on conflict do nothing;
end;
$$;
create function chumchoo_private.respond(proposal uuid, accept boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null or accept is null then raise exception 'Réponse invalide'; end if;
  update public.player_activities a set status = case when accept then 'accepted' else 'declined' end
    where a.id = proposal and a.recipient = uid and a.status = 'pending' and exists (
      select 1 from public.player_links l where l.first_player = least(a.sender, uid) and l.second_player = greatest(a.sender, uid)
    );
  if not found then raise exception 'Proposition indisponible'; end if;
end;
$$;
revoke all on all functions in schema chumchoo_private from public, anon;
grant execute on all functions in schema chumchoo_private to authenticated;

create function public.create_player_invite(link_kind text) returns uuid
language sql security invoker set search_path = '' as $$ select chumchoo_private.invite(link_kind) $$;
create function public.join_player_link(token uuid) returns void
language sql security invoker set search_path = '' as $$ select chumchoo_private.join_link(token) $$;
create function public.remove_player_link(other_player uuid) returns void
language sql security invoker set search_path = '' as $$ select chumchoo_private.unlink(other_player) $$;
create function public.propose_player_activity(other_player uuid, outing text) returns void
language sql security invoker set search_path = '' as $$ select chumchoo_private.propose(other_player, outing) $$;
create function public.reply_player_activity(proposal uuid, accept boolean) returns void
language sql security invoker set search_path = '' as $$ select chumchoo_private.respond(proposal, accept) $$;
revoke all on function public.create_player_invite(text), public.join_player_link(uuid), public.remove_player_link(uuid),
  public.propose_player_activity(uuid, text), public.reply_player_activity(uuid, boolean) from public, anon;
grant execute on function public.create_player_invite(text), public.join_player_link(uuid), public.remove_player_link(uuid),
  public.propose_player_activity(uuid, text), public.reply_player_activity(uuid, boolean) to authenticated;
