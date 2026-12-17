alter table public.player_messages
  add column action_kind text check (action_kind in ('gift', 'challenge', 'flirt')),
  add column action_code text,
  add column action_status text check (action_status in ('pending', 'accepted', 'declined')),
  add column action_price integer check (action_price > 0),
  add column source_seed bigint check (source_seed between 0 and 4294967295),
  add column target_seed bigint check (target_seed between 0 and 4294967295);

create index player_sent_gifts on public.player_messages(sender, source_seed, id) where action_kind = 'gift';
create index player_received_gifts on public.player_messages(recipient, target_seed, id) where action_kind = 'gift';

create function chumchoo_private.send_social_action(destination uuid, action_type text, code text, message_id uuid, character_seed bigint)
returns void language plpgsql security definer set search_path = '' as $$
declare
  viewer uuid := auth.uid();
  price integer;
  summary text;
begin
  if viewer is null or destination is null or destination = viewer then raise exception 'Contact indisponible'; end if;
  perform 1 from public.player_links
    where first_player = least(viewer, destination) and second_player = greatest(viewer, destination) for key share;
  if not found then raise exception 'Contact indisponible'; end if;

  if action_type = 'gift' then
    price := case code
      when '0' then 12
      when '1' then 14
      when '2' then 16
      when '3' then 18
      when '4' then 20
      when '5' then 22
      when '6' then 24
      when '7' then 26
      when '8' then 28
      when '9' then 30
      when '10' then 32
      when '11' then 34
      when '20' then 16
      when '21' then 18
      when '22' then 20
      when '23' then 22
      when '24' then 24
      when '25' then 26
      when '26' then 28
      when '27' then 30
      when '28' then 32
      when '29' then 34
      when '30' then 36
      when '31' then 38
      when '40' then 10
      when '41' then 12
      when '42' then 14
      when '43' then 16
      when '44' then 18
      when '45' then 20
      when '46' then 22
      when '47' then 24
      when '48' then 26
      when '49' then 28
      when '50' then 30
      when '51' then 32
      when '60' then 14
      when '61' then 16
      when '62' then 18
      when '63' then 20
      when '64' then 22
      when '65' then 24
      when '66' then 26
      when '67' then 28
      when '68' then 30
      when '69' then 32
      when '70' then 34
      when '71' then 36
      when '80' then 8
      when '81' then 10
      when '82' then 12
      when '83' then 14
      when '84' then 16
      when '85' then 18
      when '86' then 20
      when '87' then 22
      when '88' then 24
      when '89' then 26
      when '90' then 28
      when '91' then 30
      when '100' then 13
      when '101' then 15
      when '102' then 17
      when '103' then 19
      when '104' then 21
      when '105' then 23
      when '106' then 25
      when '107' then 27
      when '108' then 29
      when '109' then 31
      when '110' then 33
      when '111' then 35
      when '120' then 24
      when '121' then 29
      when '122' then 34
      when '123' then 39
      when '124' then 44
      when '125' then 49
      when '126' then 54
      when '127' then 59
      when '128' then 64
      when '129' then 69
      when '130' then 74
      when '131' then 79
      when '140' then 19
      when '141' then 21
      when '142' then 23
      when '143' then 25
      when '144' then 27
      when '145' then 29
      when '146' then 31
      when '147' then 33
      when '148' then 35
      when '149' then 37
      when '150' then 39
      when '151' then 41
      when '160' then 6
      when '161' then 8
      when '162' then 10
      when '163' then 12
      when '164' then 14
      when '165' then 16
      when '166' then 18
      when '167' then 20
      when '168' then 22
      when '169' then 24
      when '170' then 26
      when '171' then 28
      when '172' then 30
      when '173' then 32
      when '174' then 34
      else null end;
    if price is null or character_seed is null then raise exception 'Cadeau indisponible'; end if;
    summary := 'Un cadeau t’attend dans les SMS.';
  elsif action_type = 'challenge' and code in ('story','riddle','drawing','kindness') then
    summary := 'Tu as reçu un défi créatif.';
  elsif action_type = 'flirt' and code = 'date' then
    summary := 'Un contact t’invite à un rendez-vous dans le jeu.';
  else
    raise exception 'Proposition indisponible';
  end if;

  insert into public.player_messages(id, sender, recipient, body, action_kind, action_code, action_status, action_price, source_seed)
    values (message_id, viewer, destination, summary, action_type, code, 'pending', price, character_seed)
    on conflict (id) do nothing;
end;
$$;

create function chumchoo_private.reply_social_action(message_id uuid, accepted boolean, character_seed bigint)
returns void language plpgsql security definer set search_path = '' as $$
declare
  viewer uuid := auth.uid();
begin
  if viewer is null or accepted is null then raise exception 'Réponse indisponible'; end if;
  update public.player_messages m
    set action_status = case when accepted then 'accepted' else 'declined' end,
      target_seed = case when accepted and m.action_kind = 'gift' then character_seed else null end
    where m.id = message_id and m.recipient = viewer and m.action_status = 'pending'
      and (not accepted or m.action_kind <> 'gift' or character_seed is not null);
  if not found then raise exception 'Proposition indisponible'; end if;
end;
$$;

create function public.send_player_social_action(destination uuid, action_type text, code text, message_id uuid, character_seed bigint)
returns void language sql security invoker set search_path = '' as $$
  select chumchoo_private.send_social_action(destination, action_type, code, message_id, character_seed);
$$;

create function public.reply_player_social_action(message_id uuid, accepted boolean, character_seed bigint)
returns void language sql security invoker set search_path = '' as $$
  select chumchoo_private.reply_social_action(message_id, accepted, character_seed);
$$;

revoke all on function chumchoo_private.send_social_action(uuid, text, text, uuid, bigint),
  chumchoo_private.reply_social_action(uuid, boolean, bigint), public.send_player_social_action(uuid, text, text, uuid, bigint),
  public.reply_player_social_action(uuid, boolean, bigint) from public, anon;
grant execute on function chumchoo_private.send_social_action(uuid, text, text, uuid, bigint),
  chumchoo_private.reply_social_action(uuid, boolean, bigint), public.send_player_social_action(uuid, text, text, uuid, bigint),
  public.reply_player_social_action(uuid, boolean, bigint) to authenticated;
