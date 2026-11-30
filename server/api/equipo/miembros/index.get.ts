import { listarMiembros } from '~~/server/utils/equipo'

// GET /api/equipo/miembros
export default defineEventHandler(async () => await listarMiembros())
