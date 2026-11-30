import { guardarEmpresa, leerEmpresa, validarDatos } from '~~/server/utils/empresa'
import { auditarEmpresa } from '~~/server/utils/auditoria'

// PUT /api/empresa/datos: identidad legal y contacto principal
export default defineEventHandler(async (event) => {
  const cambios = validarDatos(await readBody(event))
  const antes = await leerEmpresa()
  const despues = await guardarEmpresa(cambios)
  await auditarEmpresa(event, antes, despues, Object.keys(cambios))
  return despues
})
