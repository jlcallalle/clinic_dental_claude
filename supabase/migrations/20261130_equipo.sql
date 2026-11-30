-- Configuración > Equipo y acceso > Miembros.
-- "usuarios" son las cuentas; "miembros" su acceso a la compañía (rol, predeterminada, vendedor, permisos).

create table if not exists public.usuarios (
  id        uuid primary key default gen_random_uuid(),
  nombre    text not null,
  correo    text not null unique check (correo = lower(correo)),
  creado_en timestamptz not null default now()
);

create table if not exists public.miembros (
  id             uuid primary key default gen_random_uuid(),
  usuario_id     uuid not null unique references public.usuarios (id) on delete cascade,
  rol            text not null default 'miembro'
                 check (rol in ('propietario', 'administrador', 'odontologo', 'recepcion', 'contabilidad', 'miembro')),
  predeterminada boolean not null default false,
  vendedor       boolean not null default false,
  permisos       text[],               -- null = los permisos del rol
  creado_en      timestamptz not null default now()
);

-- Un solo propietario por compañía.
create unique index if not exists miembros_un_propietario on public.miembros (rol) where rol = 'propietario';

alter table public.usuarios enable row level security;
alter table public.miembros enable row level security;
