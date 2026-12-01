import { coberturaTramo, Z_95, Z_99 } from '../lib/finanzas.js';
import { leerNumero } from '../../web/js/lib/formato.js';
import { exigir, entero } from './_comun.js';

// Tipos de garantía y recorte orientativo por defecto (editable). ⚠️ Pendiente de verificar:
// valores de referencia públicos y generales, NO criterios de ninguna entidad (AGENTS §2):
//  - efectivo 0 %, deuda pública 2 % y acciones de índice principal 15 %: recortes supervisores
//    del Reglamento (UE) 575/2013 (CRR, art. 224) para un periodo de liquidación de 10 días;
//  - hipoteca 30 % (equivale a computar el 70 % del valor de tasación) y garantía personal 100 %
//    (no computa como garantía real): convenciones habituales de los manuales de riesgos.
export const GARANTIAS = Object.freeze([
  { id: 'efectivo', nombre: 'Efectivo o depósito pignorado', recorte: '0,00', alias: ['deposito', 'pignoracion', 'cash'] },
  { id: 'deuda', nombre: 'Deuda pública (alta calidad, 1–5 años)', recorte: '2,00', alias: ['deuda publica', 'bonos', 'renta fija'] },
  { id: 'acciones', nombre: 'Acciones de un índice principal', recorte: '15,00', alias: ['renta variable', 'valores'] },
  { id: 'inmueble', nombre: 'Hipoteca sobre inmueble', recorte: '30,00', alias: ['hipoteca', 'hipotecaria', 'inmobiliaria'] },
  { id: 'aval', nombre: 'Aval bancario o de entidad solvente', recorte: '0,00', alias: ['aval bancario', 'garantia bancaria'] },
  { id: 'personal', nombre: 'Garantía personal (socios, fianza)', recorte: '100,00', alias: ['fianza', 'garantia personal', 'socios'] },
  { id: 'ninguna', nombre: 'Sin garantía', recorte: '100,00', alias: ['sin garantia', 'no', '-', ''] },
]);
const norm = (t) => String(t ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
const tipoGarantiaDe = (texto) => {
  const n = norm(texto);
  return GARANTIAS.find((g) => g.id === n || norm(g.nombre) === n || g.alias.includes(n)) ?? null;
};
const recorteId = (id) => `recorte_${id}`;

const EJEMPLO_TRAMOS = [
  'Préstamo inversión; 500.000; EUR; 60; inmueble; 600.000; EUR',
  'Línea de importación; 300.000; USD; 12; efectivo; 100.000; EUR',
  'Póliza de crédito; 200.000; EUR; 12; aval; 100.000; EUR',
  'Financiación en libras; 150.000; GBP; 6; acciones; 50.000; GBP',
  'Préstamo puente; 100.000; EUR; 24; deuda; 120.000; USD',
].join('\n');
const EJEMPLO_CAMBIOS = 'USD; 1,0850; 8,0\nGBP; 0,8500; 6,5\nJPY; 162,35; 10,0';

/** «Nombre; importe; divisa; plazo (meses); garantía; valor; divisa de la garantía» por línea. */
export function leerTramos(texto) {
  const tramos = [];
  String(texto ?? '').split(/\r?\n/).forEach((bruta, k) => {
    const l = bruta.trim();
    if (!l || l.startsWith('#')) return;
    const p = l.split(/\s*[;\t]\s*/);
    const n = k + 1;
    const importe = leerNumero(p[1] ?? '');
    exigir(Number.isFinite(importe) && importe > 0, `Tramo ${n}: importe no válido «${p[1] ?? ''}»`);
    const divisa = (p[2] || 'EUR').toUpperCase();
    exigir(/^[A-Z]{3}$/.test(divisa), `Tramo ${n}: divisa no válida «${p[2]}» (código de 3 letras, p. ej. USD)`);
    const plazo = leerNumero(p[3] ?? '');
    exigir(Number.isInteger(plazo) && plazo > 0, `Tramo ${n}: plazo en meses no válido «${p[3] ?? ''}»`);
    const tipo = tipoGarantiaDe(p[4] ?? '');
    exigir(tipo, `Tramo ${n}: tipo de garantía no reconocido «${p[4]}» (${GARANTIAS.map((g) => g.id).join(', ')})`);
    const valor = (p[5] ?? '').trim() === '' ? 0 : leerNumero(p[5]);
    exigir(Number.isFinite(valor) && valor >= 0, `Tramo ${n}: valor de la garantía no válido «${p[5]}»`);
    const divisaGarantia = (p[6] || divisa).toUpperCase();
    exigir(/^[A-Z]{3}$/.test(divisaGarantia), `Tramo ${n}: divisa de la garantía no válida «${p[6]}»`);
    tramos.push({ nombre: p[0] || `Tramo ${n}`, importe, divisa, plazo, tipo, valor: tipo.id === 'ninguna' ? 0 : valor, divisaGarantia });
  });
  return tramos;
}

/** «Divisa; tipo (divisa por 1 EUR); volatilidad anual %» por línea → Map(divisa → { tipo, sigma }). */
export function leerCambios(texto) {
  const m = new Map();
  String(texto ?? '').split(/\r?\n/).forEach((bruta, k) => {
    const l = bruta.trim();
    if (!l || l.startsWith('#')) return;
    const [d, t, v] = l.split(/\s*[;\t]\s*/);
    const divisa = (d ?? '').toUpperCase();
    exigir(/^[A-Z]{3}$/.test(divisa), `Tipos de cambio, línea ${k + 1}: divisa no válida «${d}»`);
    const tipo = leerNumero(t ?? ''); const vol = leerNumero(String(v ?? '').replace('%', ''));
    exigir(Number.isFinite(tipo) && tipo > 0, `Tipos de cambio, línea ${k + 1}: tipo no válido «${t ?? ''}»`);
    exigir(Number.isFinite(vol) && vol >= 0, `Tipos de cambio, línea ${k + 1}: volatilidad no válida «${v ?? ''}»`);
    m.set(divisa, { tipo, sigma: vol / 100 });
  });
  return m;
}

export default {
  id: 'coberturas-tramos',
  titulo: 'Coberturas por tramo: garantías y riesgo de cambio',
  tituloIngles: 'Collateral and FX coverage by tranche',
  categoria: 'empresas',
  ficha: 'conocimiento/empresas/coberturas-garantias-y-tipo-de-cambio.md',
  resumen: 'Por cada tramo de una operación: exposición en EUR, colchón por tipo de cambio (volatilidad histórica), garantía admisible tras recortes, % de cobertura, descubierto y garantía adicional necesaria.',
  rellenarCambios: 'cambios',
  campos: [
    { id: 'tramos', etiqueta: 'Tramos (nombre; importe; divisa; plazo en meses; garantía; valor de la garantía; divisa de la garantía)', tipo: 'lineas', filas: 7,
      defecto: EJEMPLO_TRAMOS, grupo: 'Operación',
      ayuda: `Una línea por tramo. Garantías: ${GARANTIAS.map((g) => g.id).join(', ')}. Datos inventados: no uses datos de clientes.` },
    { id: 'objetivo', etiqueta: 'Cobertura objetivo', unidad: '% de la exposición', tipo: 'porcentaje', defecto: '100,00', grupo: 'Operación',
      ayuda: 'Nivel con el que se compara cada tramo; lo decides tú (no es un criterio de ninguna entidad).' },
    { id: 'cambios', etiqueta: 'Tipos de cambio y volatilidad (divisa; tipo por 1 EUR; volatilidad anual %)', tipo: 'lineas', filas: 4,
      defecto: EJEMPLO_CAMBIOS, grupo: 'Riesgo de cambio' },
    { id: 'confianza', etiqueta: 'Nivel de confianza del movimiento adverso', tipo: 'seleccion', defecto: '99', grupo: 'Riesgo de cambio',
      opciones: [{ valor: '99', etiqueta: '99 %' }, { valor: '95', etiqueta: '95 %' }] },
    { id: 'horizonteMax', etiqueta: 'Horizonte máximo del colchón', unidad: 'meses', tipo: 'entero', defecto: '12', grupo: 'Riesgo de cambio',
      ayuda: 'Cada tramo usa su plazo, con este máximo (p. ej. hasta la próxima revisión del riesgo).' },
    ...GARANTIAS.filter((g) => g.id !== 'ninguna').map((g) => ({
      id: recorteId(g.id), etiqueta: `Recorte: ${g.nombre}`, unidad: '%', tipo: 'porcentaje', defecto: g.recorte, grupo: 'Recortes de las garantías (⚠️ orientativos)',
    })),
  ],
  calcular(v) {
    const tramos = leerTramos(v.tramos);
    exigir(tramos.length > 0, 'Añade al menos un tramo');
    exigir(Number.isFinite(v.objetivo) && v.objetivo > 0, 'La cobertura objetivo debe ser mayor que 0');
    const hMax = entero(v.horizonteMax, 'Horizonte máximo');
    const cambios = leerCambios(v.cambios);
    const z = v.confianza === '95' ? Z_95 : Z_99;
    const cambio = (divisa, tramo) => {
      if (divisa === 'EUR') return { tipo: 1, sigma: 0 };
      const c = cambios.get(divisa);
      exigir(c, `${tramo}: falta el tipo de cambio y la volatilidad de ${divisa} en «Tipos de cambio y volatilidad»`);
      return c;
    };
    const recortes = Object.fromEntries(GARANTIAS.map((g) => [g.id, g.id === 'ninguna' ? 1 : v[recorteId(g.id)]]));
    for (const [id, r] of Object.entries(recortes)) exigir(Number.isFinite(r) && r >= 0 && r <= 1, `Recorte de ${id}: entre 0 % y 100 %`);

    const filas = tramos.map((t) => {
      const ct = cambio(t.divisa, t.nombre); const cg = cambio(t.divisaGarantia, t.nombre);
      const anios = Math.min(t.plazo, hMax) / 12;
      const r = coberturaTramo({
        importe: t.importe, tipoTramo: ct.tipo, enEurTramo: t.divisa === 'EUR', sigmaTramo: ct.sigma,
        garantia: t.valor, tipoGarantia: cg.tipo, enEurGarantia: t.divisaGarantia === 'EUR', sigmaGarantia: cg.sigma,
        mismaDivisa: t.divisa === t.divisaGarantia, recorte: recortes[t.tipo.id], anios, z, objetivo: v.objetivo,
      });
      return { t, r, anios };
    });
    const estado = (c) => (c >= v.objetivo ? { nivel: 'ok', texto: 'cubre el objetivo' }
      : c >= 0.8 * v.objetivo ? { nivel: 'vigilancia', texto: 'por debajo del objetivo' } : { nivel: 'alto', texto: 'muy por debajo del objetivo' });
    const suma = (k) => filas.reduce((s, f) => s + f.r[k], 0);
    const exposicion = suma('exposicionEstresada'); const admisible = suma('admisible');
    const pct = (x) => `${(x * 100).toLocaleString('es-ES', { maximumFractionDigits: 2 })} %`;

    const resultados = [
      { id: 'coberturaTotal', etiqueta: 'Cobertura total de la operación', valor: admisible / exposicion, formato: 'pct:2', destacado: true, estado: estado(admisible / exposicion) },
      { id: 'exposicionTotal', etiqueta: 'Exposición total en EUR (con colchón por tipo de cambio)', valor: exposicion, formato: 'eur' },
      { id: 'colchonTotal', etiqueta: 'Colchón total por tipo de cambio', valor: suma('colchonCambio'), formato: 'eur' },
      { id: 'admisibleTotal', etiqueta: 'Garantía admisible total', valor: admisible, formato: 'eur' },
      { id: 'descubiertoTotal', etiqueta: 'Descubierto total (sin garantía)', valor: suma('descubierto'), formato: 'eur', destacado: true },
    ];
    filas.forEach(({ t, r, anios }, k) => {
      const grupo = `Tramo ${k + 1}: ${t.nombre} (${t.divisa})`;
      const id = (x) => `t${k + 1}_${x}`;
      resultados.push(
        { id: id('cobertura'), etiqueta: 'Cobertura', valor: r.cobertura, formato: 'pct:2', grupo, estado: estado(r.cobertura) },
        { id: id('exposicion'), etiqueta: `Exposición en EUR (${t.divisa === 'EUR' ? 'sin riesgo de cambio' : `al tipo de hoy`})`, valor: r.exposicion, formato: 'eur', grupo },
      );
      if (t.divisa !== 'EUR') {
        resultados.push(
          { id: id('colchon'), etiqueta: `Colchón por tipo de cambio (${Math.round(anios * 12)} meses; +${pct(r.factorTramo - 1)})`, valor: r.colchonCambio, formato: 'eur', grupo },
          { id: id('estresada'), etiqueta: 'Exposición con colchón', valor: r.exposicionEstresada, formato: 'eur', grupo },
        );
      }
      resultados.push(
        { id: id('admisible'), etiqueta: `Garantía admisible: ${t.tipo.nombre} (recorte ${pct(recortes[t.tipo.id])}${t.divisaGarantia !== t.divisa && t.divisaGarantia !== 'EUR' ? `; ${t.divisaGarantia} a la baja ${pct(1 - r.factorGarantia)}` : ''})`, valor: r.admisible, formato: 'eur', grupo },
        { id: id('descubierto'), etiqueta: 'Descubierto', valor: r.descubierto, formato: 'eur', grupo },
        r.adicional === null
          ? { id: id('adicional'), etiqueta: 'Garantía adicional del mismo tipo', valor: 'no computa (recorte 100 %): hace falta otra garantía', formato: 'texto', grupo }
          : { id: id('adicional'), etiqueta: `Garantía adicional del mismo tipo para el ${pct(v.objetivo)} (valor bruto en EUR)`, valor: r.adicional, formato: 'eur', grupo },
      );
    });

    const avisos = [
      '⚠️ Pendiente de verificar: los recortes por defecto son orientativos y públicos (CRR art. 224 para efectivo, deuda y acciones; convenciones generales para hipoteca y garantía personal). Ajústalos a la política de riesgos aplicable; no son criterios de ninguna entidad.',
      'Colchón por tipo de cambio = movimiento adverso con la volatilidad histórica del par al plazo del tramo (máximo el horizonte indicado) y el nivel de confianza elegido. Es un escenario de estrés, no una previsión.',
    ];
    if (filas.some(({ t }) => t.divisaGarantia !== t.divisa && t.divisaGarantia !== 'EUR' && t.divisa !== 'EUR')) {
      avisos.push('Tramo y garantía en dos divisas distintas del euro: cada una se estresa por separado frente al EUR (supone que no se compensan; resultado prudente).');
    }
    if (filas.some(({ t }) => t.divisa !== 'EUR')) {
      avisos.push('El colchón por tipo de cambio puede cubrirse también con un seguro de cambio del tramo en divisa (ver la operación «Seguro de cambio»).');
    }
    return {
      resultados,
      convenciones: {
        base: 'Importes en EUR al tipo de referencia indicado (divisa por 1 EUR)',
        periodicidad: `Movimiento adverso lognormal exp(z·σ·√T), z = ${v.confianza === '95' ? '1,6449 (95 %)' : '2,3263 (99 %)'}; T = plazo del tramo, máximo ${hMax} meses`,
        nominalEfectivo: 'Garantías a valor de mercado o tasación, menos su recorte',
        comisiones: 'No aplica',
      },
      avisos,
      tabla: {
        nombreCsv: 'coberturas-tramos.csv',
        columnas: [
          { id: 'tramo', etiqueta: 'Tramo', formato: 'texto' },
          { id: 'divisa', etiqueta: 'Divisa', formato: 'texto' },
          { id: 'exposicion', etiqueta: 'Exposición EUR', formato: 'num:2' },
          { id: 'colchon', etiqueta: 'Colchón FX', formato: 'num:2' },
          { id: 'garantia', etiqueta: 'Garantía', formato: 'texto' },
          { id: 'admisible', etiqueta: 'Garantía admisible', formato: 'num:2' },
          { id: 'cobertura', etiqueta: 'Cobertura', formato: 'pct:2' },
          { id: 'descubierto', etiqueta: 'Descubierto', formato: 'num:2' },
          { id: 'adicional', etiqueta: 'Garantía adicional', formato: 'num:2' },
        ],
        filas: filas.map(({ t, r }) => ({
          tramo: t.nombre, divisa: t.divisa, exposicion: r.exposicionEstresada, colchon: r.colchonCambio,
          garantia: `${t.tipo.id} (${t.divisaGarantia})`, admisible: r.admisible, cobertura: r.cobertura, descubierto: r.descubierto, adicional: r.adicional ?? NaN,
        })),
      },
    };
  },
};
