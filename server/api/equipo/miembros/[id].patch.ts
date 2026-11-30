import { actualizarMiembro, obtenerMiembro } from '~~/server/utils/equipo'
import { auditar } from '~~/server/utils/auditoria'

// PATCH /api/equipo/miembros/:id  { rol?, rol_id?, predeterminada?, vendedor?, permisos? }
export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')!
  const antes = await obtenerMiembro(id)
  const despues = await actualizarMiembro(id, await readBody(event))
  const campos = (['rol', 'rol_id', 'predeterminada', 'vendedor', 'permisos'] as const)
    .filter(k => JSON.stringify(antes[k] ?? null) !== JSON.stringify(despues[k] ?? null))
  if (campos.length) {
    await auditar(event, { accion: 'edicion', entidad: 'Miembro', entidad_id: id,
      antes: { usuario: antes.usuario.correo, ...Object.fromEntries(campos.map(k => [k, antes[k] ?? null])) },
      despues: { usuario: despues.usuario.correo, ...Object.fromEntries(campos.map(k => [k, despues[k] ?? null])) } })
  }
  return despues
})
