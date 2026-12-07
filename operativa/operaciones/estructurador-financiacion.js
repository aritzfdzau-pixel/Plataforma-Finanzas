// Estructurador de financiación (D-056): tramos, coberturas, precio con margin ratchet, IRS y
// rentabilidad para el banco. La interfaz propia (web/js/ui/estructurador.js, flujo en 4 pasos)
// trabaja con toda la configuración (`defaults` de operativa/lib/estructuracion.js). Estos campos
// son los datos principales en formato de formulario: sirven para importar/exportar la plantilla
// (D-050), para el informe (D-055) y para los tests comunes de las operaciones.
import { defaults, clonar, calcularEstructura, tablaCalendario, normalizarConfig } from '../lib/estructuracion.js';
import { leerNumero } from '../../web/js/lib/formato.js';
import { exigir } from './_comun.js';

const PERFILES = [
  { valor: 'lineal', etiqueta: 'Lineal (amortización constante)' },
  { valor: 'frances', etiqueta: 'Francés (cuota constante)' },
  { valor: 'bullet', etiqueta: 'Bullet (todo al vencimiento)' },
];
const es = (v, d = 2) => new Intl.NumberFormat('es-ES', { minimumFractionDigits: 0, maximumFractionDigits: d, useGrouping: false }).format(v);
const pc = (v) => es(v * 100, 4);
const REJILLA_TEXTO = defaults.precio.rejilla.filas.map((f) => `${f.umbral === null ? 'resto' : es(f.umbral)}; ${pc(f.margen)}`).join('\n');

/** «umbral; margen %» por línea («resto» = sin límite) → filas de la rejilla. */
export function leerRejilla(texto) {
  const filas = [];
  String(texto ?? '').split(/\r?\n/).forEach((bruta, k) => {
    const l = bruta.trim();
    if (!l || l.startsWith('#')) return;
    const [u, mg] = l.split(/\s*[;\t]\s*/);
    const resto = /^(resto|-|>|∞)?$/i.test((u ?? '').trim());
    const umbral = resto ? null : leerNumero(u);
    const margen = leerNumero(String(mg ?? '').replace(/%/g, ''));
    exigir(resto || Number.isFinite(umbral), `Rejilla, línea ${k + 1}: umbral no válido «${u}»`);
    exigir(Number.isFinite(margen), `Rejilla, línea ${k + 1}: margen no válido «${mg ?? ''}»`);
    filas.push({ umbral, margen: margen / 100 });
  });
  exigir(filas.length > 0, 'La rejilla necesita al menos una fila.');
  return filas;
}

/** Configuración del motor a partir de los campos del formulario (lo demás, de `defaults`). */
export function configDesdeCampos(v) {
  const c = clonar(defaults);
  const s = (valor) => ({ modo: 'fijo', valor, valores: [] });
  c.escenario = v.escenario ?? 'base';
  Object.assign(c.empresa, { ebitda0: v.ebitda0, impuesto: v.impuesto, ebitda: { modo: 'anual', valor: v.ebitda[0], valores: v.ebitda },
    capex: s(v.capex), anof: s(v.anof), da: s(v.da), caja: s(v.caja) });
  Object.assign(c.tramos[0], { importe: v.importeA, plazo: v.plazoA, perfil: v.perfilA });
  Object.assign(c.tramos[1], { importe: v.importeB, plazo: v.plazoB, perfil: v.perfilB, margenAdicional: v.margenB });
  c.comisiones.apertura = v.comision;
  c.covenants.dfnEbitda = { activo: true, ...s(v.dfnMax) }; c.covenants.dscr = { activo: true, ...s(v.dscrMin) }; c.covenants.icr = { activo: true, ...s(v.icrMin) };
  c.precio.euribor = s(v.euribor); c.precio.rejilla.filas = leerRejilla(v.rejilla);
  Object.assign(c.irs, { cobertura: v.cobertura, tipoSwap: s(v.tipoSwap), spread: v.spread });
  Object.assign(c.banco, { costeFondos: s(v.costeFondos), pd: s(v.pd), lgd: v.lgd, opex: v.opex, capital: v.capital, costeCapital: v.costeCapital });
  return c;
}

const ESTADO = { ok: ['ok', 'cumple con holgura'], justo: ['vigilancia', 'cumple justo'], incumple: ['alto', 'incumple'] };
const estado = (s) => (s ? { nivel: ESTADO[s][0], texto: ESTADO[s][1] } : undefined);

export default {
  id: 'estructurador-financiacion',
  titulo: 'Estructurador de financiación: tramos, coberturas y rentabilidad',
  tituloIngles: 'Loan structuring: tranches, covenants and bank returns',
  categoria: 'empresas',
  ficha: 'conocimiento/empresas/estructuracion-financiaciones.md',
  resumen: 'Dimensiona los tramos, comprueba DSCR, ICR y DFN/EBITDA con semáforos, pone precio con margin ratchet, añade el IRS y calcula la TIR y el RAROC del banco. Flujo guiado en 4 pasos con el caso de ejemplo.',
  interfaz: 'estructurador',
  // Interfaz propia: textos de los campos desde la configuración y campos importados → configuración.
  textosDe: (cfg) => textosDesdeConfig(cfg),
  aplicarCampos: (cfg, v, ids) => aplicarCamposAConfig(cfg, v, ids),
  campos: [
    { id: 'escenario', etiqueta: 'Escenario', tipo: 'seleccion', defecto: 'base', grupo: 'Escenario',
      opciones: [{ valor: 'base', etiqueta: 'Base' }, { valor: 'pesimista', etiqueta: 'Pesimista (EBITDA plano, Euríbor +1,5 p.p.)' }, { valor: 'optimista', etiqueta: 'Optimista (EBITDA +8 %/año)' }] },
    { id: 'ebitda0', etiqueta: 'EBITDA año 0', unidad: 'M€', tipo: 'numero', defecto: es(defaults.empresa.ebitda0), grupo: 'Empresa' },
    { id: 'ebitda', etiqueta: 'EBITDA de cada año de la financiación (años 1…n)', unidad: 'M€', tipo: 'serie', defecto: defaults.empresa.ebitda.valores.map((x) => es(x)).join('; '), grupo: 'Empresa' },
    { id: 'capex', etiqueta: 'Capex anual', unidad: 'M€', tipo: 'numero', defecto: es(defaults.empresa.capex.valor), grupo: 'Empresa' },
    { id: 'anof', etiqueta: 'Variación de circulante (ΔNOF)', unidad: 'M€', tipo: 'numero', defecto: es(defaults.empresa.anof.valor), grupo: 'Empresa' },
    { id: 'da', etiqueta: 'Amortizaciones (D&A)', unidad: 'M€', tipo: 'numero', defecto: es(defaults.empresa.da.valor), grupo: 'Empresa' },
    { id: 'impuesto', etiqueta: 'Tipo impositivo', tipo: 'porcentaje', defecto: pc(defaults.empresa.impuesto), grupo: 'Empresa' },
    { id: 'caja', etiqueta: 'Caja mínima', unidad: 'M€', tipo: 'numero', defecto: es(defaults.empresa.caja.valor), grupo: 'Empresa' },
    { id: 'importeA', etiqueta: 'Tramo A: importe', unidad: 'M€', tipo: 'numero', defecto: es(defaults.tramos[0].importe), grupo: 'Tramos' },
    { id: 'plazoA', etiqueta: 'Tramo A: plazo', unidad: 'años', tipo: 'entero', defecto: String(defaults.tramos[0].plazo), grupo: 'Tramos' },
    { id: 'perfilA', etiqueta: 'Tramo A: perfil', tipo: 'seleccion', defecto: defaults.tramos[0].perfil, grupo: 'Tramos', opciones: PERFILES },
    { id: 'importeB', etiqueta: 'Tramo B: importe', unidad: 'M€', tipo: 'numero', defecto: es(defaults.tramos[1].importe), grupo: 'Tramos' },
    { id: 'plazoB', etiqueta: 'Tramo B: plazo', unidad: 'años', tipo: 'entero', defecto: String(defaults.tramos[1].plazo), grupo: 'Tramos' },
    { id: 'perfilB', etiqueta: 'Tramo B: perfil', tipo: 'seleccion', defecto: defaults.tramos[1].perfil, grupo: 'Tramos', opciones: PERFILES },
    { id: 'margenB', etiqueta: 'Tramo B: margen adicional sobre A', tipo: 'porcentaje', defecto: pc(defaults.tramos[1].margenAdicional), grupo: 'Tramos' },
    { id: 'comision', etiqueta: 'Comisión de apertura', tipo: 'porcentaje', defecto: pc(defaults.comisiones.apertura), grupo: 'Tramos' },
    { id: 'dfnMax', etiqueta: 'Covenant DFN/EBITDA máximo', unidad: 'x', tipo: 'numero', defecto: es(defaults.covenants.dfnEbitda.valor), grupo: 'Covenants' },
    { id: 'dscrMin', etiqueta: 'Covenant DSCR mínimo', unidad: 'x', tipo: 'numero', defecto: es(defaults.covenants.dscr.valor), grupo: 'Covenants' },
    { id: 'icrMin', etiqueta: 'Covenant ICR mínimo', unidad: 'x', tipo: 'numero', defecto: es(defaults.covenants.icr.valor), grupo: 'Covenants' },
    { id: 'euribor', etiqueta: 'Euríbor', tipo: 'porcentaje', defecto: pc(defaults.precio.euribor.valor), grupo: 'Precio' },
    { id: 'rejilla', etiqueta: 'Rejilla del margin ratchet (DFN/EBITDA hasta; margen %)', tipo: 'lineas', filas: 4, defecto: REJILLA_TEXTO, grupo: 'Precio',
      ayuda: 'Una fila por escalón: margen que se aplica si el DFN/EBITDA es menor o igual que el umbral; «resto» para el último.' },
    { id: 'cobertura', etiqueta: 'IRS: % de la deuda cubierto', tipo: 'porcentaje', defecto: pc(defaults.irs.cobertura), grupo: 'Cobertura IRS' },
    { id: 'tipoSwap', etiqueta: 'IRS: tipo swap', tipo: 'porcentaje', defecto: pc(defaults.irs.tipoSwap.valor), grupo: 'Cobertura IRS' },
    { id: 'spread', etiqueta: 'IRS: spread comercial del banco', tipo: 'porcentaje', defecto: pc(defaults.irs.spread), grupo: 'Cobertura IRS' },
    { id: 'costeFondos', etiqueta: 'Coste de fondos (diferencial sobre Euríbor)', tipo: 'porcentaje', defecto: pc(defaults.banco.costeFondos.valor), grupo: 'Banco' },
    { id: 'pd', etiqueta: 'Probabilidad de impago (PD)', tipo: 'porcentaje', defecto: pc(defaults.banco.pd.valor), grupo: 'Banco' },
    { id: 'lgd', etiqueta: 'Severidad (LGD)', tipo: 'porcentaje', defecto: pc(defaults.banco.lgd), grupo: 'Banco' },
    { id: 'opex', etiqueta: 'Costes operativos', tipo: 'porcentaje', defecto: pc(defaults.banco.opex), grupo: 'Banco' },
    { id: 'capital', etiqueta: 'Capital (% de la exposición)', tipo: 'porcentaje', defecto: pc(defaults.banco.capital), grupo: 'Banco' },
    { id: 'costeCapital', etiqueta: 'Coste de capital objetivo', tipo: 'porcentaje', defecto: pc(defaults.banco.costeCapital), grupo: 'Banco' },
  ],
  calcular(v) {
    return resultadoOperacion(calcularEstructura(configDesdeCampos(v)));
  },
};

/**
 * Aplica a una configuración completa SOLO los campos indicados (los que trae un archivo
 * importado), sin tocar lo demás: tramos extra, series año a año, IRS, ajustes… (D-059).
 * @param {object} entrada   configuración actual
 * @param {object} v         valores leídos de los campos (leerCampos)
 * @param {string[]} ids     campos que hay que aplicar
 */
export function aplicarCamposAConfig(entrada, v, ids) {
  const c = normalizarConfig(entrada);
  const hay = new Set(ids);
  const fijo = (valor) => ({ modo: 'fijo', valor, valores: [] });
  const tramo = (k) => {
    while (c.tramos.length <= k) c.tramos.push({ ...clonar(defaults.tramos[Math.min(c.tramos.length, 1)]) });
    return c.tramos[k];
  };
  if (hay.has('escenario')) c.escenario = v.escenario;
  if (hay.has('ebitda0')) c.empresa.ebitda0 = v.ebitda0;
  if (hay.has('ebitda') && v.ebitda?.length) c.empresa.ebitda = { modo: 'anual', valor: v.ebitda[0], valores: v.ebitda };
  for (const k of ['capex', 'anof', 'da', 'caja']) if (hay.has(k)) c.empresa[k] = fijo(v[k]);
  if (hay.has('impuesto')) c.empresa.impuesto = v.impuesto;
  for (const [k, letra] of [[0, 'A'], [1, 'B']]) {
    if (hay.has(`importe${letra}`)) tramo(k).importe = v[`importe${letra}`];
    if (hay.has(`plazo${letra}`)) tramo(k).plazo = v[`plazo${letra}`];
    if (hay.has(`perfil${letra}`)) tramo(k).perfil = v[`perfil${letra}`];
  }
  if (hay.has('margenB')) tramo(1).margenAdicional = v.margenB;
  if (hay.has('comision')) c.comisiones.apertura = v.comision;
  for (const [id, k] of [['dfnMax', 'dfnEbitda'], ['dscrMin', 'dscr'], ['icrMin', 'icr']]) if (hay.has(id)) c.covenants[k] = { activo: true, ...fijo(v[id]) };
  if (hay.has('euribor')) c.precio.euribor = fijo(v.euribor);
  if (hay.has('rejilla')) c.precio.rejilla.filas = leerRejilla(v.rejilla);
  if (hay.has('cobertura')) c.irs.cobertura = v.cobertura;
  if (hay.has('tipoSwap')) c.irs.tipoSwap = fijo(v.tipoSwap);
  if (hay.has('spread')) c.irs.spread = v.spread;
  for (const k of ['costeFondos', 'pd']) if (hay.has(k)) c.banco[k] = fijo(v[k]);
  for (const k of ['lgd', 'opex', 'capital', 'costeCapital']) if (hay.has(k)) c.banco[k] = v[k];
  return c;
}

/** Textos de los campos del formulario a partir de una configuración completa (informe, plantilla). */
export function textosDesdeConfig(cfg) {
  const v1 = (s) => (s.modo === 'anual' && s.valores?.length ? s.valores[0] : s.valor);
  const [A, B] = [cfg.tramos[0], cfg.tramos[1] ?? cfg.tramos[0]];
  const perfil = (t) => (['lineal', 'frances', 'bullet'].includes(t.perfil) ? t.perfil : 'lineal');
  const n = Math.max(cfg.empresa.anios, ...cfg.tramos.map((t) => Number(t.inicio || 0) + Number(t.plazo || 0)));
  const serieEbitda = cfg.empresa.ebitda.modo === 'anual' && cfg.empresa.ebitda.valores.length
    ? cfg.empresa.ebitda.valores : Array(n).fill(cfg.empresa.ebitda.valor);
  return {
    escenario: cfg.escenario, ebitda0: es(cfg.empresa.ebitda0), ebitda: serieEbitda.map((x) => es(x)).join('; '),
    capex: es(v1(cfg.empresa.capex)), anof: es(v1(cfg.empresa.anof)), da: es(v1(cfg.empresa.da)), impuesto: pc(cfg.empresa.impuesto), caja: es(v1(cfg.empresa.caja)),
    importeA: es(A.importe), plazoA: String(A.plazo), perfilA: perfil(A),
    importeB: es(B.importe), plazoB: String(B.plazo), perfilB: perfil(B), margenB: pc(B.margenAdicional), comision: pc(cfg.comisiones.apertura),
    dfnMax: es(v1(cfg.covenants.dfnEbitda)), dscrMin: es(v1(cfg.covenants.dscr)), icrMin: es(v1(cfg.covenants.icr)),
    euribor: pc(v1(cfg.precio.euribor)),
    rejilla: cfg.precio.rejilla.filas.map((f) => `${Number.isFinite(f.umbral) ? es(f.umbral) : 'resto'}; ${pc(f.margen)}`).join('\n'),
    cobertura: pc(cfg.irs.cobertura), tipoSwap: pc(v1(cfg.irs.tipoSwap)), spread: pc(cfg.irs.spread),
    costeFondos: pc(v1(cfg.banco.costeFondos)), pd: pc(v1(cfg.banco.pd)), lgd: pc(cfg.banco.lgd), opex: pc(cfg.banco.opex),
    capital: pc(cfg.banco.capital), costeCapital: pc(cfg.banco.costeCapital),
  };
}

/** Resultado en el formato común de Operativa a partir del cálculo completo (también lo usa la interfaz propia). */
export function resultadoOperacion(r) {
    const k = r.kpis; const a1 = r.anios[0];
    const minDscr = r.anios.filter((a) => Number.isFinite(a.dscr)).reduce((p, a) => (!p || a.dscr < p.dscr ? a : p), null);
    return {
      resultados: [
        { id: 'entregado', etiqueta: 'Entregado al cliente (M€)', valor: k.entregado, formato: 'num:2', destacado: true },
        { id: 'devuelto', etiqueta: 'Total que nos devuelve (M€)', valor: k.totalDevuelto, formato: 'num:2', destacado: true },
        { id: 'tir', etiqueta: 'TIR del banco (IRR)', valor: k.tirBanco, formato: 'pct:2', destacado: true },
        { id: 'raroc1', etiqueta: 'RAROC año 1', valor: k.raroc1, formato: 'pct:2', destacado: true, estado: estado(k.semaforoRaroc),
          nota: `Frente al coste de capital del ${es(k.costeCapital * 100)} %` },
        { id: 'intereses', etiqueta: 'Intereses totales (M€)', valor: k.intereses, formato: 'num:2' },
        { id: 'deudaMaxima', etiqueta: 'Deuda máxima (M€)', valor: k.deudaMaxima, formato: 'num:2' },
        { id: 'dscr1', etiqueta: 'DSCR año 1', valor: a1.dscr, formato: 'veces:2', grupo: 'Covenants', estado: estado(a1.semaforos.dscr) },
        { id: 'dscrMin', etiqueta: `DSCR mínimo (año ${minDscr?.anio ?? '—'})`, valor: minDscr?.dscr ?? null, formato: 'veces:2', grupo: 'Covenants', estado: estado(minDscr?.semaforos.dscr) },
        { id: 'icr1', etiqueta: 'ICR año 1', valor: a1.icr, formato: 'veces:2', grupo: 'Covenants', estado: estado(a1.semaforos.icr) },
        { id: 'dfn1', etiqueta: 'DFN/EBITDA al cierre del año 1', valor: a1.dfnEbitda, formato: 'veces:2', grupo: 'Covenants', estado: estado(a1.semaforos.dfnEbitda) },
        { id: 'margen1', etiqueta: 'Margen año 1 (rejilla)', valor: a1.margenBase, formato: 'pct:2', grupo: 'Precio' },
        { id: 'ingresoSwap', etiqueta: 'Ingreso del swap para el banco (M€)', valor: k.ingresoSwap, formato: 'num:2', grupo: 'Precio' },
      ],
      convenciones: {
        base: r.cfg.calculo.base === '30/360' ? '30/360 (periodos iguales); interés sobre el saldo al inicio de cada periodo' : `${r.cfg.calculo.base}; interés sobre el saldo al inicio de cada periodo`,
        periodicidad: { 1: 'Anual', 2: 'Semestral', 4: 'Trimestral' }[r.m] ?? 'Anual',
        nominalEfectivo: 'Tipos nominales anuales (Euríbor + margen); TIR del banco efectiva anual',
        comisiones: `Apertura ${es(r.cfg.comisiones.apertura * 100)} % descontada del importe entregado; en el RAROC se reparte entre los años del plazo`,
      },
      avisos: [...r.alertas.map((x) => x.texto), ...r.avisos, ...r.resumen],
      tabla: tablaCalendario(r),
    };
}
