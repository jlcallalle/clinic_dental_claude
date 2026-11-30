-- Administración > Auditoría: registro de solo lectura (solo se insertan filas).

create table if not exists public.auditoria (
  id         uuid primary key default gen_random_uuid(),
  fecha      timestamptz not null default now(),
  accion     text not null check (accion in ('creacion', 'edicion', 'eliminacion')),
  entidad    text not null,
  entidad_id text not null default '',
  usuario    text not null default '',
  origen     text not null default '',
  ip         text not null default '',
  agente     text not null default '',
  antes      jsonb,
  despues    jsonb
);
create index if not exists auditoria_fecha_idx on public.auditoria (fecha desc);
alter table public.auditoria enable row level security;

-- Nadie puede modificar ni borrar eventos, ni siquiera con la service role.
create or replace function public.auditoria_inmutable() returns trigger language plpgsql as $$
begin
  raise exception 'La auditoría es de solo lectura';
end $$;

drop trigger if exists auditoria_inmutable on public.auditoria;
create trigger auditoria_inmutable before update or delete on public.auditoria
  for each row execute function public.auditoria_inmutable();
