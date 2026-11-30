import { guardarEmpresa, leerEmpresa, validarModo } from '~~/server/utils/empresa'
import { auditarEmpresa } from '~~/server/utils/auditoria'

// PUT /api/empresa/modo-atencion  { modo_atencion: completa | breve }
export default defineEventHandler(async (event) => {
  const cambios = validarModo(await readBody(event))
  const antes = await leerEmpresa()
  const despues = await guardarEmpresa(cambios)
  await auditarEmpresa(event, antes, despues, Object.keys(cambios))
  return despues
})
