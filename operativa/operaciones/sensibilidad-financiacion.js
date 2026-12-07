// Análisis de sensibilidad de una financiación (D-058): solo la sensibilidad (punto de ruptura,
// tornado y tabla de dos variables) sobre los datos de una estructura. Usa el mismo motor que el
// estructurador (P-033) y su interfaz propia en modo «sensibilidad» (web/js/ui/estructurador.js).
// Los campos (datos de la financiación + ajustes de la sensibilidad) sirven para la plantilla
// (D-050), el informe (D-055) y los tests comunes.
import {
  defaults, normalizarConfig, VARIABLES_SENSIBILIDAD, METRICAS_SENSIBILIDAD, RUPTURAS,
  sensibilidadTornado, tablaSensibilidad, puntoRuptura, calcularEstructura,
} from '../lib/estructuracion.js';
import estructurador, { configDesdeCampos, textosDesdeConfig, aplicarCamposAConfig } from './estructurador-financiacion.js';
import { numero } from '../../web/js/lib/formato.js';

const es = (v, d = 2) => new Intl.NumberFormat('es-ES', { minimumFractionDigits: 0, maximumFractionDigits: d, useGrouping: false }).format(v);
/** Unidad en la que se escribe cada variable: % (relativo), pb o años. */
export const ESCALA = { rel: 100, pb: 10000, anios: 1 };
const UNIDAD = { rel: '%', pb: 'pb', anios: 'años' };
const unidadDe = (id) => VARIABLES_SENSIBILIDAD.find((v) => v.id === id).unidad;
const etiquetaChoque = (id, d) => {
  const u = unidadDe(id); const v = Math.abs(d) * ESCALA[u];
  return `${d > 0 ? '+' : d < 0 ? '−' : '±'}${es(v)} ${u === 'anios' ? (v === 1 ? 'año' : 'años') : UNIDAD[u]}`;
};
const OPC_METRICAS = Object.entries(METRICAS_SENSIBILIDAD).map(([valor, m]) => ({ valor, etiqueta: m.nombre }));
const OPC_VARIABLES = VARIABLES_SENSIBILIDAD.map((v) => ({ valor: v.id, etiqueta: `${v.nombre} (${UNIDAD[v.unidad]})` }));
const S = defaults.sensibilidad;
const serieTexto = (id, valores) => valores.map((x) => es(x * ESCALA[unidadDe(id)], 4)).join('; ');

const CAMPOS_SENSIBILIDAD = [
  { id: 'metrica', etiqueta: 'Tornado: resultado que se mide', tipo: 'seleccion', defecto: S.metrica, grupo: 'Sensibilidad: tornado', opciones: OPC_METRICAS },
  ...VARIABLES_SENSIBILIDAD.map((v) => ({
    id: `paso_${v.id}`, etiqueta: `Paso de ${v.nombre} (±)`, unidad: UNIDAD[v.unidad], tipo: v.unidad === 'anios' ? 'entero' : 'numero',
    defecto: es((S.pasos[v.id] ?? 0) * ESCALA[v.unidad], 4), grupo: 'Sensibilidad: tornado',
    ayuda: v.unidad === 'rel' ? '% del valor (10 = ±10 %). 0 = fuera del tornado.' : '0 = fuera del tornado.',
  })),
  { id: 'metricaTabla', etiqueta: 'Tabla: resultado', tipo: 'seleccion', defecto: S.tabla.metrica, grupo: 'Sensibilidad: tabla de dos variables', opciones: OPC_METRICAS },
  { id: 'filasTabla', etiqueta: 'Tabla: variable de las filas', tipo: 'seleccion', defecto: S.tabla.filas, grupo: 'Sensibilidad: tabla de dos variables', opciones: OPC_VARIABLES },
  { id: 'valoresFilas', etiqueta: 'Tabla: valores de las filas (en la unidad de la variable)', tipo: 'serie', defecto: serieTexto(S.tabla.filas, S.tabla.valoresFilas), grupo: 'Sensibilidad: tabla de dos variables' },
  { id: 'columnasTabla', etiqueta: 'Tabla: variable de las columnas', tipo: 'seleccion', defecto: S.tabla.columnas, grupo: 'Sensibilidad: tabla de dos variables', opciones: OPC_VARIABLES },
  { id: 'valoresColumnas', etiqueta: 'Tabla: valores de las columnas (en la unidad de la variable)', tipo: 'serie', defecto: serieTexto(S.tabla.columnas, S.tabla.valoresColumnas), grupo: 'Sensibilidad: tabla de dos variables' },
];

/** Configuración completa desde los campos (datos de la financiación + sensibilidad). */
export function configSensibilidadDesdeCampos(v) {
  const c = configDesdeCampos(v);
  const pasos = {};
  for (const x of VARIABLES_SENSIBILIDAD) pasos[x.id] = Math.abs(Number(v[`paso_${x.id}`] ?? 0)) / ESCALA[x.unidad];
  c.sensibilidad = {
    metrica: v.metrica, pasos,
    tabla: {
      metrica: v.metricaTabla, filas: v.filasTabla, columnas: v.columnasTabla,
      valoresFilas: v.valoresFilas.map((x) => x / ESCALA[unidadDe(v.filasTabla)]),
      valoresColumnas: v.valoresColumnas.map((x) => x / ESCALA[unidadDe(v.columnasTabla)]),
    },
  };
  return c;
}

/** Aplica a la configuración solo los campos indicados (datos de la financiación y de la sensibilidad). */
export function aplicarCamposSensibilidadAConfig(entrada, v, ids) {
  const c = aplicarCamposAConfig(entrada, v, ids);
  const hay = new Set(ids);
  const s = c.sensibilidad;
  if (hay.has('metrica')) s.metrica = v.metrica;
  for (const x of VARIABLES_SENSIBILIDAD) if (hay.has(`paso_${x.id}`)) s.pasos[x.id] = Math.abs(Number(v[`paso_${x.id}`])) / ESCALA[x.unidad];
  if (hay.has('metricaTabla')) s.tabla.metrica = v.metricaTabla;
  if (hay.has('filasTabla')) s.tabla.filas = v.filasTabla;
  if (hay.has('columnasTabla')) s.tabla.columnas = v.columnasTabla;
  // Los valores se leen en la unidad de la variable del eje (la importada o la actual).
  if (hay.has('valoresFilas')) s.tabla.valoresFilas = v.valoresFilas.map((x) => x / ESCALA[unidadDe(s.tabla.filas)]);
  if (hay.has('valoresColumnas')) s.tabla.valoresColumnas = v.valoresColumnas.map((x) => x / ESCALA[unidadDe(s.tabla.columnas)]);
  if (s.tabla.filas === s.tabla.columnas) throw new Error('La tabla necesita dos variables distintas en filas y columnas.');
  return c;
}

/** Textos de los campos desde una configuración completa (informe y plantilla). */
export function textosSensibilidadDesdeConfig(entrada) {
  const cfg = normalizarConfig(entrada);
  const s = cfg.sensibilidad;
  return {
    ...textosDesdeConfig(cfg),
    metrica: s.metrica,
    ...Object.fromEntries(VARIABLES_SENSIBILIDAD.map((v) => [`paso_${v.id}`, es((s.pasos[v.id] ?? 0) * ESCALA[v.unidad], 4)])),
    metricaTabla: s.tabla.metrica, filasTabla: s.tabla.filas, columnasTabla: s.tabla.columnas,
    valoresFilas: serieTexto(s.tabla.filas, s.tabla.valoresFilas), valoresColumnas: serieTexto(s.tabla.columnas, s.tabla.valoresColumnas),
  };
}

const ESTADO = { ok: ['ok', 'cumple con holgura'], justo: ['vigilancia', 'cumple justo'], incumple: ['alto', 'incumple'] };
const estado = (s) => (s ? { nivel: ESTADO[s][0], texto: ESTADO[s][1] } : undefined);
const textoMetrica = (m, v) => (!Number.isFinite(v) ? '—' : METRICAS_SENSIBILIDAD[m].formato === 'veces' ? `${numero(v, 2)}x` : `${numero(v * 100, 2)} %`);
const formatoMetrica = (m) => (METRICAS_SENSIBILIDAD[m].formato === 'veces' ? 'veces:2' : 'pct:2');
const ESTADO_RUPTURA = { ruptura: { nivel: 'vigilancia', texto: 'margen hasta la ruptura' }, yaIncumple: { nivel: 'alto', texto: 'ya incumple' }, sinRuptura: { nivel: 'ok', texto: 'sin ruptura en el rango' }, sinCovenants: { nivel: 'nd', texto: 'sin covenants' } };

/** Resultado en el formato común de Operativa (también lo usa la interfaz para el informe). */
export function resultadoSensibilidad(entrada) {
  const cfg = normalizarConfig(entrada);
  const s = cfg.sensibilidad;
  const base = calcularEstructura(cfg);
  const rupturas = RUPTURAS.map((r) => puntoRuptura(cfg, r.id));
  const tornado = sensibilidadTornado(cfg, s);
  const tabla = tablaSensibilidad(cfg, s.tabla);
  const nombre = (id) => VARIABLES_SENSIBILIDAD.find((v) => v.id === id).nombre;
  const resultados = [
    ...rupturas.map((p) => ({
      id: `ruptura_${p.id}`, etiqueta: `Punto de ruptura: ${nombre(p.id)} (${p.id === 'ebitda' ? 'caída' : 'subida'} máxima)`,
      valor: p.estado === 'ruptura' || p.estado === 'sinRuptura' ? Math.abs(p.choque) : null,
      formato: 'pct:2', destacado: true, estado: ESTADO_RUPTURA[p.estado], nota: p.texto,
    })),
    { id: 'base', etiqueta: `${METRICAS_SENSIBILIDAD[s.metrica].nombre} sin choques`, valor: tornado.base.valor, formato: formatoMetrica(s.metrica), estado: estado(tornado.base.semaforo) },
    ...tornado.filas.map((f) => ({
      id: `tornado_${f.id}`, etiqueta: `${nombre(f.id)} ${etiquetaChoque(f.id, -f.paso)} / ${etiquetaChoque(f.id, f.paso)}`,
      valor: f.rango, formato: formatoMetrica(s.metrica), grupo: `Tornado: impacto en ${METRICAS_SENSIBILIDAD[s.metrica].nombre}`,
      nota: f.rango === 0 ? 'No afecta.' : `Con la bajada: ${textoMetrica(s.metrica, f.abajo.valor)} · con la subida: ${textoMetrica(s.metrica, f.arriba.valor)}`,
    })),
  ];
  return {
    resultados,
    convenciones: {
      base: `${cfg.calculo.base}; cada punto recalcula toda la estructura con un supuesto movido`,
      periodicidad: { 1: 'Anual', 2: 'Semestral', 4: 'Trimestral' }[base.m] ?? 'Anual',
      nominalEfectivo: 'Tipos nominales anuales; TIR del banco efectiva anual. Choques en % del valor (relativos), en pb o en años.',
      comisiones: `Apertura ${es(cfg.comisiones.apertura * 100)} % (como en el estructurador)`,
    },
    avisos: [
      ...rupturas.map((p) => p.texto),
      'El EBITDA se mueve en los años de la financiación; el del año 0 (último cierre) no cambia.',
      'Se mueve un supuesto (o dos) cada vez: en la realidad suelen moverse varios a la vez.',
      ...base.avisos,
    ],
    tabla: {
      columnas: [
        { id: 'fila', etiqueta: `${nombre(s.tabla.filas)} ↓ · ${nombre(s.tabla.columnas)} →`, formato: 'texto' },
        ...s.tabla.valoresColumnas.map((d, j) => ({ id: `c${j}`, etiqueta: etiquetaChoque(s.tabla.columnas, d), formato: formatoMetrica(s.tabla.metrica) })),
      ],
      filas: s.tabla.valoresFilas.map((d, i) => ({ fila: etiquetaChoque(s.tabla.filas, d), ...Object.fromEntries(tabla.celdas[i].map((c, j) => [`c${j}`, c.valor])) })),
      nombreCsv: 'sensibilidad-financiacion.csv',
    },
  };
}

export default {
  id: 'sensibilidad-financiacion',
  titulo: 'Análisis de sensibilidad de una financiación: tornado, tabla y punto de ruptura',
  tituloIngles: 'Loan sensitivity analysis: tornado, two-way table and break-even',
  categoria: 'empresas',
  ficha: 'conocimiento/empresas/sensibilidad-financiaciones.md',
  resumen: 'Introduce los datos de una financiación y obtén solo su sensibilidad: cuánto puede caer el EBITDA o subir el Euríbor o el capex antes de incumplir, qué variable mueve más el DSCR, la TIR o el RAROC, y una tabla de dos variables con semáforos.',
  interfaz: 'sensibilidad',
  textosDe: (cfg) => textosSensibilidadDesdeConfig(cfg),
  aplicarCampos: (cfg, v, ids) => aplicarCamposSensibilidadAConfig(cfg, v, ids),
  campos: [...estructurador.campos, ...CAMPOS_SENSIBILIDAD],
  calcular(v) {
    return resultadoSensibilidad(configSensibilidadDesdeCampos(v));
  },
};
