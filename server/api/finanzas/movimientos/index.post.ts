import { crear, validar } from '~~/server/utils/finanzas'
import { auditar } from '~~/server/utils/auditoria'

// POST /api/finanzas/movimientos  { tipo, monto, rubro, fecha, cuenta, detalle }
export default defineEventHandler(async (event) => {
  const m = await crear(validar(await readBody(event)))
  await auditar(event, { accion: 'creacion', entidad: 'Movimiento', entidad_id: m.id, despues: m })
  setResponseStatus(event, 201)
  return m
})
