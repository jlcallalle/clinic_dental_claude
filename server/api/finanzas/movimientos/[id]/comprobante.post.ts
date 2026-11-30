import { actualizar, borrarArchivo, guardarArchivo, obtener, MAX_COMPROBANTE, TIPOS_COMPROBANTE } from '~~/server/utils/finanzas'
import { auditar } from '~~/server/utils/auditoria'

// POST /api/finanzas/movimientos/:id/comprobante  (multipart, campo "archivo")
export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')!
  const mov = await obtener(id)
  const parts = await readMultipartFormData(event)
  const file = parts?.find(p => p.name === 'archivo' && p.filename)
  if (!file) throw createError({ statusCode: 400, statusMessage: 'Adjunta un archivo en el campo "archivo".' })
  if (!TIPOS_COMPROBANTE.includes(file.type ?? '')) throw createError({ statusCode: 415, statusMessage: 'Solo se aceptan PDF, JPG, PNG o WEBP.' })
  if (file.data.length > MAX_COMPROBANTE) throw createError({ statusCode: 413, statusMessage: 'El archivo supera los 5 MB.' })
  const path = await guardarArchivo(id, file.filename!, file.type!, file.data)
  if (mov.comprobante_path) await borrarArchivo(mov.comprobante_path).catch(() => {})
  const despues = await actualizar(id, { comprobante_path: path, comprobante_nombre: file.filename!.slice(0, 120) })
  await auditar(event, { accion: 'edicion', entidad: 'Comprobante', entidad_id: id,
    antes: { comprobante_nombre: mov.comprobante_nombre }, despues: { comprobante_nombre: despues.comprobante_nombre } })
  return despues
})
