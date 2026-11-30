import { agregarMiembro } from '~~/server/utils/equipo'

// POST /api/equipo/miembros  { usuario_id, rol, predeterminada }
export default defineEventHandler(async (event) => {
  const m = await agregarMiembro(await readBody(event))
  setResponseStatus(event, 201)
  return m
})
