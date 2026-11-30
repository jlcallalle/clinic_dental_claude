// Catálogo de capacidades para los roles personalizados y perfiles clínicos de partida.
// Las claves son estables: se guardan en la base de datos.

export interface Grupo { id: string; nombre: string; capacidades: { id: string; nombre: string }[] }

const g = (id: string, nombre: string, caps: [string, string][]): Grupo =>
  ({ id, nombre, capacidades: caps.map(([k, n]) => ({ id: `${id}.${k}`, nombre: n })) })

export const CATALOGO: Grupo[] = [
  g('pacientes', 'Clínica: pacientes y admisión', [
    ['ver', 'Ver pacientes'], ['crear', 'Registrar pacientes'], ['editar', 'Editar datos del paciente'],
    ['desactivar', 'Activar o desactivar pacientes'], ['contacto', 'Ver teléfono, correo y dirección'],
    ['exportar', 'Exportar listado de pacientes'], ['fusionar', 'Fusionar pacientes duplicados'],
    ['llegada', 'Registrar llegada (admisión)'], ['consultorio', 'Asignar consultorio'],
    ['agenda_ver', 'Ver agenda'], ['agenda_crear', 'Agendar citas'], ['agenda_reprogramar', 'Reprogramar citas'],
    ['agenda_cancelar', 'Cancelar citas'], ['agenda_otros', 'Ver agenda de otros profesionales'],
    ['agenda_estado', 'Cambiar estado de citas (atendida, no asistió)'],
  ]),
  g('historia', 'Clínica: historia clínica', [
    ['ver', 'Ver historia clínica'], ['evolucion', 'Registrar evoluciones'], ['editar_propia', 'Editar sus propias evoluciones'],
    ['firmar', 'Firmar y cerrar atenciones'], ['anular', 'Anular registros clínicos'], ['antecedentes_ver', 'Ver antecedentes'],
    ['antecedentes_editar', 'Editar antecedentes'], ['alergias', 'Registrar alergias'], ['diagnostico', 'Registrar diagnósticos (CIE-11)'],
    ['receta', 'Emitir recetas'], ['imprimir', 'Imprimir historia clínica'], ['exportar', 'Exportar historia clínica'],
  ]),
  g('examenes', 'Clínica: exámenes e interconsultas', [
    ['solicitar', 'Solicitar exámenes'], ['resultados_ver', 'Ver resultados'], ['resultados_registrar', 'Registrar resultados'],
    ['criticos', 'Acusar resultados críticos'], ['interconsulta_solicitar', 'Solicitar interconsultas'],
    ['interconsulta_responder', 'Responder interconsultas'], ['adjuntos', 'Adjuntar imágenes y radiografías'],
  ]),
  g('enfermeria', 'Clínica: enfermería', [
    ['signos', 'Registrar signos vitales'], ['medicacion', 'Administrar medicación'], ['notas', 'Notas de enfermería'],
    ['kardex', 'Ver y editar kárdex'], ['procedimientos', 'Registrar procedimientos de enfermería'],
  ]),
  g('domicilio', 'Clínica: atención domiciliaria', [
    ['ver', 'Ver visitas domiciliarias'], ['asignar', 'Asignar visitas al personal'], ['registrar', 'Registrar visita'],
    ['despacho', 'Despacho de visitas'],
  ]),
  g('altas', 'Clínica: altas', [
    ['registrar', 'Registrar alta'], ['epicrisis', 'Emitir epicrisis'], ['informe', 'Emitir informe de alta'], ['anular', 'Anular alta'],
  ]),
  g('odontologia', 'Clínica: odontología', [
    ['odontograma_ver', 'Ver odontograma'], ['hallazgos', 'Registrar hallazgos'], ['planificar', 'Planificar tratamientos'],
    ['realizado', 'Marcar tratamientos realizados'], ['imprimir', 'Imprimir odontograma y plan'],
  ]),
  g('dermatologia', 'Clínica: dermatología', [
    ['ver', 'Ver ficha dermatológica'], ['registrar', 'Registrar lesiones y evolución'], ['fotos', 'Subir fotografías clínicas'],
  ]),
  g('estetica', 'Clínica: estética', [
    ['ver', 'Ver ficha estética'], ['registrar', 'Registrar sesiones'], ['consentimientos', 'Gestionar consentimientos'],
  ]),
  g('clinica_config', 'Clínica: configuración y reportes', [
    ['reportes', 'Ver reportes clínicos'], ['codificar', 'Codificar diagnósticos pendientes'], ['plantillas', 'Editar plantillas clínicas'],
    ['cie', 'Gestionar catálogo CIE-11'], ['consultorios', 'Configurar consultorios'], ['profesionales', 'Configurar profesionales y horarios'],
  ]),
  g('crm', 'Comercial (CRM)', [
    ['mi_dia', 'Ver Mi día comercial'], ['consola', 'Ver consola de ventas del equipo'], ['leads_ver', 'Ver leads'],
    ['leads_crear', 'Registrar leads'], ['leads_convertir', 'Convertir leads'], ['clientes_ver', 'Ver clientes'],
    ['clientes_editar', 'Crear y editar clientes'], ['oport_ver', 'Ver oportunidades'], ['oport_editar', 'Crear y mover oportunidades'],
    ['oport_cerrar', 'Marcar oportunidades ganadas o perdidas'], ['oport_otros', 'Ver oportunidades de otros vendedores'],
    ['cotizaciones_crear', 'Crear cotizaciones'], ['cotizaciones_descuento', 'Aprobar descuentos'], ['contratos', 'Gestionar contratos'],
    ['marketing', 'Gestionar campañas de marketing'], ['embudos', 'Configurar embudos y etapas'],
  ]),
  g('finanzas', 'Finanzas', [
    ['gastos_ver', 'Ver ingresos y gastos'], ['gastos_registrar', 'Registrar ingresos y gastos'], ['gastos_editar', 'Editar o eliminar movimientos'],
    ['comprobantes', 'Adjuntar comprobantes'], ['facturar', 'Emitir boletas y facturas'], ['anular', 'Anular comprobantes'],
    ['cobranza_ver', 'Ver cuentas por cobrar'], ['cobrar', 'Registrar pagos'], ['caja', 'Abrir y cerrar caja'],
    ['reportes', 'Ver reportes financieros'], ['precios', 'Editar precios del catálogo'], ['sunat', 'Configurar SUNAT'],
  ]),
  g('rrhh', 'Recursos humanos', [['profesionales', 'Gestionar profesionales'], ['metas', 'Fijar metas a vendedores']]),
  g('admin', 'Administración', [
    ['configuracion', 'Editar configuración de la compañía'], ['miembros', 'Gestionar miembros'], ['roles', 'Gestionar roles'],
    ['auditoria', 'Ver auditoría'], ['maestros', 'Editar datos maestros'], ['plantillas', 'Editar plantillas de documentos'],
  ]),
]

export const TODAS = new Set(CATALOGO.flatMap(gr => gr.capacidades.map(c => c.id)))

// Atajos para armar perfiles
const todo = (grupo: string) => CATALOGO.find(x => x.id === grupo)!.capacidades.map(c => c.id)
const de = (grupo: string, ...keys: string[]) => keys.map(k => `${grupo}.${k}`)
const verClinico = [...de('pacientes', 'ver', 'contacto', 'agenda_ver'), ...de('historia', 'ver', 'antecedentes_ver'), ...de('examenes', 'resultados_ver')]

// Perfiles clínicos: solo capacidades clínicas (lo comercial y la facturación se marcan aparte).
export const PERFILES: Record<string, { nombre: string; capacidades: string[] }> = {
  director: { nombre: 'Director clínico', capacidades: [
    ...todo('pacientes'), ...todo('historia'), ...todo('examenes'), ...todo('altas'), ...todo('odontologia'), ...todo('clinica_config'),
    ...de('enfermeria', 'signos', 'notas', 'kardex'), ...de('domicilio', 'ver', 'asignar'),
  ] },
  odontologo: { nombre: 'Odontólogo', capacidades: [
    ...verClinico, ...de('pacientes', 'crear', 'editar', 'agenda_crear', 'agenda_reprogramar', 'agenda_estado'),
    ...de('historia', 'evolucion', 'editar_propia', 'firmar', 'antecedentes_editar', 'alergias', 'diagnostico', 'receta', 'imprimir'),
    ...de('examenes', 'solicitar', 'interconsulta_solicitar', 'adjuntos'), ...todo('odontologia'),
  ] },
  esteticista: { nombre: 'Esteticista / Cosmiatra', capacidades: [
    ...de('pacientes', 'ver', 'contacto', 'agenda_ver', 'agenda_crear', 'agenda_estado'), ...de('historia', 'ver', 'evolucion', 'editar_propia', 'alergias'),
    ...todo('estetica'), ...de('dermatologia', 'ver', 'fotos'),
  ] },
  admision: { nombre: 'Admisión', capacidades: [
    ...de('pacientes', 'ver', 'crear', 'editar', 'contacto', 'llegada', 'consultorio', 'agenda_ver', 'agenda_crear', 'agenda_reprogramar', 'agenda_cancelar', 'agenda_otros', 'agenda_estado'),
    ...de('historia', 'alergias'),
  ] },
  medico: { nombre: 'Médico', capacidades: [
    ...verClinico, ...de('pacientes', 'agenda_estado'), ...de('historia', 'evolucion', 'editar_propia', 'firmar', 'antecedentes_editar', 'alergias', 'diagnostico', 'receta', 'imprimir'),
    ...todo('examenes'), ...de('altas', 'registrar', 'epicrisis', 'informe'),
  ] },
  enfermeria: { nombre: 'Enfermería', capacidades: [
    ...verClinico, ...todo('enfermeria'), ...de('historia', 'alergias'), ...de('examenes', 'resultados_registrar', 'criticos'), ...de('domicilio', 'ver', 'registrar'),
  ] },
  terapeuta: { nombre: 'Terapeuta', capacidades: [
    ...verClinico, ...de('pacientes', 'agenda_crear', 'agenda_estado'), ...de('historia', 'evolucion', 'editar_propia', 'firmar'), ...de('domicilio', 'ver', 'registrar'),
  ] },
  coordinacion: { nombre: 'Coordinación / Despacho', capacidades: [
    ...de('pacientes', 'ver', 'contacto', 'agenda_ver', 'agenda_crear', 'agenda_reprogramar', 'agenda_cancelar', 'agenda_otros', 'agenda_estado', 'consultorio'),
    ...todo('domicilio'),
  ] },
  admin_clinica: { nombre: 'Administrador de clínica', capacidades: [
    ...todo('pacientes'), ...de('historia', 'ver', 'imprimir'), ...todo('clinica_config'), ...de('altas', 'informe'),
  ] },
  facturacion: { nombre: 'Facturación / Caja', capacidades: [...de('pacientes', 'ver', 'contacto', 'agenda_ver', 'llegada')] },
  auditor: { nombre: 'Auditor / Privacidad', capacidades: [
    ...de('pacientes', 'ver', 'agenda_ver', 'agenda_otros'), ...de('historia', 'ver', 'antecedentes_ver'), ...de('examenes', 'resultados_ver'), ...de('clinica_config', 'reportes'),
  ] },
  externo: { nombre: 'Especialista externo', capacidades: [
    ...de('pacientes', 'ver', 'agenda_ver'), ...de('historia', 'ver', 'evolucion', 'editar_propia'), ...de('examenes', 'resultados_ver', 'interconsulta_responder'),
  ] },
}

export const ALCANCES = {
  compania: 'Toda la compañía',
  propios: 'Solo sus pacientes y citas',
  registros: 'Solo lo que registra',
} as const
