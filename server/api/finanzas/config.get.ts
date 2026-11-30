import { CUENTAS, RUBROS } from '~~/server/utils/finanzas'
import { backend } from '~~/server/utils/supabase'

// GET /api/finanzas/config: rubros, cuentas y dónde se guardan los datos
export default defineEventHandler(() => ({ rubros: RUBROS, cuentas: CUENTAS, backend: backend() }))
