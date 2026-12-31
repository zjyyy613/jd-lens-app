-- Apply once to a new Supabase project, via SQL Editor or Supabase migrations.
begin;

create table public.analysis_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  job_title text,
  company text,
  verdict text not null check (verdict in ('建议投递', '有条件投递', '暂不建议投递')),
  jd_text text not null,
  candidate_background text not null,
  analysis_result jsonb not null,
  created_at timestamptz not null default now()
);

create index analysis_history_user_created_idx
  on public.analysis_history (user_id, created_at desc);

alter table public.analysis_history enable row level security;

revoke all on table public.analysis_history from public, anon, authenticated;
grant select, insert, delete on table public.analysis_history to authenticated;

create policy "select own analysis" on public.analysis_history
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "insert own analysis" on public.analysis_history
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "delete own analysis" on public.analysis_history
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Immutable snapshots: no UPDATE grant or policy. No anon policies or grants.
commit;
