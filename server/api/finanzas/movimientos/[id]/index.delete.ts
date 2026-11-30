import { eliminar } from '~~/server/utils/finanzas'

// DELETE /api/finanzas/movimientos/:id
export default defineEventHandler(async (event) => {
  await eliminar(getRouterParam(event, 'id')!)
  setResponseStatus(event, 204)
  return null
})
