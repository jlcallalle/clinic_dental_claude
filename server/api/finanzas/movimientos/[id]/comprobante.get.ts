import { extname } from 'node:path'
import { leerArchivo, obtener } from '~~/server/utils/finanzas'

const MIME: Record<string, string> = { '.pdf': 'application/pdf', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' }

// GET /api/finanzas/movimientos/:id/comprobante
export default defineEventHandler(async (event) => {
  const mov = await obtener(getRouterParam(event, 'id')!)
  if (!mov.comprobante_path) throw createError({ statusCode: 404, statusMessage: 'Este movimiento no tiene comprobante.' })
  const r = await leerArchivo(mov.comprobante_path)
  if ('url' in r) return sendRedirect(event, r.url, 302)
  setHeader(event, 'Content-Type', MIME[extname(mov.comprobante_path).toLowerCase()] ?? 'application/octet-stream')
  setHeader(event, 'Content-Disposition', `inline; filename="${encodeURIComponent(mov.comprobante_nombre ?? 'comprobante')}"`)
  setHeader(event, 'X-Content-Type-Options', 'nosniff')
  return r.data
})
