import { crearRol } from '~~/server/utils/equipo'
import { auditar } from '~~/server/utils/auditoria'

// POST /api/equipo/roles  { nombre, descripcion, alcance, capacidades[] }
export default defineEventHandler(async (event) => {
  const r = await crearRol(await readBody(event))
  await auditar(event, { accion: 'creacion', entidad: 'Rol', entidad_id: r.id, despues: r })
  setResponseStatus(event, 201)
  return r
})
