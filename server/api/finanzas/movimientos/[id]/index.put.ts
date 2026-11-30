import { actualizar, obtener, validar } from '~~/server/utils/finanzas'
import { auditar } from '~~/server/utils/auditoria'

// PUT /api/finanzas/movimientos/:id
export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')!
  const antes = await obtener(id)
  const despues = await actualizar(id, validar(await readBody(event)))
  await auditar(event, { accion: 'edicion', entidad: 'Movimiento', entidad_id: id, antes, despues })
  return despues
})
