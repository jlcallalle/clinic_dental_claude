import { eliminarMiembro } from '~~/server/utils/equipo'

// DELETE /api/equipo/miembros/:id
export default defineEventHandler(async (event) => {
  await eliminarMiembro(getRouterParam(event, 'id')!)
  setResponseStatus(event, 204)
  return null
})
