-- Pacientes > Ficha: documentos generados desde plantillas y adjuntos del expediente.
-- Los adjuntos nunca se borran: se retiran con motivo (retirado_en, motivo_retiro).

create table if not exists public.documentos_paciente (
  id          uuid primary key default gen_random_uuid(),
  paciente_id text not null,
  plantilla   text not null,
  titulo      text not null,
  contenido   text not null,
  creado_en   timestamptz not null default now()
);
create index if not exists documentos_paciente_idx on public.documentos_paciente (paciente_id, creado_en desc);

create table if not exists public.adjuntos_paciente (
  id            uuid primary key default gen_random_uuid(),
  paciente_id   text not null,
  nombre        text not null,
  tipo          text not null,
  tamano        integer not null,
  descripcion   text not null default '',
  path          text not null,
  creado_en     timestamptz not null default now(),
  retirado_en   timestamptz,
  motivo_retiro text,
  check ((retirado_en is null) = (motivo_retiro is null))
);
create index if not exists adjuntos_paciente_idx on public.adjuntos_paciente (paciente_id, creado_en desc);

alter table public.documentos_paciente enable row level security;
alter table public.adjuntos_paciente enable row level security;

-- Los adjuntos no se pueden borrar.
create or replace function public.adjuntos_no_borrar() returns trigger language plpgsql as $$
begin
  raise exception 'Los adjuntos no se borran: se retiran con motivo';
end $$;
drop trigger if exists adjuntos_no_borrar on public.adjuntos_paciente;
create trigger adjuntos_no_borrar before delete on public.adjuntos_paciente
  for each row execute function public.adjuntos_no_borrar();

insert into storage.buckets (id, name, public)
values ('expedientes', 'expedientes', false)
on conflict (id) do nothing;
