import { leerArchivoAdjunto, obtenerAdjunto, validarPacienteId } from '~~/server/utils/expediente'

// GET /api/pacientes/:id/adjuntos/:aid  (descarga o vista del archivo)
export default defineEventHandler(async (event) => {
  const a = await obtenerAdjunto(validarPacienteId(getRouterParam(event, 'id')), getRouterParam(event, 'aid')!)
  const r = await leerArchivoAdjunto(a.path)
  if ('url' in r) return sendRedirect(event, r.url, 302)
  setHeader(event, 'Content-Type', a.tipo)
  setHeader(event, 'Content-Disposition', `inline; filename="${encodeURIComponent(a.nombre)}"`)
  setHeader(event, 'X-Content-Type-Options', 'nosniff')
  return r.data
})
