import { ADJ_MAX, ADJ_TIPOS, subirAdjunto, validarPacienteId } from '~~/server/utils/expediente'
import { auditar } from '~~/server/utils/auditoria'

// POST /api/pacientes/:id/adjuntos  (multipart: "archivo" y "descripcion")
export default defineEventHandler(async (event) => {
  const paciente_id = validarPacienteId(getRouterParam(event, 'id'))
  const parts = await readMultipartFormData(event)
  const file = parts?.find(p => p.name === 'archivo' && p.filename)
  if (!file) throw createError({ statusCode: 400, statusMessage: 'Adjunta un archivo en el campo "archivo".' })
  if (!ADJ_TIPOS[file.type ?? '']) throw createError({ statusCode: 415, statusMessage: 'Solo se aceptan PDF, JPG, PNG, WEBP o DICOM.' })
  if (file.data.length > ADJ_MAX) throw createError({ statusCode: 413, statusMessage: 'El archivo supera los 15 MB.' })
  const descripcion = parts?.find(p => p.name === 'descripcion')?.data.toString('utf8') ?? ''
  const a = await subirAdjunto(paciente_id, { filename: file.filename!, type: file.type!, data: file.data }, descripcion)
  await auditar(event, { accion: 'creacion', entidad: 'Adjunto', entidad_id: a.id, despues: { paciente_id, nombre: a.nombre, tipo: a.tipo, tamano: a.tamano, descripcion: a.descripcion } })
  setResponseStatus(event, 201)
  return a
})
