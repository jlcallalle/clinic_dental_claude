import { actualizar, obtener, validar } from '~~/server/utils/finanzas'

// PUT /api/finanzas/movimientos/:id
export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')!
  await obtener(id)
  return await actualizar(id, validar(await readBody(event)))
})
