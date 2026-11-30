import { agregarMiembro } from '~~/server/utils/equipo'
import { auditar } from '~~/server/utils/auditoria'

// POST /api/equipo/miembros  { usuario_id, rol | rol_id, predeterminada }
export default defineEventHandler(async (event) => {
  const m = await agregarMiembro(await readBody(event))
  await auditar(event, { accion: 'creacion', entidad: 'Miembro', entidad_id: m.id, despues: { ...m, usuario: m.usuario.correo } })
  setResponseStatus(event, 201)
  return m
})
