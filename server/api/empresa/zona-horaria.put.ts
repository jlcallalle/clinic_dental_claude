import { guardarEmpresa, leerEmpresa, validarZona } from '~~/server/utils/empresa'
import { auditarEmpresa } from '~~/server/utils/auditoria'

// PUT /api/empresa/zona-horaria  { zona_horaria }
export default defineEventHandler(async (event) => {
  const cambios = validarZona(await readBody(event))
  const antes = await leerEmpresa()
  const despues = await guardarEmpresa(cambios)
  await auditarEmpresa(event, antes, despues, Object.keys(cambios))
  return despues
})
