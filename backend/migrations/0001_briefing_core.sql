-- Vibez Briefing — núcleo: briefings, equipe da agência, submissão transacional.
-- Não destrutiva: apenas cria objetos novos. Aplicar somente no projeto Supabase confirmado.

-- ============ briefings ============
create table public.briefings (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references auth.users(id) on delete cascade,
  status text not null default 'draft' check (status in ('draft', 'submitted')),
  schema_version text not null,
  payload jsonb not null default '{}'::jsonb,
  current_screen text,
  meta jsonb not null default '{}'::jsonb,
  version integer not null default 1,
  submitted_at timestamptz,
  protocol text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Um único rascunho ativo por proprietário (retomada simples em outro dispositivo).
create unique index briefings_one_draft_per_owner on public.briefings (owner) where status = 'draft';

grant select, insert, update, delete on public.briefings to authenticated;
grant all on public.briefings to service_role;

alter table public.briefings enable row level security;

-- ============ equipe da agência (sem auto-concessão: escrita só via service_role) ============
create table public.agency_memberships (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('member', 'admin')),
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

grant select on public.agency_memberships to authenticated;
grant all on public.agency_memberships to service_role;

alter table public.agency_memberships enable row level security;

create or replace function public.has_agency_role(_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.agency_memberships where user_id = _user_id
  )
$$;

revoke all on function public.has_agency_role(uuid) from public, anon;
grant execute on function public.has_agency_role(uuid) to authenticated;

-- Membros leem apenas a própria linha; ninguém se promove pelo cliente.
create policy "members read own membership"
  on public.agency_memberships for select to authenticated
  using (auth.uid() = user_id);

-- ============ RLS briefings ============
create policy "owner reads own briefings"
  on public.briefings for select to authenticated
  using (auth.uid() = owner);

create policy "agency reads briefings"
  on public.briefings for select to authenticated
  using (public.has_agency_role(auth.uid()));

create policy "owner creates own draft"
  on public.briefings for insert to authenticated
  with check (auth.uid() = owner and status = 'draft');

create policy "owner updates own draft"
  on public.briefings for update to authenticated
  using (auth.uid() = owner and status = 'draft')
  with check (auth.uid() = owner and status = 'draft');

create policy "owner deletes own draft"
  on public.briefings for delete to authenticated
  using (auth.uid() = owner and status = 'draft');

-- ============ imutabilidade: owner/status/protocolo/submitted_at não mudam pelo cliente ============
-- Funções privilegiadas (submit/reopen) abrem exceção via flag transacional app.briefing_admin.
create or replace function public.guard_briefing_immutables()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  jwt_role text := coalesce(current_setting('request.jwt.claims', true)::jsonb ->> 'role', '');
begin
  if jwt_role is distinct from 'service_role'
     and current_setting('app.briefing_admin', true) is distinct from 'on' then
    if new.owner is distinct from old.owner
       or new.status is distinct from old.status
       or new.protocol is distinct from old.protocol
       or new.submitted_at is distinct from old.submitted_at then
      raise exception 'immutable_fields';
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create trigger briefings_guard_immutables
  before update on public.briefings
  for each row execute function public.guard_briefing_immutables();

-- ============ submissão transacional e idempotente ============
-- Valida dono, versão (concorrência otimista) e schema; gera protocolo; já enviado → devolve o protocolo existente.
create or replace function public.submit_briefing(
  _id uuid,
  _expected_version integer,
  _payload jsonb,
  _schema_version text
)
returns table(protocol text, submitted_at timestamptz)
language plpgsql
security definer
set search_path = public
as $$
declare
  b public.briefings;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;

  select * into b from public.briefings where id = _id for update;
  if not found then
    raise exception 'not_found';
  end if;
  if b.owner <> auth.uid() then
    raise exception 'forbidden';
  end if;

  -- idempotência: duplo clique / retry devolve o protocolo já gerado, sem duplicar
  if b.status = 'submitted' then
    return query select b.protocol, b.submitted_at;
    return;
  end if;

  if b.version <> _expected_version then
    raise exception 'version_conflict';
  end if;
  if _schema_version is null or _schema_version <> b.schema_version then
    raise exception 'schema_mismatch';
  end if;

  perform set_config('app.briefing_admin', 'on', true);

  update public.briefings
     set payload = _payload,
         status = 'submitted',
         submitted_at = now(),
         protocol = 'VBZ-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
         version = version + 1
   where id = _id;

  return query
    select r.protocol, r.submitted_at from public.briefings r where r.id = _id;
end;
$$;

revoke all on function public.submit_briefing(uuid, integer, jsonb, text) from public, anon;
grant execute on function public.submit_briefing(uuid, integer, jsonb, text) to authenticated;

-- ============ reabertura explícita (revisão) pelo proprietário ============
create or replace function public.reopen_briefing(_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  b public.briefings;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;
  select * into b from public.briefings where id = _id for update;
  if not found then
    raise exception 'not_found';
  end if;
  if b.owner <> auth.uid() then
    raise exception 'forbidden';
  end if;
  if b.status <> 'submitted' then
    return;
  end if;

  perform set_config('app.briefing_admin', 'on', true);

  update public.briefings
     set status = 'draft',
         submitted_at = null,
         protocol = null,
         version = version + 1
   where id = _id;
end;
$$;

revoke all on function public.reopen_briefing(uuid) from public, anon;
grant execute on function public.reopen_briefing(uuid) to authenticated;
