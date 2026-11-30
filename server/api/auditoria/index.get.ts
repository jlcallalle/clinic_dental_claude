import { listarAuditoria } from '~~/server/utils/auditoria'
import { backend } from '~~/server/utils/supabase'

// GET /api/auditoria?accion=&entidad=&entidad_id=&usuario=&ip=&pagina=0&porPagina=25  (solo lectura)
export default defineEventHandler(async (event) => {
  const q = getQuery(event)
  const s = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 80) : undefined)
  const accion = s(q.accion)
  const pagina = Math.max(0, Math.floor(Number(q.pagina) || 0))
  const porPagina = [10, 25, 50, 100].includes(Number(q.porPagina)) ? Number(q.porPagina) : 25
  const r = await listarAuditoria({
    accion: accion && ['creacion', 'edicion', 'eliminacion'].includes(accion) ? accion : undefined,
    entidad: s(q.entidad), entidad_id: s(q.entidad_id), usuario: s(q.usuario), ip: s(q.ip), pagina, porPagina,
  })
  return { ...r, backend: backend() }
})
