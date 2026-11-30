import { listarRoles } from '~~/server/utils/equipo'
import { ALCANCES, CATALOGO, PERFILES } from '~~/server/utils/permisos'

// GET /api/equipo/roles: roles personalizados + catálogo de capacidades, perfiles clínicos y alcances
export default defineEventHandler(async () => ({ roles: await listarRoles(), catalogo: CATALOGO, perfiles: PERFILES, alcances: ALCANCES }))
