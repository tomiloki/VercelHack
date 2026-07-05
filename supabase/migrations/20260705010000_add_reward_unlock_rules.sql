alter table public.rewards
  add column if not exists unlock_rule jsonb not null default '{"type":"min_completions","count":3}'::jsonb;

create table if not exists public.reward_redemptions (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  reward_id uuid not null references public.rewards (id) on delete cascade,
  daily_plan_id uuid references public.daily_plans (id) on delete set null,
  note text,
  redeemed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists reward_redemptions_profile_id_idx on public.reward_redemptions (profile_id);
create index if not exists reward_redemptions_reward_id_idx on public.reward_redemptions (reward_id);

create trigger set_reward_redemptions_updated_at
before update on public.reward_redemptions
for each row
execute function public.set_updated_at();

alter table public.reward_redemptions enable row level security;

create policy "reward_redemptions_select_own"
  on public.reward_redemptions
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.profiles p
      where p.id = reward_redemptions.profile_id
        and p.user_id = auth.uid()
    )
  );

create policy "reward_redemptions_insert_own"
  on public.reward_redemptions
  for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.profiles p
      where p.id = reward_redemptions.profile_id
        and p.user_id = auth.uid()
    )
  );

create policy "reward_redemptions_update_own"
  on public.reward_redemptions
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.profiles p
      where p.id = reward_redemptions.profile_id
        and p.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.profiles p
      where p.id = reward_redemptions.profile_id
        and p.user_id = auth.uid()
    )
  );

create policy "reward_redemptions_delete_own"
  on public.reward_redemptions
  for delete
  to authenticated
  using (
    exists (
      select 1
      from public.profiles p
      where p.id = reward_redemptions.profile_id
        and p.user_id = auth.uid()
    )
  );
