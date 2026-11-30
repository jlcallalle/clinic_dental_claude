import { eliminar, obtener } from '~~/server/utils/finanzas'
import { auditar } from '~~/server/utils/auditoria'

// DELETE /api/finanzas/movimientos/:id
export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')!
  const antes = await obtener(id)
  await eliminar(id)
  await auditar(event, { accion: 'eliminacion', entidad: 'Movimiento', entidad_id: id, antes })
  setResponseStatus(event, 204)
  return null
})
