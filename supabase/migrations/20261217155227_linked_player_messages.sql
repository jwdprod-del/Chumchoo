create table public.player_messages (
  id uuid primary key default gen_random_uuid(),
  sender uuid not null,
  recipient uuid not null,
  body text not null check (char_length(body) between 1 and 500 and body ~ '[^[:space:]]'),
  created_at timestamptz not null default now(),
  read_at timestamptz,
  first_player uuid generated always as (least(sender, recipient)) stored,
  second_player uuid generated always as (greatest(sender, recipient)) stored,
  foreign key (first_player, second_player) references public.player_links on delete cascade
);

create index player_messages_conversation on public.player_messages(first_player, second_player, created_at desc, id desc);
create index player_messages_unread on public.player_messages(recipient, sender, created_at desc, id desc) where read_at is null;

alter table public.player_messages enable row level security;
revoke all on public.player_messages from public, anon, authenticated;
grant select on public.player_messages to authenticated;
grant insert (id, sender, recipient, body) on public.player_messages to authenticated;
grant update (read_at) on public.player_messages to authenticated;

create policy read_linked_messages on public.player_messages for select to authenticated
  using ((select auth.uid()) in (sender, recipient));
create policy send_linked_messages on public.player_messages for insert to authenticated
  with check (sender = (select auth.uid()) and exists (
    select 1 from public.player_links l
    where l.first_player = player_messages.first_player and l.second_player = player_messages.second_player
  ));
create policy read_receipts_for_recipient on public.player_messages for update to authenticated
  using (recipient = (select auth.uid()) and read_at is null)
  with check (recipient = (select auth.uid()) and read_at is not null);

create function public.player_message_inbox()
returns table (other_player uuid, unread bigint, last_at timestamptz, last_id uuid, unread_id uuid, unread_at timestamptz, unread_body text)
language sql stable security invoker set search_path = '' as $$
  with session_user_id as (select auth.uid() as id)
  select contact.id, unread_count.total, recent.created_at, recent.id, incoming.id, incoming.created_at, incoming.body
  from session_user_id viewer
  join public.player_links l on viewer.id in (l.first_player, l.second_player)
  cross join lateral (select case when l.first_player = viewer.id then l.second_player else l.first_player end as id) contact
  left join lateral (
    select m.created_at, m.id from public.player_messages m
    where m.first_player = l.first_player and m.second_player = l.second_player
    order by m.created_at desc, m.id desc limit 1
  ) recent on true
  cross join lateral (
    select count(*) as total from public.player_messages m
    where m.recipient = viewer.id and m.sender = contact.id and m.read_at is null
  ) unread_count
  left join lateral (
    select m.id, m.created_at, m.body from public.player_messages m
    where m.recipient = viewer.id and m.sender = contact.id and m.read_at is null
    order by m.created_at desc, m.id desc limit 1
  ) incoming on true;
$$;

create function public.send_player_message(other_player uuid, message_body text, message_id uuid)
returns void language sql security invoker set search_path = '' as $$
  insert into public.player_messages (id, sender, recipient, body)
  values (message_id, (select auth.uid()), other_player, btrim(message_body))
  on conflict (id) do nothing;
$$;

create function public.mark_player_messages_read(other_player uuid, through_at timestamptz, through_id uuid)
returns void language sql security invoker set search_path = '' as $$
  update public.player_messages
  set read_at = now()
  where recipient = (select auth.uid()) and sender = other_player and read_at is null
    and (created_at, id) <= (through_at, through_id);
$$;

revoke all on function public.player_message_inbox(), public.send_player_message(uuid, text, uuid),
  public.mark_player_messages_read(uuid, timestamptz, uuid) from public, anon;
grant execute on function public.player_message_inbox(), public.send_player_message(uuid, text, uuid),
  public.mark_player_messages_read(uuid, timestamptz, uuid) to authenticated;

alter publication supabase_realtime add table public.player_messages;
