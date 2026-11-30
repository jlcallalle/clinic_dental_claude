import { guardarLogo, leerEmpresa, LOGO_MAX, LOGO_TIPOS } from '~~/server/utils/empresa'
import { auditar } from '~~/server/utils/auditoria'

// POST /api/empresa/logo  (multipart, campo "logo")
export default defineEventHandler(async (event) => {
  const parts = await readMultipartFormData(event)
  const file = parts?.find(p => p.name === 'logo' && p.filename)
  if (!file) throw createError({ statusCode: 400, statusMessage: 'Adjunta el logo en el campo "logo".' })
  if (!LOGO_TIPOS[file.type ?? '']) throw createError({ statusCode: 415, statusMessage: 'El logo debe ser PNG, JPG o SVG.' })
  if (file.data.length > LOGO_MAX) throw createError({ statusCode: 413, statusMessage: 'El logo supera los 10 MB.' })
  const antes = (await leerEmpresa()).logo_path
  const emp = await guardarLogo(file.type!, file.data)
  await auditar(event, { accion: antes ? 'edicion' : 'creacion', entidad: 'Logo', entidad_id: '1',
    antes: antes ? { logo: antes } : null, despues: { logo: emp.logo_path, archivo: file.filename, tamano_bytes: file.data.length } })
  return emp
})
