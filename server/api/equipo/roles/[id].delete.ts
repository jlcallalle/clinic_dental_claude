import { eliminarRol, listarRoles } from '~~/server/utils/equipo'
import { auditar } from '~~/server/utils/auditoria'

// DELETE /api/equipo/roles/:id  (no se puede si está asignado)
export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')!
  const antes = (await listarRoles()).find(r => r.id === id)
  await eliminarRol(id)
  await auditar(event, { accion: 'eliminacion', entidad: 'Rol', entidad_id: id, antes })
  setResponseStatus(event, 204)
  return null
})
