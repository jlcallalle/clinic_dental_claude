-- Administración > Configuración de compañía: una sola fila (id = 1) y bucket privado para el logo.

create table if not exists public.empresa_config (
  id               smallint primary key default 1 check (id = 1),
  tipo_persona     text not null default 'Jurídica' check (tipo_persona in ('Natural', 'Jurídica')),
  tipo_documento   text not null default 'RUC' check (tipo_documento in ('RUC', 'DNI', 'CE')),
  numero_documento text not null default '',
  nombre_legal     text not null default '',
  nombre_comercial text not null default '',
  correo           text not null default '',
  telefono         text not null default '',
  direccion        text not null default '',
  logo_path        text,
  zona_horaria     text not null default 'America/Lima',
  modo_atencion    text not null default 'breve' check (modo_atencion in ('completa', 'breve')),
  actualizado_en   timestamptz
);

alter table public.empresa_config enable row level security;

insert into storage.buckets (id, name, public)
values ('empresa', 'empresa', false)
on conflict (id) do nothing;
