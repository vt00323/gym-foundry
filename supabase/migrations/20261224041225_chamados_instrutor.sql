create table if not exists public.instructor_requests (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references auth.users(id) on delete cascade,
  teacher_id uuid references auth.users(id) on delete set null,
  kind text not null default 'duvida',
  message text not null,
  reply text,
  status text not null default 'aberto',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.instructor_requests enable row level security;

create policy gf_req_select on public.instructor_requests for select to authenticated
  using (student_id = auth.uid() or public.gf_is_teacher_of(student_id) or public.gf_has_role(auth.uid(), 'admin'));
create policy gf_req_insert on public.instructor_requests for insert to authenticated
  with check (student_id = auth.uid() and status = 'aberto' and reply is null and char_length(message) between 1 and 1000);
create policy gf_req_update on public.instructor_requests for update to authenticated
  using (public.gf_is_teacher_of(student_id) or public.gf_has_role(auth.uid(), 'admin'))
  with check (public.gf_is_teacher_of(student_id) or public.gf_has_role(auth.uid(), 'admin'));

-- aluno enxerga o nome do próprio professor
create policy gf_profiles_my_teacher_select on public.profiles for select to authenticated
  using (exists (select 1 from public.teacher_students ts where ts.student_id = auth.uid() and ts.teacher_id = profiles.id));
