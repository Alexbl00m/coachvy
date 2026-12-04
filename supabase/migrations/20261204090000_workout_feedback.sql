-- Coachvy – återkoppling på passet och mejl vid nya meddelanden.
--
-- Adepten skattar passet efter att det är gjort: passets RPE (Borg CR10 för
-- helheten) och, i kvalitetspass, RPE för den tyngsta repetitionen. De två
-- skikten är filosofins avsnitt 22: passets siffra gånger minuterna är
-- belastningen, och den tyngsta repetitionen visar om ett återkommande format
-- blivit lättare vid samma effekt. Kommentaren går som ett meddelande i
-- tråden, kopplat till passet, så att coachen svarar där.

create table if not exists public.workout_feedback (
  workout_id uuid primary key references public.workouts (id) on delete cascade,
  adept_id uuid not null references public.adepts (id) on delete cascade,
  session_rpe numeric not null check (session_rpe between 0 and 10),
  hardest_rpe numeric check (hardest_rpe is null or hardest_rpe between 0 and 10),
  created_by uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists workout_feedback_adept_idx
  on public.workout_feedback (adept_id, updated_at desc);

alter table public.workout_feedback enable row level security;

drop policy if exists "Läs återkoppling för adepter man har tillgång till" on public.workout_feedback;
create policy "Läs återkoppling för adepter man har tillgång till"
  on public.workout_feedback for select
  to authenticated
  using (public.can_view_adept(adept_id));

-- Som incheckningen: adepten skattar, och coachen kan föra in det adepten
-- sagt. Passet måste vara adeptens eget.
drop policy if exists "Coach eller adept skattar passet" on public.workout_feedback;
create policy "Coach eller adept skattar passet"
  on public.workout_feedback for insert
  to authenticated
  with check (
    public.can_view_adept(adept_id)
    and exists (
      select 1 from public.workouts w
      where w.id = workout_feedback.workout_id and w.adept_id = workout_feedback.adept_id
    )
  );

drop policy if exists "Coach eller adept rättar skattningen" on public.workout_feedback;
create policy "Coach eller adept rättar skattningen"
  on public.workout_feedback for update
  to authenticated
  using (public.can_view_adept(adept_id))
  with check (
    public.can_view_adept(adept_id)
    and exists (
      select 1 from public.workouts w
      where w.id = workout_feedback.workout_id and w.adept_id = workout_feedback.adept_id
    )
  );

-- Läst-markeringen kan nu gälla ett enda pass: att öppna passet läser
-- samtalet om passet, inte hela tråden.
drop function if exists public.mark_messages_read(uuid);
create or replace function public.mark_messages_read(adept uuid, workout uuid default null)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  touched integer;
begin
  if not public.can_view_adept(adept) then
    return 0;
  end if;

  update public.coach_messages
     set read_at = now()
   where adept_id = adept
     and sender_id <> auth.uid()
     and read_at is null
     and (workout is null or workout_id = workout);

  get diagnostics touched = row_count;
  return touched;
end;
$$;

revoke all on function public.mark_messages_read(uuid, uuid) from public, anon;
grant execute on function public.mark_messages_read(uuid, uuid) to authenticated;

-- Motparten i tråden, för mejlet om ett nytt meddelande. Coachen får
-- adeptens adress, adepten sin coachs. En adept har inte alltid läsrätt på
-- coachens profilrad, därav security definer.
create or replace function public.message_recipient(adept uuid)
returns table (email text, full_name text)
language sql
stable
security definer
set search_path = public
as $$
  select
    case when a.coach_id = auth.uid() then coalesce(a.email, p.email) else c.email end,
    case when a.coach_id = auth.uid() then a.full_name else c.full_name end
  from public.adepts a
  left join public.profiles p on p.id = a.profile_id
  left join public.profiles c on c.id = a.coach_id
  where a.id = adept
    and (a.coach_id = auth.uid() or a.profile_id = auth.uid());
$$;

revoke all on function public.message_recipient(uuid) from public, anon;
grant execute on function public.message_recipient(uuid) to authenticated;
