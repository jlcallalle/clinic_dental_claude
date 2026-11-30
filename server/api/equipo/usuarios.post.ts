import { crearUsuario } from '~~/server/utils/equipo'

// POST /api/equipo/usuarios  { nombre, correo }
export default defineEventHandler(async (event) => {
  const u = await crearUsuario(await readBody(event))
  setResponseStatus(event, 201)
  return u
})
