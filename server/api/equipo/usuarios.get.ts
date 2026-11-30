import { buscarUsuarios } from '~~/server/utils/equipo'

// GET /api/equipo/usuarios?correo=  (usuarios que aún no son miembros)
export default defineEventHandler(async event => await buscarUsuarios(String(getQuery(event).correo ?? '')))
