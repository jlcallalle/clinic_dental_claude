import { listarDocumentos, validarPacienteId } from '~~/server/utils/expediente'

// GET /api/pacientes/:id/documentos
export default defineEventHandler(async event => await listarDocumentos(validarPacienteId(getRouterParam(event, 'id'))))
