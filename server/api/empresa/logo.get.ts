import { leerEmpresa, leerLogo } from '~~/server/utils/empresa'

// GET /api/empresa/logo
export default defineEventHandler(async (event) => {
  const { logo_path } = await leerEmpresa()
  if (!logo_path) throw createError({ statusCode: 404, statusMessage: 'No hay logo.' })
  const r = await leerLogo(logo_path)
  if ('url' in r) return sendRedirect(event, r.url, 302)
  setHeader(event, 'Content-Type', r.tipo)
  setHeader(event, 'Cache-Control', 'no-cache')
  setHeader(event, 'X-Content-Type-Options', 'nosniff')
  // Un SVG servido como imagen no ejecuta scripts; además se bloquean con CSP.
  setHeader(event, 'Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'")
  return r.data
})
