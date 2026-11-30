import { crear, validar } from '~~/server/utils/finanzas'

// POST /api/finanzas/movimientos  { tipo, monto, rubro, fecha, cuenta, detalle }
export default defineEventHandler(async (event) => {
  const data = validar(await readBody(event))
  setResponseStatus(event, 201)
  return await crear(data)
})
