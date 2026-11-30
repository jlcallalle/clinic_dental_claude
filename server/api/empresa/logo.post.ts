import { guardarLogo, LOGO_MAX, LOGO_TIPOS } from '~~/server/utils/empresa'

// POST /api/empresa/logo  (multipart, campo "logo")
export default defineEventHandler(async (event) => {
  const parts = await readMultipartFormData(event)
  const file = parts?.find(p => p.name === 'logo' && p.filename)
  if (!file) throw createError({ statusCode: 400, statusMessage: 'Adjunta el logo en el campo "logo".' })
  if (!LOGO_TIPOS[file.type ?? '']) throw createError({ statusCode: 415, statusMessage: 'El logo debe ser PNG, JPG o SVG.' })
  if (file.data.length > LOGO_MAX) throw createError({ statusCode: 413, statusMessage: 'El logo supera los 10 MB.' })
  return await guardarLogo(file.type!, file.data)
})
