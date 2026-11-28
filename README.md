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

## Siguiente etapa

- API con Nitro (`server/api`) conectada a Supabase (PostgreSQL): tablas de pacientes, citas, profesionales,
  hallazgos/tratamientos del odontograma y evoluciones.
- Login de usuarios y roles (Supabase Auth).
- Módulos de Finanzas, Comercial y CRM, Recursos humanos y Administración.
