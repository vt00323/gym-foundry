do $$ begin
  create type public.app_role as enum ('admin','professor','aluno');
exception when duplicate_object then null; end $$;

create table if not exists public.user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role public.app_role not null default 'aluno'
);
alter table public.user_roles enable row level security;

create table if not exists public.teacher_students (
  student_id uuid primary key references auth.users(id) on delete cascade,
  teacher_id uuid not null references auth.users(id) on delete cascade
);
alter table public.teacher_students enable row level security;

create or replace function public.gf_has_role(_uid uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _uid and role = _role)
$$;

create or replace function public.gf_is_teacher_of(_student uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.teacher_students where student_id = _student and teacher_id = auth.uid())
$$;

revoke execute on function public.gf_has_role(uuid, public.app_role) from public, anon;
revoke execute on function public.gf_is_teacher_of(uuid) from public, anon;
grant execute on function public.gf_has_role(uuid, public.app_role) to authenticated;
grant execute on function public.gf_is_teacher_of(uuid) to authenticated;

-- user_roles
create policy gf_roles_select on public.user_roles for select to authenticated
  using (user_id = auth.uid() or public.gf_has_role(auth.uid(), 'admin'));
create policy gf_roles_admin_ins on public.user_roles for insert to authenticated
  with check (public.gf_has_role(auth.uid(), 'admin'));
create policy gf_roles_admin_upd on public.user_roles for update to authenticated
  using (public.gf_has_role(auth.uid(), 'admin')) with check (public.gf_has_role(auth.uid(), 'admin'));
create policy gf_roles_admin_del on public.user_roles for delete to authenticated
  using (public.gf_has_role(auth.uid(), 'admin'));

-- teacher_students
create policy gf_ts_select on public.teacher_students for select to authenticated
  using (student_id = auth.uid() or teacher_id = auth.uid() or public.gf_has_role(auth.uid(), 'admin'));
create policy gf_ts_admin_ins on public.teacher_students for insert to authenticated
  with check (public.gf_has_role(auth.uid(), 'admin'));
create policy gf_ts_admin_upd on public.teacher_students for update to authenticated
  using (public.gf_has_role(auth.uid(), 'admin')) with check (public.gf_has_role(auth.uid(), 'admin'));
create policy gf_ts_admin_del on public.teacher_students for delete to authenticated
  using (public.gf_has_role(auth.uid(), 'admin'));

-- Acesso extra (somado às policies do próprio aluno, que continuam intactas)
create policy gf_profiles_staff_select on public.profiles for select to authenticated
  using (public.gf_has_role(auth.uid(), 'admin') or public.gf_is_teacher_of(id));
create policy gf_workouts_staff_select on public.workouts for select to authenticated
  using (public.gf_has_role(auth.uid(), 'admin') or public.gf_is_teacher_of(user_id));
create policy gf_weights_staff_select on public.body_weights for select to authenticated
  using (public.gf_has_role(auth.uid(), 'admin') or public.gf_is_teacher_of(user_id));
create policy gf_routines_staff_all on public.routines for all to authenticated
  using (public.gf_has_role(auth.uid(), 'admin') or public.gf_is_teacher_of(user_id))
  with check (public.gf_has_role(auth.uid(), 'admin') or public.gf_is_teacher_of(user_id));
create policy gf_plan_staff_all on public.plan_days for all to authenticated
  using (public.gf_has_role(auth.uid(), 'admin') or public.gf_is_teacher_of(user_id))
  with check (public.gf_has_role(auth.uid(), 'admin') or public.gf_is_teacher_of(user_id));

-- Novos usuários: papel aluno (admin para o e-mail do primeiro administrador)
create or replace function public.gf_assign_default_role()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.user_roles (user_id, role)
  values (new.id, case when lower(new.email) = 'vmclash78@gmail.com' then 'admin'::public.app_role else 'aluno'::public.app_role end)
  on conflict (user_id) do nothing;
  return new;
end $$;

drop trigger if exists gf_on_auth_user_role on auth.users;
create trigger gf_on_auth_user_role after insert on auth.users
  for each row execute function public.gf_assign_default_role();

-- Usuários existentes viram aluno; primeiro administrador
insert into public.user_roles (user_id, role)
select id, 'aluno' from auth.users on conflict (user_id) do nothing;

update public.user_roles set role = 'admin'
where user_id in (select id from auth.users where lower(email) = 'vmclash78@gmail.com');

-- Resumo para o painel admin
create or replace function public.admin_overview()
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not public.gf_has_role(auth.uid(), 'admin') then
    raise exception 'forbidden';
  end if;
  return jsonb_build_object(
    'week_workouts', (select count(*) from public.workouts where started_at >= date_trunc('week', now())),
    'accounts', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', u.id,
        'email', u.email,
        'name', p.display_name,
        'role', coalesce(r.role::text, 'aluno'),
        'teacher_id', ts.teacher_id,
        'last_workout', (select max(w.started_at) from public.workouts w where w.user_id = u.id)
      ) order by u.email)
      from auth.users u
      left join public.profiles p on p.id = u.id
      left join public.user_roles r on r.user_id = u.id
      left join public.teacher_students ts on ts.student_id = u.id
    ), '[]'::jsonb)
  );
end $$;

revoke execute on function public.admin_overview() from public, anon;
grant execute on function public.admin_overview() to authenticated;
