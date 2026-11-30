import { MODULOS, PERMISOS_POR_ROL, ROLES_ASIGNABLES } from '~~/server/utils/equipo'
import { backend } from '~~/server/utils/supabase'

// GET /api/equipo/config: roles, módulos, permisos por rol y dónde se guarda
export default defineEventHandler(() => ({ roles: ROLES_ASIGNABLES, modulos: MODULOS, permisosPorRol: PERMISOS_POR_ROL, backend: backend() }))
