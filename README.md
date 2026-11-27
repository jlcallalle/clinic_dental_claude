# Dental Callalle

Sistema de gestión para clínica dental (Nuxt 4 + Vue 3 + Tailwind CSS 4).

## Levantar en local

```powershell
cd D:\CODEX\software-dental
npm install
npm run dev
```

Abrir http://localhost:3000

## Estado actual (etapa 1: interfaz)

- Inicio con indicadores del día (Clínica, Finanzas, Comercial).
- Pacientes: listado con filtros por columna, paginación, nuevo/editar paciente.
- Ficha del paciente: datos, historia clínica (evoluciones), cuenta y odontología.
- Odontograma FDI (permanente, temporal, mixta) con registro por caras (V, D, M, I, L/P),
  hallazgos, tratamientos y plan con precios.
- Agenda: vista día (por profesional o consultorio) y semana, con control de cruces.

Los datos son de ejemplo y se guardan en el navegador (localStorage). Toda la lógica de datos
está en `app/composables/useClinic.ts`, que en la etapa 2 se reemplaza por una API con MySQL.

## Siguiente etapa

- Base de datos MySQL (Laragon) y API dentro de Nuxt (`server/api`).
- Login de usuarios y roles.
- Módulos de Finanzas, Comercial y CRM, Recursos humanos y Administración.
