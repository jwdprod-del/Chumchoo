alter table public.player_links
  drop constraint player_links_kind_check,
  add constraint player_links_kind_check check (kind in (
    'friend','roommate','father','mother','child','daughter','son','brother','sister','cousin','female_cousin','uncle','aunt','nephew','niece',
    'partner','marriage','husband','wife','pacs','cohabitant'
  ));

alter table chumchoo_private.invites
  drop constraint invites_kind_check,
  add constraint invites_kind_check check (kind in (
    'friend','roommate','father','mother','child','daughter','son','brother','sister','cousin','female_cousin','uncle','aunt','nephew','niece',
    'partner','marriage','husband','wife','pacs','cohabitant'
  ));

create table public.card_matches (
  id uuid primary key default gen_random_uuid(),
  host uuid not null,
  guest uuid not null,
  first_player uuid generated always as (least(host, guest)) stored,
  second_player uuid generated always as (greatest(host, guest)) stored,
  game text not null check (game in ('war','rummy','belote','poker','echoes')),
  status text not null default 'pending' check (status in ('pending','active','done','closed')),
  revision integer not null default 0,
  host_identity jsonb not null,
  guest_identity jsonb,
  match jsonb,
  updated_at timestamptz not null default now(),
  check (host <> guest),
  foreign key (first_player, second_player) references public.player_links on delete cascade
);
alter table public.card_matches enable row level security;
revoke all on public.card_matches from public, anon, authenticated;
grant select, insert, update on public.card_matches to service_role;
create unique index card_matches_open_pair on public.card_matches(first_player, second_player) where status in ('pending','active');
create index card_matches_host on public.card_matches(host, updated_at desc);
create index card_matches_guest on public.card_matches(guest, updated_at desc);
