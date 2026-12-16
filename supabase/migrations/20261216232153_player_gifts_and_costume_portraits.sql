alter table public.player_profiles
  drop constraint player_profiles_avatar_check,
  add constraint player_profiles_avatar_check check (avatar between 0 and 148);

create table public.player_gifts (
  id uuid primary key default gen_random_uuid(),
  sender uuid not null,
  recipient uuid not null,
  gift smallint not null check (gift between 0 and 161 and gift % 20 in (0, 1)),
  created_at timestamptz not null default now(),
  first_player uuid generated always as (least(sender, recipient)) stored,
  second_player uuid generated always as (greatest(sender, recipient)) stored,
  foreign key (first_player, second_player) references public.player_links on delete cascade
);

create index player_gifts_link on public.player_gifts(first_player, second_player);
create index player_gifts_sender on public.player_gifts(sender, created_at desc);
create index player_gifts_recipient on public.player_gifts(recipient, created_at desc);

alter table public.player_gifts enable row level security;
revoke all on public.player_gifts from public, anon, authenticated;
grant select on public.player_gifts to authenticated;
grant insert (sender, recipient, gift) on public.player_gifts to authenticated;

create policy read_my_gifts on public.player_gifts for select to authenticated
  using ((select auth.uid()) in (sender, recipient));

create policy send_gifts_to_linked_players on public.player_gifts for insert to authenticated
  with check (sender = (select auth.uid()) and exists (
    select 1 from public.player_links as link
    where link.first_player = player_gifts.first_player and link.second_player = player_gifts.second_player
  ));
