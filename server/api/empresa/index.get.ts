import { leerEmpresa } from '~~/server/utils/empresa'
import { backend } from '~~/server/utils/supabase'

// GET /api/empresa: configuración de la compañía
export default defineEventHandler(async () => ({ ...(await leerEmpresa()), backend: backend() }))
