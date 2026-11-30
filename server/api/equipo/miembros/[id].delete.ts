import { eliminarMiembro, obtenerMiembro } from '~~/server/utils/equipo'
import { auditar } from '~~/server/utils/auditoria'

// DELETE /api/equipo/miembros/:id
export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')!
  const antes = await obtenerMiembro(id)
  await eliminarMiembro(id)
  await auditar(event, { accion: 'eliminacion', entidad: 'Miembro', entidad_id: id, antes: { ...antes, usuario: antes.usuario.correo } })
  setResponseStatus(event, 204)
  return null
})
