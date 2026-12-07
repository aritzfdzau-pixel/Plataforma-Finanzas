// P-033 · Estructuración de una financiación corporativa (D-056). Funciones puras (sin DOM).
//
// Lo que hace un analista de banca de empresas al estructurar un préstamo: dimensionar los
// tramos, comprobar las coberturas (DSCR, ICR, DFN/EBITDA), poner precio con una rejilla de
// margen (margin ratchet), añadir la cobertura de tipos (IRS) y calcular la rentabilidad para el
// banco (TIR y RAROC). Todos los supuestos viven en `defaults`; nada está fijo en el código.
//
// Unidades: importes en millones de euros (M€); tipos en tanto por uno (0,021 = 2,10 %).
// Calendario: «año t» = año t de la financiación (t = 1…n). El interés de cada periodo se
// calcula sobre el saldo al inicio del periodo. El margen del año t sale de la rejilla con el
// ratio del cierre del año anterior (retardo de 1 año, como en los contratos).
import { tir as tirFlujos } from './finanzas.js';
import { numero } from '../../web/js/lib/formato.js';

const serie = (valor, valores = []) => ({ modo: valores.length ? 'anual' : 'fijo', valor, valores });

/** Caso de ejemplo (inventado). Cada número es editable en la interfaz. */
export const defaults = Object.freeze({
  version: 1,
  escenario: 'base',
  empresa: {
    ebitda0: 10,
    // EBITDA de cada año de la financiación (año 1 = el del último cierre; luego la proyección).
    ebitda: serie(10, [10, 10.5, 11, 11.5, 12, 12.5, 13]),
    capex: serie(2), anof: serie(0.5), da: serie(1.5),
    caja: serie(2), // caja mínima que se mantiene en balance (resta en la DFN)
    impuesto: 0.25,
    anios: 7,
    multiploMaximo: 3.5, // DFN/EBITDA máximo para dimensionar la deuda
  },
  tramos: [
    { id: 'A', nombre: 'Tramo A', tipo: 'termino', importe: 20, plazo: 7, inicio: 0, perfil: 'lineal', porcentajes: [], carencia: 0, margenAdicional: 0, comision: null, dispuesto: 1 },
    { id: 'B', nombre: 'Tramo B', tipo: 'termino', importe: 15, plazo: 7, inicio: 0, perfil: 'bullet', porcentajes: [], carencia: 0, margenAdicional: 0.005, comision: null, dispuesto: 1 },
  ],
  comisiones: { apertura: 0.01, estudio: 0, disponibilidad: 0.0035, agencia: 0 },
  precio: {
    indice: 'euribor', plazoEuribor: '12M', euribor: serie(0.021), tipoFijo: 0.03,
    suelo: { activo: true, nivel: 0 },
    rejilla: {
      ratio: 'dfn', retardo: 1,
      // DFN/EBITDA: margen de la primera fila con ratio ≤ umbral (null = sin límite).
      filas: [{ umbral: 2, margen: 0.02 }, { umbral: 2.5, margen: 0.0225 }, { umbral: 3, margen: 0.025 }, { umbral: null, margen: 0.0275 }],
    },
  },
  covenants: {
    dfnEbitda: { activo: true, ...serie(3.5) },
    dscr: { activo: true, ...serie(1.2) },
    icr: { activo: true, ...serie(3) },
  },
  irs: { activo: true, cobertura: 0.6, tipoSwap: serie(0.023), plazo: 7, nocional: 'amortizable', spread: 0.0015 },
  banco: { costeFondos: serie(0.003), pd: serie(0.01), lgd: 0.45, opex: 0.003, capital: 0.1, costeCapital: 0.11, impuesto: 0.25 },
  calculo: { periodicidad: 1, base: '30/360', fechaInicio: '2027-01-01' },
  escenarios: {
    pesimista: { crecimientoEbitda: 0, choqueEuribor: 0.015 },
    optimista: { crecimientoEbitda: 0.08, choqueEuribor: 0 },
  },
  // Análisis de sensibilidad (D-057): pasos del tornado y ejes de la tabla de dos variables.
  sensibilidad: {
    metrica: 'dscrMin',
    pasos: { ebitda: 0.1, euribor: 0.01, capex: 0.2, margen: 0.0025, plazoA: 1, costeFondos: 0.0025, pd: 0.5 },
    tabla: {
      metrica: 'dscrMin',
      filas: 'ebitda', valoresFilas: [-0.2, -0.15, -0.1, -0.05, 0, 0.05, 0.1],
      columnas: 'euribor', valoresColumnas: [-0.01, 0, 0.01, 0.02],
    },
  },
});

/** Rejilla de ejemplo cuando el ratio que activa el margen es el DSCR (margen de la primera fila con DSCR ≥ umbral). */
export const REJILLA_DSCR = Object.freeze([{ umbral: 1.6, margen: 0.02 }, { umbral: 1.4, margen: 0.0225 }, { umbral: 1.25, margen: 0.025 }, { umbral: null, margen: 0.0275 }]);
export const PERFILES = Object.freeze(['lineal', 'frances', 'bullet', 'personalizado']);
export const PLAZO_MAXIMO = 15;

// ------------------------------------------------------------------------------------------
// Configuración: copia, normalización y series año a año
// ------------------------------------------------------------------------------------------
export const clonar = (x) => JSON.parse(JSON.stringify(x));

const esObjeto = (x) => x && typeof x === 'object' && !Array.isArray(x);
/** Une `cfg` sobre los valores por defecto (para importar JSON o recuperar escenarios guardados). */
export function normalizarConfig(cfg = {}) {
  const unir = (base, extra) => {
    if (!esObjeto(base)) return extra === undefined ? clonar(base) : clonar(extra);
    const r = {};
    for (const k of new Set([...Object.keys(base), ...Object.keys(extra ?? {})])) {
      r[k] = esObjeto(base[k]) && esObjeto(extra?.[k]) ? unir(base[k], extra[k]) : clonar(extra?.[k] !== undefined ? extra[k] : base[k]);
    }
    return r;
  };
  const r = unir(defaults, esObjeto(cfg) ? cfg : {});
  if (!Array.isArray(r.tramos) || !r.tramos.length) r.tramos = clonar(defaults.tramos);
  r.tramos = r.tramos.map((t, k) => ({ ...clonar(defaults.tramos[Math.min(k, 1)]), ...t }));
  if (!Array.isArray(r.precio.rejilla.filas) || !r.precio.rejilla.filas.length) r.precio.rejilla.filas = clonar(defaults.precio.rejilla.filas);
  return r;
}

/** Valores de una serie para n años (modo «Igual todos los años» o «Año a año»; se repite el último). */
export function valoresSerie(s, n) {
  if (typeof s === 'number') return Array(n).fill(s);
  if (s?.modo === 'anual' && s.valores?.length) return Array.from({ length: n }, (_, k) => Number(s.valores[Math.min(k, s.valores.length - 1)]));
  return Array(n).fill(Number(s?.valor ?? 0));
}

/** Acciones rápidas de las series: copiar a todos, crecer x % anual, desplazar (± pb). */
export function copiarATodos(s, n) { const v = valoresSerie(s, n)[0]; return { ...s, modo: 'anual', valor: v, valores: Array(n).fill(v) }; }
export function crecerSerie(s, x, n) { const v0 = valoresSerie(s, n)[0]; return { ...s, modo: 'anual', valores: Array.from({ length: n }, (_, k) => v0 * (1 + x) ** k) }; }
export function desplazarSerie(s, delta, n) {
  return s.modo === 'anual' ? { ...s, valores: valoresSerie(s, n).map((v) => v + delta) } : { ...s, valor: Number(s.valor) + delta };
}

/** Presets de la curva del Euríbor a partir de un nivel `base`. */
export const PRESETS_EURIBOR = Object.freeze([
  { id: 'actual', nombre: 'Actual' }, { id: 'mas100', nombre: '+100 pb' }, { id: 'menos100', nombre: '−100 pb' },
  { id: 'sube50', nombre: 'Sube 50 pb/año' }, { id: 'baja25', nombre: 'Baja 25 pb/año' },
]);
export function presetEuribor(preset, base, n) {
  const paso = { sube50: 0.005, baja25: -0.0025 }[preset];
  if (paso !== undefined) return { modo: 'anual', valor: base, valores: Array.from({ length: n }, (_, k) => base + paso * k) };
  const choque = { mas100: 0.01, menos100: -0.01 }[preset] ?? 0;
  return { modo: 'fijo', valor: base + choque, valores: [] };
}

/** Curva escrita a mano: «2,10; 2,25; 2,40» (en %) → serie año a año. */
export function leerCurva(texto) {
  const v = String(texto ?? '').split(/[\s;|]+/).filter(Boolean).map((t) => Number(t.replace(/%/g, '').replace(/\./g, '').replace(/,/g, '.')) / 100);
  if (!v.length || v.some((x) => !Number.isFinite(x))) throw new Error('Escribe la curva en %, separada por «;» (p. ej. 2,10; 2,25; 2,40).');
  return { modo: 'anual', valor: v[0], valores: v };
}

// ------------------------------------------------------------------------------------------
// Piezas del cálculo
// ------------------------------------------------------------------------------------------
/** Margen de la rejilla para un ratio. DFN/EBITDA: primera fila con ratio ≤ umbral; DSCR: con ratio ≥ umbral. */
export function margenRejilla(filas, ratioValor, tipo = 'dfn') {
  if (!filas?.length) return 0;
  const conUmbral = filas.filter((f) => Number.isFinite(f.umbral));
  const resto = filas.find((f) => !Number.isFinite(f.umbral));
  if (tipo === 'dscr') {
    if (!Number.isFinite(ratioValor)) return Math.max(...filas.map((f) => f.margen)); // sin dato: el más prudente
    const f = [...conUmbral].sort((a, b) => b.umbral - a.umbral).find((x) => ratioValor >= x.umbral);
    return (f ?? resto ?? [...conUmbral].sort((a, b) => a.umbral - b.umbral)[0]).margen;
  }
  if (!Number.isFinite(ratioValor)) return Math.max(...filas.map((f) => f.margen));
  const f = [...conUmbral].sort((a, b) => a.umbral - b.umbral).find((x) => ratioValor <= x.umbral);
  return (f ?? resto ?? [...conUmbral].sort((a, b) => b.umbral - a.umbral)[0]).margen;
}

/** Semáforo de un covenant: 'ok' (holgura > 10 %), 'justo' (cumple), 'incumple'; null si no aplica. */
export function semaforoCovenant(valor, limite, tipo) {
  if (!Number.isFinite(valor) || !Number.isFinite(limite)) return null;
  if (tipo === 'min') return valor >= limite * 1.1 ? 'ok' : valor >= limite ? 'justo' : 'incumple';
  return valor <= limite * 0.9 ? 'ok' : valor <= limite ? 'justo' : 'incumple';
}

const BASES_DIAS = { 'ACT/360': 360, 'ACT/365': 365 };
/** Fracción de año de cada periodo según la base (30/360: 1/m; Act/360 y Act/365: días reales del calendario). */
export function fraccionesPeriodo(fechaInicio, m, periodos, base) {
  if (base === '30/360' || !BASES_DIAS[base]) return Array(periodos).fill(1 / m);
  const d0 = new Date(`${fechaInicio}T00:00:00Z`);
  const fecha = (k) => new Date(Date.UTC(d0.getUTCFullYear(), d0.getUTCMonth() + (12 / m) * k, d0.getUTCDate()));
  return Array.from({ length: periodos }, (_, k) => (fecha(k + 1) - fecha(k)) / 86400000 / BASES_DIAS[base]);
}

/** Años de la financiación: el vencimiento más lejano de los tramos (como mínimo 1). */
export const aniosFinanciacion = (cfg) => Math.max(1, ...cfg.tramos.map((t) => Number(t.inicio || 0) + Number(t.plazo || 0)));

/** Supuestos efectivos del escenario elegido (Base, Pesimista u Optimista). */
export function supuestosEscenario(cfg, n) {
  const esc = cfg.escenario === 'base' ? null : cfg.escenarios?.[cfg.escenario];
  const ebitda = esc && Number.isFinite(esc.crecimientoEbitda)
    ? Array.from({ length: n }, (_, k) => cfg.empresa.ebitda0 * (1 + esc.crecimientoEbitda) ** (k + 1 - (esc.crecimientoEbitda === 0 ? 1 : 0)))
    : valoresSerie(cfg.empresa.ebitda, n);
  // Choques del análisis de sensibilidad (D-057), encima del escenario: EBITDA × (1 + x) en los
  // años de la financiación (el año 0 es el último cierre y no cambia) y Euríbor + x.
  const ch = cfg.choques ?? {};
  const fEbitda = 1 + (Number(ch.ebitda) || 0);
  const choque = (esc?.choqueEuribor ?? 0) + (Number(ch.euribor) || 0);
  return { ebitda: ebitda.map((v) => v * fEbitda), euribor: valoresSerie(cfg.precio.euribor, n).map((v) => v + choque), choqueEuribor: choque };
}

// ------------------------------------------------------------------------------------------
// Cálculo completo
// ------------------------------------------------------------------------------------------
/**
 * Calendario, KPIs, covenants, avisos y resumen de una estructura.
 * @param {object} entrada  configuración (se normaliza sobre `defaults`)
 */
export function calcularEstructura(entrada) {
  const cfg = normalizarConfig(entrada);
  const m = [1, 2, 4].includes(Number(cfg.calculo.periodicidad)) ? Number(cfg.calculo.periodicidad) : 1;
  const n = aniosFinanciacion(cfg);
  const P = n * m;
  const fr = fraccionesPeriodo(cfg.calculo.fechaInicio, m, P, cfg.calculo.base);
  const esc = supuestosEscenario(cfg, n);
  const E = esc.ebitda;
  const capex = valoresSerie(cfg.empresa.capex, n); const anof = valoresSerie(cfg.empresa.anof, n);
  const da = valoresSerie(cfg.empresa.da, n); const caja = valoresSerie(cfg.empresa.caja, n);
  const swapT = valoresSerie(cfg.irs.tipoSwap, n); const cf = valoresSerie(cfg.banco.costeFondos, n);
  const pd = valoresSerie(cfg.banco.pd, n);
  const cov = Object.fromEntries(['dfnEbitda', 'dscr', 'icr'].map((k) => [k, cfg.covenants[k]?.activo ? valoresSerie(cfg.covenants[k], n) : null]));
  const fijo = cfg.precio.indice === 'fijo';
  const indice = (t) => {
    const base = fijo ? cfg.precio.tipoFijo : esc.euribor[t];
    return !fijo && cfg.precio.suelo?.activo ? Math.max(base, cfg.precio.suelo.nivel) : base;
  };
  const rej = cfg.precio.rejilla;
  const retardo = rej.ratio === 'dscr' ? 1 : (Number(rej.retardo) === 0 ? 0 : 1);

  // Tramos: importe dispuesto, comisión de apertura y periodos.
  const tramos = cfg.tramos.map((t) => {
    const rcf = t.tipo === 'rcf';
    const dispuesto = rcf ? Math.max(0, Math.min(1, Number(t.dispuesto ?? 0))) * t.importe : t.importe;
    const p0 = Math.round(Number(t.inicio || 0) * m); const k = Math.max(1, Math.round(Number(t.plazo) * m));
    return {
      ...t, rcf, dispuesto, p0, pFin: p0 + k, k, carenciaP: rcf ? 0 : Math.min(k - 1, Math.round(Number(t.carencia || 0) * m)),
      perfilEf: rcf ? 'bullet' : t.perfil, comisionPct: t.comision ?? cfg.comisiones.apertura, saldo: 0,
    };
  });
  const upfront = tramos.reduce((s, t) => s + t.importe * t.comisionPct, 0) + tramos.reduce((s, t) => s + t.importe, 0) * cfg.comisiones.estudio;
  const totalImporte = tramos.reduce((s, t) => s + t.importe, 0);
  const plazoMax = Math.max(...tramos.map((t) => (t.p0 + t.k) / m));

  const flujosBanco = Array(P + 1).fill(0);
  const servicioP = Array(P).fill(0); // servicio + comisiones periódicas de cada periodo (cobro al final)
  let entregado = 0;
  const anios = [];
  let deudaCierreAnterior = null; let dscrAnterior = null;
  for (let t = 0; t < n; t++) {
    // Disposiciones al inicio del año (tramos con inicio = t).
    for (const tr of tramos) {
      if (tr.p0 === t * m) {
        tr.saldo = tr.dispuesto;
        const neto = tr.dispuesto - tr.importe * tr.comisionPct - tr.importe * cfg.comisiones.estudio;
        entregado += neto; flujosBanco[t * m] -= neto;
      }
    }
    const deudaInicio = tramos.reduce((s, tr) => s + tr.saldo, 0);
    // Ratio que fija el margen del año.
    let ratio;
    if (rej.ratio === 'dscr') ratio = dscrAnterior;
    else if (retardo === 1) ratio = ((t === 0 ? deudaInicio : deudaCierreAnterior) - caja[Math.max(0, t - 1)]) / (t === 0 ? cfg.empresa.ebitda0 : E[t - 1]);
    else ratio = (deudaInicio - caja[t]) / E[t];
    const margenBase = margenRejilla(rej.filas, ratio, rej.ratio);

    const fila = {
      anio: t + 1, ratio, margenBase, indice: indice(t), ebitda: E[t], capex: capex[t], anof: anof[t], da: da[t], caja: caja[t],
      deudaInicio: {}, deudaCierre: {}, margen: {}, principalTramo: {}, interesesTramo: {},
      intereses: 0, principal: 0, bullet: 0, comisionesPeriodicas: 0, nocional: 0, costeSwap: 0, ingresoSwap: 0, deudaAnioBanco: 0,
    };
    for (const tr of tramos) { fila.deudaInicio[tr.id] = tr.saldo; fila.margen[tr.id] = margenBase + tr.margenAdicional; fila.principalTramo[tr.id] = 0; fila.interesesTramo[tr.id] = 0; }
    const deudaInicialTotal = tramos.reduce((s, tr) => s + tr.dispuesto, 0);
    fila.nocional = cfg.irs.activo && !fijo && t < cfg.irs.plazo ? cfg.irs.cobertura * (cfg.irs.nocional === 'fijo' ? Math.min(deudaInicialTotal, deudaInicio / Math.max(cfg.irs.cobertura, 1e-9)) : deudaInicio) : 0;

    for (let q = 0; q < m; q++) {
      const p = t * m + q; const f = fr[p];
      for (const tr of tramos) {
        if (q > 0 && tr.p0 === p) { // disposición dentro del año
          tr.saldo = tr.dispuesto;
          const neto = tr.dispuesto - tr.importe * tr.comisionPct - tr.importe * cfg.comisiones.estudio;
          entregado += neto; flujosBanco[p] -= neto;
        }
      }
      let nocionalP = 0;
      const deudaP = tramos.reduce((s, tr) => s + tr.saldo, 0);
      if (cfg.irs.activo && !fijo && p < cfg.irs.plazo * m) {
        nocionalP = cfg.irs.cobertura * (cfg.irs.nocional === 'fijo' ? Math.min(deudaInicialTotal, deudaP / Math.max(cfg.irs.cobertura, 1e-9)) : deudaP);
      }
      fila.costeSwap += nocionalP * (swapT[t] - esc.euribor[t]) * f;
      fila.ingresoSwap += cfg.irs.spread * nocionalP * f;
      fila.deudaAnioBanco += deudaP * f;
      for (const tr of tramos) {
        if (p < tr.p0 || p >= tr.pFin) continue;
        const tipo = indice(t) + fila.margen[tr.id];
        const interes = tr.saldo * tipo * f;
        const j = p - tr.p0; // periodo dentro del tramo
        let amort = 0;
        if (j >= tr.carenciaP) {
          const restantes = tr.k - j;
          if (tr.perfilEf === 'bullet') amort = j === tr.k - 1 ? tr.saldo : 0;
          else if (tr.perfilEf === 'lineal') amort = Math.min(tr.saldo, tr.dispuesto / (tr.k - tr.carenciaP));
          else if (tr.perfilEf === 'frances') {
            const i = tipo * f;
            amort = Math.abs(i) < 1e-12 ? tr.saldo / restantes : Math.min(tr.saldo, (tr.saldo * i) / (1 - (1 + i) ** -restantes) - interes);
          } else { // personalizado: % del importe por año, repartido entre los periodos del año
            const anioTramo = Math.floor(j / m);
            const pct = Number(tr.porcentajes?.[anioTramo] ?? 0);
            amort = Math.min(tr.saldo, (tr.dispuesto * pct) / m);
          }
          if (j === tr.k - 1) amort = tr.saldo; // al vencimiento se devuelve lo que quede
        }
        if (tr.rcf) {
          const disp = (tr.importe - tr.dispuesto) * cfg.comisiones.disponibilidad * f;
          fila.comisionesPeriodicas += disp; servicioP[p] += disp;
        }
        servicioP[p] += interes + amort;
        fila.interesesTramo[tr.id] += interes; fila.intereses += interes;
        fila.principalTramo[tr.id] += amort; fila.principal += amort;
        if (tr.perfilEf === 'bullet' && j === tr.k - 1) fila.bullet += amort;
        tr.saldo -= amort;
        if (tr.saldo < 1e-12) tr.saldo = 0;
      }
      if (deudaP > 0) { fila.comisionesPeriodicas += cfg.comisiones.agencia * f; servicioP[p] += cfg.comisiones.agencia * f; }
    }
    for (const tr of tramos) fila.deudaCierre[tr.id] = tr.saldo;
    fila.deudaInicioTotal = deudaInicio;
    fila.deudaCierreTotal = tramos.reduce((s, tr) => s + tr.saldo, 0);
    fila.servicio = fila.intereses + fila.principal;
    fila.impuestos = Math.max(0, cfg.empresa.impuesto * (E[t] - da[t] - fila.intereses));
    fila.cfads = E[t] - capex[t] - anof[t] - fila.impuestos;
    const servicioDscr = fila.servicio - fila.bullet;
    fila.dscr = servicioDscr > 1e-12 ? fila.cfads / servicioDscr : null;
    fila.dscrNota = fila.bullet > 0 ? 'se refinancia' : null;
    fila.dfnVencimiento = fila.bullet > 0 ? (fila.bullet - caja[t]) / E[t] : null;
    fila.icr = fila.intereses > 1e-12 ? E[t] / fila.intereses : null;
    fila.dfnEbitda = (fila.deudaCierreTotal - caja[t]) / E[t];
    // Rentabilidad del banco (RAROC del año).
    const plazoAnios = Math.max(1, Math.round(plazoMax));
    const comisionAnio = t < plazoAnios ? upfront / plazoAnios : 0;
    const deudaRaroc = fila.deudaAnioBanco; // saldo × fracción de año (= deuda al inicio si es anual)
    const costeFondos = (esc.euribor[t] + cf[t]) * deudaRaroc;
    const perdidaEsperada = pd[t] * cfg.banco.lgd * deudaRaroc;
    const opex = cfg.banco.opex * deudaRaroc;
    const beneficio = (fila.intereses + comisionAnio + fila.comisionesPeriodicas - costeFondos - perdidaEsperada - opex) * (1 - cfg.banco.impuesto);
    const capital = cfg.banco.capital * deudaInicio;
    fila.comisionApertura = comisionAnio;
    fila.raroc = capital > 1e-12 ? beneficio / capital : null;
    fila.beneficioBanco = beneficio;
    // Covenants del año
    fila.limites = { dfnEbitda: cov.dfnEbitda?.[t] ?? null, dscr: cov.dscr?.[t] ?? null, icr: cov.icr?.[t] ?? null };
    fila.semaforos = {
      dscr: cov.dscr ? semaforoCovenant(fila.dscr, cov.dscr[t], 'min') : null,
      icr: cov.icr ? semaforoCovenant(fila.icr, cov.icr[t], 'min') : null,
      dfnEbitda: cov.dfnEbitda ? semaforoCovenant(fila.dfnEbitda, cov.dfnEbitda[t], 'max') : null,
      raroc: semaforoCovenant(fila.raroc, cfg.banco.costeCapital, 'min'),
    };
    anios.push(fila);
    deudaCierreAnterior = fila.deudaCierreTotal; dscrAnterior = fila.dscr;
  }
  // Flujos del banco: t0 = −entregado; al final de cada periodo, servicio + comisiones periódicas.
  for (let p = 0; p < P; p++) flujosBanco[p + 1] += servicioP[p];
  const t = tirFlujos(flujosBanco.slice(0, P + 1));
  const tirBanco = t.tir === null ? null : (1 + t.tir) ** m - 1;

  const totalDevuelto = anios.reduce((s, a) => s + a.servicio + a.comisionesPeriodicas, 0);
  const intereses = anios.reduce((s, a) => s + a.intereses, 0);
  const deudaMaxima = calcularDeudaMaxima(cfg, anios, E, cov);
  const kpis = {
    entregado, totalDevuelto, intereses, tirBanco, raroc1: anios[0]?.raroc ?? null,
    semaforoRaroc: anios[0]?.semaforos.raroc ?? null, costeCapital: cfg.banco.costeCapital,
    ingresoSwap: anios.reduce((s, a) => s + a.ingresoSwap, 0), costeSwap: anios.reduce((s, a) => s + a.costeSwap, 0),
    comisionesIniciales: upfront, deudaTotal: totalImporte, deudaMaxima: deudaMaxima.valor,
  };
  const res = { cfg, n, m, anios, kpis, deudaMaxima, tramos: tramos.map(({ id, nombre, importe, dispuesto, plazo, perfilEf, rcf }) => ({ id, nombre, importe, dispuesto, plazo, perfil: perfilEf, rcf })), flujosBanco: flujosBanco.slice(0, P + 1) };
  res.alertas = alertasCovenants(res);
  res.avisos = validarConfig(cfg, res);
  res.resumen = resumenEnFrases(res);
  return res;
}

/**
 * Deuda máxima = mín(múltiplo × EBITDA año 0 + caja ; deuda que permite el DSCR mínimo).
 * La segunda es el valor actual de CFADS_t / DSCR mínimo_t descontado al tipo medio de la
 * estructura de cada año (intereses / deuda al inicio), más los tramos bullet (que se
 * refinancian y no se pagan con el CFADS).
 */
export function calcularDeudaMaxima(cfg, anios, E, cov) {
  const porMultiplo = cfg.empresa.multiploMaximo * cfg.empresa.ebitda0 + valoresSerie(cfg.empresa.caja, 1)[0];
  let porDscr = null;
  const dscrMin = cov.dscr ?? Array(anios.length).fill(cfg.covenants.dscr?.valor ?? 1.2);
  let factor = 1; let suma = 0;
  for (const [t, a] of anios.entries()) {
    const tipo = a.deudaInicioTotal > 1e-12 ? a.intereses / a.deudaInicioTotal : a.indice + a.margenBase;
    factor *= 1 + tipo;
    const disponibleServicio = a.cfads / dscrMin[t];
    suma += disponibleServicio / factor;
  }
  const bullets = cfg.tramos.filter((t) => t.perfil === 'bullet' || t.tipo === 'rcf').reduce((s, t) => s + (t.tipo === 'rcf' ? t.importe * (t.dispuesto ?? 0) : t.importe), 0);
  // Los intereses de los bullet también se pagan con el CFADS: la capacidad amortizable es la
  // suma descontada menos el valor actual de esos intereses.
  let interesesBullet = 0; factor = 1;
  for (const a of anios) {
    const tipo = a.deudaInicioTotal > 1e-12 ? a.intereses / a.deudaInicioTotal : a.indice + a.margenBase;
    factor *= 1 + tipo;
    const ib = cfg.tramos.filter((t) => t.perfil === 'bullet' || t.tipo === 'rcf').reduce((s, t) => s + (a.interesesTramo[t.id] ?? 0), 0);
    interesesBullet += ib / factor;
  }
  porDscr = Math.max(0, suma - interesesBullet) + bullets;
  void E;
  return { valor: Math.min(porMultiplo, porDscr), porMultiplo, porDscr, limita: porMultiplo <= porDscr ? 'multiplo' : 'dscr' };
}

const x = (v, d = 2) => `${numero(v, d)}x`;
/** «Tramo A» → «tramo A» dentro de una frase. */
export const minus = (nombre) => String(nombre).replace(/^Tramo\b/, 'tramo');
const pctTxt = (v, d = 2) => `${numero(v * 100, d)}%`;
const meur = (v) => `${numero(v, 2)} M€`;

/** Alertas en lenguaje natural de los covenants incumplidos (el primer año de cada uno). */
export function alertasCovenants(res) {
  const alertas = [];
  const primero = (clave) => res.anios.find((a) => a.semaforos[clave] === 'incumple');
  const a = primero('dscr');
  if (a) {
    const principales = res.tramos.filter((t) => t.perfil !== 'bullet').map((t) => [t, a.principalTramo[t.id] ?? 0]).sort((p, q) => q[1] - p[1]);
    const causa = principales[0]?.[1] > 1e-9
      ? `la amortización del ${minus(principales[0][0].nombre)} es demasiado rápida`
      : 'los intereses son demasiado altos para el flujo de caja de ese año';
    alertas.push({ covenant: 'dscr', anio: a.anio, texto: `El DSCR del año ${a.anio} es ${x(a.dscr)} y el mínimo es ${x(a.limites.dscr)} → ${causa}.` });
  }
  const d = primero('dfnEbitda');
  if (d) alertas.push({ covenant: 'dfnEbitda', anio: d.anio, texto: `El DFN/EBITDA del año ${d.anio} es ${x(d.dfnEbitda)} y el máximo es ${x(d.limites.dfnEbitda)} → la deuda es demasiado alta para el EBITDA de ese año.` });
  const i = primero('icr');
  if (i) alertas.push({ covenant: 'icr', anio: i.anio, texto: `El ICR del año ${i.anio} es ${x(i.icr)} y el mínimo es ${x(i.limites.icr)} → los intereses pesan demasiado frente al EBITDA.` });
  return alertas;
}

/** Avisos amables (no bloqueantes) sobre los datos introducidos. */
export function validarConfig(cfg, res = null) {
  const avisos = [];
  const total = cfg.tramos.reduce((s, t) => s + Number(t.importe || 0), 0);
  if (res && total > res.deudaMaxima.valor + 1e-9) avisos.push(`La suma de tramos (${meur(total)}) supera la deuda máxima (${meur(res.deudaMaxima.valor)}).`);
  const plazoMax = Math.max(...cfg.tramos.map((t) => Number(t.inicio || 0) + Number(t.plazo || 0)));
  for (const t of cfg.tramos) {
    if (!(t.importe > 0)) avisos.push(`El importe del ${minus(t.nombre)} debe ser mayor que 0.`);
    if (!(t.plazo >= 1)) avisos.push(`El plazo del ${minus(t.nombre)} debe ser de al menos 1 año.`);
    if (t.perfil === 'personalizado' && t.tipo !== 'rcf') {
      const suma = (t.porcentajes ?? []).slice(0, t.plazo).reduce((s, v) => s + Number(v || 0), 0);
      if (Math.abs(suma - 1) > 1e-6) avisos.push(`El % personalizado del ${minus(t.nombre)} no suma 100% (suma ${pctTxt(suma)}); lo que falte se devuelve al vencimiento.`);
    }
    if (t.carencia >= t.plazo && t.tipo !== 'rcf' && t.perfil !== 'bullet') avisos.push(`La carencia del ${minus(t.nombre)} no puede ser igual o mayor que su plazo.`);
    if (t.tipo === 'rcf' && !(t.dispuesto >= 0 && t.dispuesto <= 1)) avisos.push(`El % dispuesto del ${minus(t.nombre)} debe estar entre 0% y 100%.`);
  }
  if (cfg.irs.activo && cfg.precio.indice !== 'fijo' && cfg.irs.plazo > plazoMax) avisos.push(`El plazo del swap (${cfg.irs.plazo} años) es mayor que el del préstamo (${plazoMax} años).`);
  if (cfg.irs.activo && cfg.irs.cobertura > 1) avisos.push('El % cubierto por el swap supera el 100% de la deuda (sobrecobertura).');
  if (cfg.irs.activo && cfg.precio.indice === 'fijo') avisos.push('Con tipo fijo no hace falta el swap: no se calcula.');
  const serieEbitda = cfg.empresa.ebitda;
  if (cfg.escenario === 'base' && serieEbitda.modo === 'anual' && serieEbitda.valores.length < plazoMax) {
    avisos.push(`La proyección de EBITDA tiene ${serieEbitda.valores.length} años y la financiación ${plazoMax}: los años que faltan repiten el último.`);
  }
  if (cfg.precio.rejilla.ratio === 'dscr' && Number(cfg.precio.rejilla.retardo) === 0) avisos.push('Con la rejilla por DSCR el margen se aplica siempre con un año de retraso (el DSCR del año depende del propio margen).');
  const umbrales = cfg.precio.rejilla.filas.map((f) => f.umbral).filter((u) => Number.isFinite(u));
  if (new Set(umbrales).size !== umbrales.length) avisos.push('La rejilla tiene dos filas con el mismo umbral.');
  if (!cfg.precio.rejilla.filas.some((f) => !Number.isFinite(f.umbral))) avisos.push('La rejilla no tiene fila «resto»: por encima del último umbral se aplica el margen más alto.');
  return avisos;
}

/** Holgura relativa de cada covenant en cada año (para encontrar el más ajustado). */
function covenantMasAjustado(res) {
  let peor = null;
  for (const a of res.anios) {
    for (const [k, tipo, valor] of [['dscr', 'min', a.dscr], ['icr', 'min', a.icr], ['dfnEbitda', 'max', a.dfnEbitda]]) {
      const lim = a.limites[k];
      if (!Number.isFinite(lim) || !Number.isFinite(valor)) continue;
      const holgura = tipo === 'min' ? valor / lim - 1 : 1 - valor / lim;
      if (!peor || holgura < peor.holgura) peor = { k, anio: a.anio, valor, holgura };
    }
  }
  return peor;
}
const NOMBRES_COVENANT = { dscr: 'DSCR', icr: 'ICR', dfnEbitda: 'DFN/EBITDA' };

/** Resumen en 3 frases generado con los resultados. */
export function resumenEnFrases(res) {
  const k = res.kpis;
  const f1 = `La empresa recibe ${meur(k.entregado)} y devuelve ${meur(k.totalDevuelto)}.`;
  const peor = covenantMasAjustado(res);
  const incumple = res.alertas.length > 0;
  let f2;
  if (!peor) f2 = 'No hay covenants activos.';
  else if (incumple) f2 = `Incumple ${res.alertas.map((a) => `el ${NOMBRES_COVENANT[a.covenant]} (año ${a.anio})`).join(', ')}; el más ajustado es el ${NOMBRES_COVENANT[peor.k]} del año ${peor.anio} (${x(peor.valor)}).`;
  else f2 = `Cumple todos los covenants; el más ajustado es el ${NOMBRES_COVENANT[peor.k]} del año ${peor.anio} (${x(peor.valor)}).`;
  const f3 = `El banco obtiene una TIR del ${Number.isFinite(k.tirBanco) ? pctTxt(k.tirBanco) : '—'} y un RAROC del ${Number.isFinite(k.raroc1) ? pctTxt(k.raroc1, 0) : '—'} el año 1 (coste de capital ${pctTxt(k.costeCapital, 0)}).`;
  return [f1, f2, f3];
}

/** ¿Cumplen todos los DSCR (los años con covenant activo)? */
const cumpleDscr = (res) => res.anios.every((a) => a.semaforos.dscr !== 'incumple');

/**
 * «Proponer estructura»: alarga el plazo del tramo A (el primero que amortiza) hasta que todos
 * los DSCR cumplan; si no basta, pasa importe del tramo A al B (el primero bullet) de 0,5 en 0,5.
 * @returns {{ cfg, mensaje, cambiado: boolean }}
 */
export function proponerEstructura(entrada) {
  const cfg = normalizarConfig(entrada);
  const inicial = calcularEstructura(cfg);
  if (cumpleDscr(inicial)) return { cfg, cambiado: false, mensaje: 'La estructura ya cumple todos los DSCR: no hace falta cambiar nada.' };
  const kA = cfg.tramos.findIndex((t) => t.tipo !== 'rcf' && t.perfil !== 'bullet');
  if (kA < 0) return { cfg, cambiado: false, mensaje: 'No hay ningún tramo amortizable que alargar: cambia el perfil de algún tramo.' };
  const kB = cfg.tramos.findIndex((t, k) => k !== kA && t.tipo !== 'rcf' && t.perfil === 'bullet');
  const A = cfg.tramos[kA];
  const plazo0 = A.plazo;
  const tope = Math.max(plazo0, kB >= 0 ? cfg.tramos[kB].plazo + cfg.tramos[kB].inicio - A.inicio : PLAZO_MAXIMO);
  const minimo = (r) => Math.min(...r.anios.map((a) => a.dscr).filter(Number.isFinite));
  for (let p = plazo0 + 1; p <= tope; p++) {
    A.plazo = p;
    const r = calcularEstructura(cfg);
    if (cumpleDscr(r)) return { cfg, cambiado: true, mensaje: `He alargado el plazo del ${minus(A.nombre)} de ${plazo0} a ${p} años: ahora todos los DSCR cumplen (mínimo ${x(minimo(r))}).` };
  }
  if (kB < 0) return { cfg, cambiado: A.plazo !== plazo0, mensaje: `Ni con ${A.plazo} años cumple el DSCR y no hay tramo bullet al que pasar importe: reduce el importe o revisa el EBITDA.` };
  const B = cfg.tramos[kB];
  const importeA0 = A.importe;
  while (A.importe > 0.5 - 1e-9) {
    A.importe = Math.round((A.importe - 0.5) * 100) / 100; B.importe = Math.round((B.importe + 0.5) * 100) / 100;
    const r = calcularEstructura(cfg);
    if (cumpleDscr(r)) {
      return { cfg, cambiado: true, mensaje: `He alargado el ${minus(A.nombre)} a ${A.plazo} años y he pasado ${meur(importeA0 - A.importe)} del ${minus(A.nombre)} al ${minus(B.nombre)}: ahora todos los DSCR cumplen (mínimo ${x(minimo(r))}).` };
    }
  }
  return { cfg: normalizarConfig(entrada), cambiado: false, mensaje: 'No he encontrado una estructura que cumpla solo con plazo y reparto A/B: reduce el importe total o revisa el EBITDA y el capex.' };
}

// ------------------------------------------------------------------------------------------
// Análisis de sensibilidad (D-057): tornado, tabla de dos variables y punto de ruptura.
// No hay fórmulas nuevas: cada punto es un calcularEstructura con un supuesto movido.
// ------------------------------------------------------------------------------------------
/** Variables que se pueden mover. unidad: 'rel' (± % del valor), 'pb' (± puntos), 'anios'. */
export const VARIABLES_SENSIBILIDAD = Object.freeze([
  { id: 'ebitda', nombre: 'EBITDA', unidad: 'rel' },
  { id: 'euribor', nombre: 'Euríbor', unidad: 'pb' },
  { id: 'capex', nombre: 'Capex', unidad: 'rel' },
  { id: 'margen', nombre: 'Margen de la rejilla', unidad: 'pb' },
  { id: 'plazoA', nombre: 'Plazo del tramo A', unidad: 'anios' },
  { id: 'costeFondos', nombre: 'Coste de fondos del banco', unidad: 'pb' },
  { id: 'pd', nombre: 'PD', unidad: 'rel' },
]);
/** Resultados que se miden. `sentido`: 'mas' = mejor cuanto más alto. */
export const METRICAS_SENSIBILIDAD = Object.freeze({
  dscrMin: { nombre: 'DSCR mínimo', formato: 'veces' },
  icrMin: { nombre: 'ICR mínimo', formato: 'veces' },
  tir: { nombre: 'TIR del banco', formato: 'pct' },
  raroc1: { nombre: 'RAROC año 1', formato: 'pct' },
});

const escalarSerie = (s, f) => ({ ...s, valor: Number(s.valor) * f, valores: (s.valores ?? []).map((v) => Number(v) * f) });
const ORDEN_SEMAFORO = { incumple: 0, justo: 1, ok: 2 };
const peorSemaforo = (lista) => lista.filter(Boolean).sort((a, b) => ORDEN_SEMAFORO[a] - ORDEN_SEMAFORO[b])[0] ?? null;

/** Configuración con un supuesto movido `d` (no cambia la de entrada). */
export function aplicarChoque(entrada, id, d) {
  const c = normalizarConfig(entrada);
  if (!d) return c;
  c.choques = { ebitda: 0, euribor: 0, ...(c.choques ?? {}) };
  const n = aniosFinanciacion(c);
  if (id === 'ebitda') c.choques.ebitda = (1 + c.choques.ebitda) * (1 + d) - 1;
  else if (id === 'euribor') c.choques.euribor += d;
  else if (id === 'capex') c.empresa.capex = escalarSerie(c.empresa.capex, Math.max(0, 1 + d));
  else if (id === 'margen') c.precio.rejilla.filas = c.precio.rejilla.filas.map((f) => ({ ...f, margen: f.margen + d }));
  else if (id === 'plazoA') {
    const t = c.tramos.find((x) => x.tipo !== 'rcf' && x.perfil !== 'bullet');
    if (t) t.plazo = Math.min(PLAZO_MAXIMO, Math.max(1, Math.round(t.plazo + d)));
  } else if (id === 'costeFondos') c.banco.costeFondos = desplazarSerie(c.banco.costeFondos, d, n);
  else if (id === 'pd') c.banco.pd = escalarSerie(c.banco.pd, Math.max(0, 1 + d));
  else throw new Error(`Variable de sensibilidad desconocida: ${id}`);
  return c;
}

/** Valor de una métrica y su semáforo (el peor año en DSCR e ICR; frente al coste de capital en RAROC). */
export function medirMetrica(res, metrica) {
  const finitos = (k) => res.anios.map((a) => a[k]).filter(Number.isFinite);
  if (metrica === 'dscrMin' || metrica === 'icrMin') {
    const k = metrica === 'dscrMin' ? 'dscr' : 'icr';
    const v = finitos(k);
    return { valor: v.length ? Math.min(...v) : null, semaforo: peorSemaforo(res.anios.map((a) => a.semaforos[k])) };
  }
  if (metrica === 'tir') return { valor: res.kpis.tirBanco, semaforo: null };
  if (metrica === 'raroc1') return { valor: res.kpis.raroc1, semaforo: res.kpis.semaforoRaroc };
  throw new Error(`Métrica desconocida: ${metrica}`);
}

/**
 * Tornado: la métrica con cada variable movida −paso y +paso, ordenado de más a menos impacto.
 * @returns {{ metrica, base, filas: [{ id, nombre, unidad, paso, abajo, arriba, rango }] }}
 */
export function sensibilidadTornado(entrada, { metrica = 'dscrMin', pasos = {} } = {}) {
  const cfg = normalizarConfig(entrada);
  const base = medirMetrica(calcularEstructura(cfg), metrica);
  const filas = [];
  for (const v of VARIABLES_SENSIBILIDAD) {
    const paso = Number(pasos[v.id]);
    if (!(paso > 0)) continue;
    const abajo = medirMetrica(calcularEstructura(aplicarChoque(cfg, v.id, -paso)), metrica);
    const arriba = medirMetrica(calcularEstructura(aplicarChoque(cfg, v.id, paso)), metrica);
    const vals = [base.valor, abajo.valor, arriba.valor].filter(Number.isFinite);
    const bruto = vals.length > 1 ? Math.max(...vals) - Math.min(...vals) : 0; // también si las dos van al mismo lado
    const rango = bruto < 1e-10 ? 0 : bruto; // p. ej. el Euríbor en el RAROC: sube igual el interés y el coste de fondos
    filas.push({ ...v, paso, abajo, arriba, rango });
  }
  filas.sort((a, b) => b.rango - a.rango);
  return { metrica, base, filas };
}

/** Tabla de dos variables: la métrica en cada combinación de choques (filas × columnas). */
export function tablaSensibilidad(entrada, { metrica = 'dscrMin', filas = 'ebitda', valoresFilas = [], columnas = 'euribor', valoresColumnas = [] } = {}) {
  const cfg = normalizarConfig(entrada);
  if (filas === columnas) throw new Error('Elige dos variables distintas para la tabla.');
  return {
    metrica, filas, columnas, valoresFilas, valoresColumnas,
    celdas: valoresFilas.map((df) => valoresColumnas.map((dc) => medirMetrica(calcularEstructura(aplicarChoque(aplicarChoque(cfg, filas, df), columnas, dc)), metrica))),
  };
}

/** Variables del punto de ruptura: sentido del choque que empeora y choque máximo que se prueba. */
export const RUPTURAS = Object.freeze([
  { id: 'ebitda', signo: -1, maximo: 0.99 },
  { id: 'euribor', signo: 1, maximo: 0.2 },
  { id: 'capex', signo: 1, maximo: 10 },
]);
const NOMBRE_COVENANT_LARGO = { dscr: 'el DSCR', icr: 'el ICR', dfnEbitda: 'el DFN/EBITDA' };

/**
 * Punto de ruptura: cuánto puede empeorar una variable antes de incumplir algún covenant activo
 * (bisección sobre el choque; el resultado es el último choque que todavía cumple).
 * @returns {{ id, estado: 'ruptura'|'yaIncumple'|'sinRuptura'|'sinCovenants', choque, alerta, texto }}
 */
export function puntoRuptura(entrada, id) {
  const cfg = normalizarConfig(entrada);
  const def = RUPTURAS.find((r) => r.id === id);
  if (!def) throw new Error(`Sin punto de ruptura para ${id}`);
  const nombre = { ebitda: 'El EBITDA', euribor: 'El Euríbor', capex: 'El capex' }[id];
  if (!['dfnEbitda', 'dscr', 'icr'].some((k) => cfg.covenants[k]?.activo)) return { id, estado: 'sinCovenants', choque: null, alerta: null, texto: 'No hay covenants activos.' };
  const prueba = (m) => calcularEstructura(aplicarChoque(cfg, id, def.signo * m));
  const base = prueba(0);
  if (base.alertas.length) return { id, estado: 'yaIncumple', choque: 0, alerta: base.alertas[0], texto: `La estructura ya incumple sin mover ${nombre.replace(/^El /, 'el ')}.` };
  const extremo = prueba(def.maximo);
  if (!extremo.alertas.length) {
    const lim = id === 'euribor' ? `${numero(def.maximo * 100, 0)} p.p.` : `un ${numero(def.maximo * 100, 0)} %`;
    return { id, estado: 'sinRuptura', choque: def.maximo, alerta: null, texto: `${nombre} puede ${def.signo < 0 ? 'caer' : 'subir'} ${lim} sin que se incumpla ningún covenant.` };
  }
  let lo = 0; let hi = def.maximo; let resHi = extremo;
  for (let k = 0; k < 50 && hi - lo > 1e-6; k++) {
    const mid = (lo + hi) / 2;
    const r = prueba(mid);
    if (r.alertas.length) { hi = mid; resHi = r; } else lo = mid;
  }
  const alerta = resHi.alertas[0];
  const cuanto = id === 'euribor' ? `${numero(lo * 100, 2)} p.p. (${numero(lo * 10000, 0)} pb)` : `un ${numero(lo * 100, 1)} %`;
  const limite = { dscr: 'mínimo', icr: 'mínimo', dfnEbitda: 'máximo' }[alerta.covenant];
  const a = resHi.anios.find((x) => x.anio === alerta.anio);
  return {
    id, estado: 'ruptura', choque: def.signo * lo, alerta,
    texto: `${nombre} puede ${def.signo < 0 ? 'caer' : 'subir'} ${cuanto} antes de incumplir: a partir de ahí falla ${NOMBRE_COVENANT_LARGO[alerta.covenant]} del año ${alerta.anio} (${limite} ${x(a.limites[alerta.covenant])}).`,
  };
}

/** Calendario como tabla (formato de las tablas de Operativa: columnas con id, etiqueta y formato). */
export function tablaCalendario(res) {
  const columnas = [
    { id: 'anio', etiqueta: 'Año', formato: 'entero' },
    { id: 'ratio', etiqueta: 'Ratio aplicado', formato: 'num:2' },
    { id: 'margenBase', etiqueta: 'Margen (rejilla)', formato: 'pct:2' },
    ...res.tramos.map((t) => ({ id: `deuda_${t.id}`, etiqueta: `Deuda viva ${minus(t.nombre)} (inicio)`, formato: 'num:2' })),
    { id: 'deudaInicioTotal', etiqueta: 'Deuda viva total (inicio)', formato: 'num:2' },
    { id: 'intereses', etiqueta: 'Intereses', formato: 'num:2' },
    { id: 'principal', etiqueta: 'Principal', formato: 'num:2' },
    { id: 'servicio', etiqueta: 'Servicio de deuda', formato: 'num:2' },
    { id: 'cfads', etiqueta: 'CFADS', formato: 'num:2' },
    { id: 'dscr', etiqueta: 'DSCR', formato: 'num:2' },
    { id: 'icr', etiqueta: 'ICR', formato: 'num:2' },
    { id: 'dfnEbitda', etiqueta: 'DFN/EBITDA (cierre)', formato: 'num:2' },
    { id: 'nocional', etiqueta: 'Nocional IRS', formato: 'num:2' },
    { id: 'costeSwap', etiqueta: 'Coste neto del swap (cliente)', formato: 'num:2' },
    { id: 'raroc', etiqueta: 'RAROC', formato: 'pct:2' },
  ];
  const filas = res.anios.map((a) => ({
    ...a, ...Object.fromEntries(res.tramos.map((t) => [`deuda_${t.id}`, a.deudaInicio[t.id]])),
  }));
  return { columnas, filas, nombreCsv: 'calendario-estructura.csv' };
}
