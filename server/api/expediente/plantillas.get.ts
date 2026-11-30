import { PLANTILLAS } from '~~/server/utils/expediente'

// GET /api/expediente/plantillas: plantillas disponibles y sus campos
export default defineEventHandler(() =>
  Object.entries(PLANTILLAS).map(([id, p]) => ({ id, nombre: p.nombre, campos: p.campos })))
