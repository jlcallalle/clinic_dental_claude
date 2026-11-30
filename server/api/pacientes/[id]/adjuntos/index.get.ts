import { listarAdjuntos, validarPacienteId } from '~~/server/utils/expediente'

// GET /api/pacientes/:id/adjuntos  (incluye los retirados, marcados como tales)
export default defineEventHandler(async event => await listarAdjuntos(validarPacienteId(getRouterParam(event, 'id'))))
