-- Finanzas > Mis gastos: movimientos de caja (gastos e ingresos) y bucket de comprobantes.
-- Ejecutar en Supabase: SQL Editor > New query > pegar y Run.

create table if not exists public.movimientos (
  id                 uuid primary key default gen_random_uuid(),
  tipo               text not null check (tipo in ('gasto', 'ingreso')),
  monto              numeric(12, 2) not null check (monto > 0),
  rubro              text not null,
  fecha              date not null,
  cuenta             text not null,
  detalle            text not null default '',
  comprobante_path   text,
  comprobante_nombre text,
  creado_en          timestamptz not null default now()
);

create index if not exists movimientos_fecha_idx on public.movimientos (fecha desc);
create index if not exists movimientos_tipo_rubro_idx on public.movimientos (tipo, rubro);

-- Solo el servidor (Nitro, con la service role key) accede a la tabla.
alter table public.movimientos enable row level security;

-- Bucket privado para los comprobantes (PDF o imágenes).
insert into storage.buckets (id, name, public)
values ('comprobantes', 'comprobantes', false)
on conflict (id) do nothing;
