# Dental Callalle

Sistema de gestión para clínica dental: pacientes, agenda, historia clínica y odontograma.

## Detalle técnico

| Componente | Tecnología | Versión |
|---|---|---|
| Framework | Nuxt (Vue.js) | 4.7.0 |
| Librería de interfaz | Vue | 3.5.46 |
| Enrutador | Vue Router | 5.5.3 |
| Estilos | Tailwind CSS (plugin de Vite) | 4.3.5 |
| Iconos | lucide-vue-next | 1.0.0 |
| Compilador / servidor de desarrollo | Vite | 8.4.0 |
| Servidor de Nuxt (endpoints `/api`) | Nitro | 2.14.0 |
| Base de datos (pendiente) | Supabase (PostgreSQL) | — |
| Entorno de ejecución | Node.js | 24.11.0 (npm 11.6.1) |
| Lenguaje | TypeScript | — |

- **Modo de render:** SPA (`ssr: false` en `nuxt.config.ts`).
- **Datos:** por ahora son de ejemplo y se guardan en el navegador (localStorage). Toda la lógica de
  datos está en `app/composables/useClinic.ts`, que es la capa que se reemplazará por la API.
- **Backend (pendiente):** endpoints `/api` con Nitro, el servidor de Nuxt, en `server/api` dentro del mismo proyecto.
- **Base de datos (pendiente):** Supabase (PostgreSQL) para pacientes, citas, hallazgos del odontograma,
  evoluciones y demás registros. Las credenciales van en `.env` (no se sube al repositorio); ver `.env.example`.
- **Login y roles (pendiente):** con Supabase Auth.
- **Ubicación local:** `D:\CLAUDE\software-dental`
- **Repositorio:** https://github.com/jlcallalle/clinic_dental_claude (rama `main`)

### Estructura

```
app/
  assets/css/main.css      Tema de Tailwind y clases propias (@utility)
  layouts/default.vue      Menú lateral + barra superior
  pages/                   index (inicio), pacientes, pacientes/[id], agenda, [...slug] (en construcción)
  components/              Odontogram, ClassicOdontogram, ArchView (3D), SurfaceBox, ToothViews, PatientForm…
  composables/useClinic.ts Datos y acciones (pacientes, citas, hallazgos, evoluciones)
  utils/                   Formatos, numeración FDI y formas de los dientes
nuxt.config.ts
```

## Levantar en local

Requisitos: Node.js 22 o superior.

```powershell
cd D:\CLAUDE\software-dental
npm install
npm run dev
```

Abrir http://localhost:3000

Otros comandos: `npm run build` (compilar para producción) y `npm run preview` (probar la compilación).

## Funcionalidades (etapa 1: interfaz)

- **Inicio:** indicadores del día (Clínica, Finanzas, Comercial) y citas de hoy.
- **Pacientes:** listado con filtros por columna, paginación, nuevo y editar paciente.
- **Ficha del paciente:** datos, historia clínica (evoluciones), cuenta y odontología.
- **Odontograma FDI** (permanente, temporal, mixta):
  - Vista **Clásica**: piezas con raíces, caja de 5 caras (V, D, M, O/I, L/P) y contador de registros.
  - Vista **3D**: arcadas superior e inferior dibujadas con los dientes.
  - Panel de pieza con vistas oclusal y vestibular, hallazgos, tratamientos y plan con precios.
- **Agenda:** vista día (por profesional o consultorio) y semana, con control de cruces.
- **Finanzas › Mis gastos:** gastos e ingresos con rubro, cuenta, detalle y comprobante (PDF o imagen, 5 MB).
  Es el primer módulo con backend real (ver abajo).

## Finanzas › Mis gastos: backend (Nitro + Supabase)

Endpoints en `server/api/finanzas/`:

| Método | Ruta | Uso |
|---|---|---|
| GET | `/api/finanzas/config` | Rubros, cuentas y dónde se guardan los datos (`supabase` o `local`) |
| GET | `/api/finanzas/movimientos?desde=&hasta=&tipo=&rubro=&q=` | Listado filtrado |
| POST | `/api/finanzas/movimientos` | Registrar gasto o ingreso |
| PUT / DELETE | `/api/finanzas/movimientos/:id` | Editar / eliminar |
| POST / GET | `/api/finanzas/movimientos/:id/comprobante` | Subir (campo `archivo`) / ver el comprobante |
| GET | `/api/empresa` | Configuración de compañía |
| PUT | `/api/empresa/datos`, `/api/empresa/zona-horaria`, `/api/empresa/modo-atencion` | Guardar cada tarjeta de Datos básicos |
| POST / GET / DELETE | `/api/empresa/logo` | Subir (campo `logo`) / ver / quitar el logo |
| GET | `/api/equipo/usuarios?correo=` | Buscar cuentas que aún no son miembros |
| POST | `/api/equipo/cuentas` | Nueva cuenta de personal (contraseña con hash scrypt) y alta como miembro |
| GET / POST | `/api/equipo/roles` | Roles personalizados + catálogo de capacidades y perfiles clínicos / crear rol |
| PUT / DELETE | `/api/equipo/roles/:id` | Editar / eliminar rol (no si está asignado) |
| GET | `/api/auditoria?accion=&entidad=&entidad_id=&usuario=&ip=&pagina=&porPagina=` | Auditoría (solo lectura). Las creaciones, ediciones y eliminaciones se registran solas |
| GET / POST | `/api/equipo/miembros` | Miembros de la compañía / agregar (el primero queda como Propietario) |
| PATCH / DELETE | `/api/equipo/miembros/:id` | Cambiar rol, predeterminada, vendedor o permisos / quitar acceso |

Para usar Supabase:

1. En Supabase, abre **SQL Editor** y ejecuta los archivos de `supabase/migrations/`:
   `20261130_movimientos.sql` (tabla `movimientos` y bucket `comprobantes`) y
   `20261130_empresa_config.sql` (tabla `empresa_config` y bucket `empresa` para el logo) y
   `20261130_equipo.sql` (tablas `usuarios`, `miembros` y `roles`) y
   `20261130_auditoria.sql` (tabla `auditoria`, de solo lectura: un trigger impide editar o borrar eventos).
2. Copia `.env.example` como `.env` y completa `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY`
   (Project Settings → API). La clave solo la usa el servidor; nunca llega al navegador.
3. Reinicia `npm run dev`. La página mostrará "Supabase" junto al botón de refrescar.

Sin esas variables, los datos se guardan en `.data/` de este equipo (no se sube a GitHub).

## Siguiente etapa

- API con Nitro (`server/api`) conectada a Supabase (PostgreSQL): tablas de pacientes, citas, profesionales,
  hallazgos/tratamientos del odontograma y evoluciones.
- Login de usuarios y roles (Supabase Auth).
- Módulos de Finanzas, Comercial y CRM, Recursos humanos y Administración.
