create table public.player_save_slots (
  player uuid not null default auth.uid() references auth.users on delete cascade,
  slot smallint not null check (slot between 1 and 10),
  revision uuid not null default gen_random_uuid(),
  saved_at timestamptz not null default now(),
  snapshot jsonb not null
    check (jsonb_typeof(snapshot) = 'object' and octet_length(snapshot::text) <= 8388608)
    check (snapshot ?& array['name', 'seed', 'age', 'city', 'cash', 'job', 'journal']
      and jsonb_typeof(snapshot->'name') = 'string'
      and char_length(snapshot->>'name') between 1 and 80
      and jsonb_typeof(snapshot->'seed') = 'number'
      and jsonb_typeof(snapshot->'journal') = 'array'),
  character_name text generated always as (snapshot->>'name') stored,
  character_age integer generated always as ((snapshot->>'age')::integer) stored,
  character_avatar integer generated always as ((snapshot->>'avatar')::integer) stored,
  turn integer generated always as (coalesce((snapshot->'adult'->>'week')::integer, 0)) stored,
  primary key (player, slot)
);

alter table public.player_save_slots enable row level security;
revoke all on public.player_save_slots from public, anon, authenticated;
grant select, insert, update on public.player_save_slots to authenticated;

create policy read_my_save_slots on public.player_save_slots for select to authenticated
  using (player = (select auth.uid()));
create policy create_my_save_slots on public.player_save_slots for insert to authenticated
  with check (player = (select auth.uid()));
create policy update_my_save_slots on public.player_save_slots for update to authenticated
  using (player = (select auth.uid())) with check (player = (select auth.uid()));

create function public.stamp_player_save_slot() returns trigger
  language plpgsql
  set search_path = ''
as $$
begin
  new.saved_at := now();
  new.revision := gen_random_uuid();
  return new;
end;
$$;
revoke execute on function public.stamp_player_save_slot() from public, anon, authenticated;
create trigger stamp_player_save_slot before insert or update on public.player_save_slots
  for each row execute function public.stamp_player_save_slot();
