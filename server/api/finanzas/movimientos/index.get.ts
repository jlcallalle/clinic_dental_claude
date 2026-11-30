import { listar } from '~~/server/utils/finanzas'

// GET /api/finanzas/movimientos?desde=&hasta=&tipo=&rubro=&q=
export default defineEventHandler(async (event) => {
  const q = getQuery(event)
  const s = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined)
  const fecha = (v: unknown) => { const x = s(v); return x && /^\d{4}-\d{2}-\d{2}$/.test(x) ? x : undefined }
  const tipo = s(q.tipo)
  return await listar({
    desde: fecha(q.desde), hasta: fecha(q.hasta),
    tipo: tipo === 'gasto' || tipo === 'ingreso' ? tipo : undefined,
    rubro: s(q.rubro)?.slice(0, 60), q: s(q.q)?.slice(0, 80),
  })
})
