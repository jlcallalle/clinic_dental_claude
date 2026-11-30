import { actualizarMiembro } from '~~/server/utils/equipo'

// PATCH /api/equipo/miembros/:id  { rol?, predeterminada?, vendedor?, permisos? }
export default defineEventHandler(async event => await actualizarMiembro(getRouterParam(event, 'id')!, await readBody(event)))
