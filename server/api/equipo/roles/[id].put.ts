import { actualizarRol, listarRoles } from '~~/server/utils/equipo'
import { auditar } from '~~/server/utils/auditoria'

// PUT /api/equipo/roles/:id
export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')!
  const antes = (await listarRoles()).find(r => r.id === id)
  const despues = await actualizarRol(id, await readBody(event))
  await auditar(event, { accion: 'edicion', entidad: 'Rol', entidad_id: id, antes, despues })
  return despues
})
