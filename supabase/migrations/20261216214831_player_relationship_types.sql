alter table public.player_profiles
  add column display_name text check (display_name is null or char_length(display_name) between 2 and 24),
  add column avatar smallint check (avatar between 0 and 99);

alter table public.player_links
  add column invited_by uuid,
  add constraint link_inviter_is_participant check (invited_by is null or invited_by in (first_player, second_player)),
  drop constraint player_links_kind_check,
  add constraint player_links_kind_check check (kind in (
    'friend','roommate','father','mother','child','brother','sister','cousin','female_cousin','uncle','aunt','nephew','niece',
    'partner','marriage','husband','wife','pacs','cohabitant'
  ));

alter table chumchoo_private.invites
  drop constraint invites_kind_check,
  add constraint invites_kind_check check (kind in (
    'friend','roommate','father','mother','child','brother','sister','cousin','female_cousin','uncle','aunt','nephew','niece',
    'partner','marriage','husband','wife','pacs','cohabitant'
  ));

create or replace function chumchoo_private.invite(link_kind text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); token uuid;
begin
  if uid is null or link_kind is null then raise exception 'Invitation invalide'; end if;
  insert into chumchoo_private.invites(owner, kind) values (uid, link_kind)
    on conflict(owner) do update set kind = excluded.kind, code = gen_random_uuid(), expires = now() + interval '48 hours'
    returning code into token;
  return token;
end;
$$;

create or replace function chumchoo_private.join_link(token uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); inviter uuid; link_kind text;
begin
  if uid is null then raise exception 'Connexion requise'; end if;
  delete from chumchoo_private.invites where code = token and expires > now() and owner <> uid
    returning owner, kind into inviter, link_kind;
  if inviter is null then raise exception 'Code invalide, expiré ou déjà utilisé'; end if;
  insert into public.player_links(first_player, second_player, kind, invited_by)
    values (least(uid, inviter), greatest(uid, inviter), link_kind, inviter)
    on conflict (first_player, second_player) do update set kind = excluded.kind, invited_by = excluded.invited_by;
end;
$$;

create function chumchoo_private.invite_kind(token uuid) returns text
language sql stable security definer set search_path = '' as $$
  select kind from chumchoo_private.invites
  where code = token and expires > now() and auth.uid() is not null and owner <> auth.uid()
$$;

create function public.inspect_player_invite(token uuid) returns text
language sql stable security invoker set search_path = '' as $$
  select chumchoo_private.invite_kind(token)
$$;

revoke all on function chumchoo_private.invite_kind(uuid), public.inspect_player_invite(uuid) from public, anon;
grant execute on function chumchoo_private.invite_kind(uuid), public.inspect_player_invite(uuid) to authenticated;
