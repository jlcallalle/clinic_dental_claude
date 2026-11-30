import { crearDocumento, renderizar, validarPacienteId } from '~~/server/utils/expediente'
import { auditar } from '~~/server/utils/auditoria'

// POST /api/pacientes/:id/documentos  { plantilla, paciente: {...}, campos: {...} }
// Rellena la plantilla con los datos del paciente y la deja en su historia.
export default defineEventHandler(async (event) => {
  const paciente_id = validarPacienteId(getRouterParam(event, 'id'))
  const body = await readBody(event)
  const plantilla = String(body?.plantilla ?? '')
  const doc = await crearDocumento(paciente_id, plantilla, await renderizar(plantilla, body))
  await auditar(event, { accion: 'creacion', entidad: 'Documento', entidad_id: doc.id, despues: { paciente_id, plantilla, titulo: doc.titulo } })
  setResponseStatus(event, 201)
  return doc
})
