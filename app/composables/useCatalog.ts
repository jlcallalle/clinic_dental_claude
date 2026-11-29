// Datos maestros: catálogo de productos y servicios (ejemplo, en localStorage).
// Se reemplazará por la API (Nitro + Supabase).

export type ProductType = 'Servicio' | 'Producto'
export interface Product {
  id: string; name: string; sku: string; type: ProductType; unit: string
  price: number; tax: number; currency: 'PEN' | 'USD'; category: string; active: boolean; description: string
}

export const UNITS = ['U - UNIDAD', 'SES - SESIÓN', 'H - HORA', 'CJ - CAJA', 'ML - MILILITRO']
export const CATEGORIES = ['Diagnóstico', 'Prevención', 'Restauración', 'Endodoncia', 'Cirugía', 'Prótesis', 'Implantología', 'Ortodoncia', 'Estética', 'Insumos']

const P = (id: string, name: string, sku: string, price: number, category: string, description = ''): Product =>
  ({ id, name, sku, type: 'Servicio', unit: 'U - UNIDAD', price, tax: 18, currency: 'PEN', category, active: true, description })

function seed(): Product[] {
  return [
    P('pr1', 'Blanqueamiento dental', 'DD-BLAN', 500, 'Estética', 'Blanqueamiento en consultorio, una sesión.'),
    P('pr2', 'Consulta odontológica', 'DD-CONS', 80, 'Diagnóstico', 'Evaluación inicial y plan de tratamiento.'),
    P('pr3', 'Corona metal-cerámica', 'DD-COR', 900, 'Prótesis'),
    P('pr4', 'Corona sobre implante', 'DD-CORI', 1200, 'Implantología'),
    P('pr5', 'Endodoncia (tratamiento de conducto)', 'DD-ENDO', 450, 'Endodoncia'),
    P('pr6', 'Exodoncia de tercer molar', 'DD-EXO3', 350, 'Cirugía'),
    P('pr7', 'Implante dental', 'DD-IMP', 2800, 'Implantología', 'Incluye cirugía y pilar; la corona se cotiza aparte.'),
    P('pr8', 'Ortodoncia con brackets metálicos', 'DD-ORT', 4800, 'Ortodoncia', 'Tratamiento completo, controles mensuales incluidos.'),
    P('pr9', 'Profilaxis y destartraje', 'DD-PROF', 120, 'Prevención'),
    P('pr10', 'Radiografía panorámica', 'DD-RXP', 60, 'Diagnóstico'),
    P('pr11', 'Restauración con resina', 'DD-RES', 150, 'Restauración', 'Resina compuesta por pieza.'),
  ]
}

const KEY = 'dental-callalle:catalog:v1'
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)

export function useCatalog() {
  const products = useState<Product[]>('catalog', () => {
    if (import.meta.client) { try { const raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw) } catch {} }
    return seed()
  })
  if (import.meta.client && !(globalThis as any).__catalogWatch) {
    (globalThis as any).__catalogWatch = true
    watch(products, v => localStorage.setItem(KEY, JSON.stringify(v)), { deep: true })
  }
  const bySku = (sku?: string) => products.value.find(p => p.sku === sku && p.active)
  function save(p: Product) {
    if (p.id) Object.assign(products.value.find(x => x.id === p.id)!, p)
    else products.value.push({ ...p, id: uid() })
  }
  function remove(id: string) { products.value = products.value.filter(p => p.id !== id) }
  return { products, bySku, save, remove }
}
