// Acceso a Supabase por REST (sin SDK). Solo en el servidor.
// Requiere SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY en .env; si faltan, cada módulo usa su guardado local en .data/.
import { join } from 'node:path'

export function supa() {
  const c = useRuntimeConfig()
  return c.supabaseUrl && c.supabaseServiceRoleKey
    ? { url: String(c.supabaseUrl).replace(/\/$/, ''), key: String(c.supabaseServiceRoleKey) }
    : null
}
export const backend = (): 'supabase' | 'local' => (supa() ? 'supabase' : 'local')
export const supaHeaders = (key: string, extra: Record<string, string> = {}) => ({ apikey: key, Authorization: `Bearer ${key}`, ...extra })
export const DATA_DIR = join(process.cwd(), '.data')
