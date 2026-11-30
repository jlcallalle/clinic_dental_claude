import { retirarAdjunto, validarPacienteId } from '~~/server/utils/expediente'
import { auditar } from '~~/server/utils/auditoria'

// POST /api/pacientes/:id/adjuntos/:aid/retirar  { motivo }  (no borra el archivo)
export default defineEventHandler(async (event) => {
  const paciente_id = validarPacienteId(getRouterParam(event, 'id'))
  const id = getRouterParam(event, 'aid')!
  const { antes, despues } = await retirarAdjunto(paciente_id, id, (await readBody(event))?.motivo)
  await auditar(event, { accion: 'edicion', entidad: 'Adjunto', entidad_id: id,
    antes: { paciente_id, nombre: antes.nombre, estado: 'vigente' },
    despues: { paciente_id, nombre: despues.nombre, estado: 'retirado', motivo_retiro: despues.motivo_retiro } })
  return despues
})
