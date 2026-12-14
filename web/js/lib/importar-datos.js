// Importar y exportar TODOS los datos de una operación de Operativa en Excel (.xlsx) o CSV (D-050).
// Puro (sin DOM ni red): el archivo se lee en el navegador y no se envía ni se guarda.
//
// Formato de la plantilla (D-069), en Excel (.xlsx) o CSV con «;» (como lo abre Excel en español):
//   Dato a incluir;Explicación del dato;Importe / dato
//   Ventas del periodo (sin IVA) (EUR);Ventas del periodo según…  Formato: importe en euros…;2.000.000
//   Movimientos (fecha valor; importe);Una fila por movimiento…;15/01/2026;3.000   ← una fila por línea
// Se siguen leyendo las plantillas anteriores («Campo;Descripción;Valor», con el código del campo).
// También se aceptan hojas propias:
//   - dos columnas «nombre del campo; valor» (el nombre puede ser el id o la etiqueta del formulario);
//   - una fila de cabecera con los nombres de los campos y, debajo, una fila con los valores.
import { celdaCsv } from './csv.js';
import { leerFilasCsv, leerFilasXlsx, fechaSerieExcel, MAX_BYTES_EXTRACTO } from './extracto.js';
import { crearXlsx } from './xlsx.js';
import { explicacionDe } from '../../../operativa/operaciones/_explicaciones.js';

const normalizar = (t) => String(t ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/\([^)]*\)/g, ' ').replace(/[^a-z0-9%€/]+/g, ' ').trim();
const vacio = (x) => String(x ?? '').trim() === '';
const MULTILINEA = new Set(['lineas', 'serie']);

/** Texto de una celda: los números de Excel pasan a texto es-ES sin separador de miles. */
function textoCelda(valor, campo) {
  if (typeof valor !== 'number') return String(valor ?? '').trim();
  if (campo?.tipo === 'fecha' && fechaSerieExcel(valor)) {
    const iso = fechaSerieExcel(valor);
    return `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
  }
  return String(Number(valor.toPrecision(15))).replace('.', ',');
}

export const CABECERA_PLANTILLA = ['Dato a incluir', 'Explicación del dato', 'Importe / dato'];
const CABECERAS_NOMBRE = new Set(['campo', 'dato a incluir']);
const CABECERAS_VALOR = new Set(['valor', 'importe / dato']);

/**
 * Nombre de cada campo en la plantilla: su etiqueta y unidad. Si dos campos se llaman igual
 * (p. ej. el año actual y el anterior), se añade lo que los distingue: grupo, opción en la que se
 * usan, unidad o, en último caso, el código. Devuelve Map(id → nombre), sin repetidos.
 */
export function nombresPlantilla(op) {
  const base = (c) => c.etiqueta + (c.unidad ? ` (${c.unidad})` : '');
  const cuenta = new Map();
  for (const c of op.campos) cuenta.set(normalizar(c.etiqueta), (cuenta.get(normalizar(c.etiqueta)) ?? 0) + 1);
  const usados = new Set(); const nombres = new Map();
  const opcionDe = (c) => {
    const v = c.visibleSi; if (!v) return null;
    const otro = op.campos.find((x) => x.id === v.campo);
    const valores = [v.valor].flat();
    return valores.map((x) => otro?.opciones?.find((o) => o.valor === x)?.etiqueta).filter(Boolean).join(' o ') || null;
  };
  for (const c of op.campos) {
    let nombre = base(c);
    if (cuenta.get(normalizar(c.etiqueta)) > 1) {
      const candidatos = [c.grupo, c.unidad, opcionDe(c), c.id].filter(Boolean)
        .map((x) => `${c.etiqueta} — ${x}${c.unidad && x !== c.unidad ? ` (${c.unidad})` : ''}`);
      nombre = candidatos.find((n) => !usados.has(normalizar(n))) ?? `${base(c)} — ${c.id}`;
    }
    usados.add(normalizar(nombre));
    nombres.set(c.id, nombre);
  }
  return nombres;
}

/** Claves con las que se reconoce cada campo: nombre de la plantilla, id y etiqueta (sin unidad ni signos). */
function indiceCampos(campos, op) {
  const mapa = new Map();
  if (op) for (const [id, nombre] of nombresPlantilla(op)) mapa.set(normalizar(nombre), campos.find((c) => c.id === id));
  for (const c of campos) {
    for (const k of [c.id, c.etiqueta]) {
      const n = normalizar(k);
      if (n && !mapa.has(n)) mapa.set(n, c);
    }
    mapa.set(c.id.toLowerCase(), c);
  }
  return mapa;
}

const SI = new Set(['si', 's', 'x', '1', 'true', 'verdadero', 'yes', 'y']);
const NO = new Set(['no', 'n', '0', 'false', 'falso', '']);

/** Convierte el valor leído al texto que espera el campo; null si no vale (con motivo). */
function valorCampo(c, celdas) {
  const textos = celdas.map((x) => textoCelda(x, c));
  if (c.tipo === 'lineas') return { texto: textos.filter((t) => t !== '').join('; ') };
  if (c.tipo === 'serie') return { texto: textos.filter((t) => t !== '').join('\n') };
  const t = textos.find((x) => x !== '') ?? '';
  if (c.tipo === 'casilla') {
    const n = normalizar(t);
    if (SI.has(n)) return { texto: 'si' };
    if (NO.has(n)) return { texto: 'no' };
    return { error: `«${c.etiqueta}»: usa «sí» o «no»` };
  }
  if (c.tipo === 'seleccion') {
    const n = normalizar(t);
    const o = c.opciones.find((x) => normalizar(x.valor) === n || normalizar(x.etiqueta) === n || x.valor === t);
    return o ? { texto: o.valor } : { error: `«${c.etiqueta}»: opción no reconocida (${c.opciones.map((x) => x.valor).join(' | ')})` };
  }
  return { texto: t };
}

/**
 * Lee las filas de un archivo y devuelve los textos de los campos reconocidos. Si la operación
 * declara `dosAnios`, una segunda columna de valores se lee como año anterior y activa la comparación.
 * @returns {{ textos: object, reconocidos: string[], sinDato: string[], ignoradas: number, avisos: string[] }}
 */
export function datosDesdeFilas(op, filas) {
  const indice = indiceCampos(op.campos, op);
  const campoDe = (celda) => (vacio(celda) ? null : indice.get(normalizar(celda)) ?? indice.get(String(celda).trim().toLowerCase()) ?? null);
  const limpias = filas.filter((f) => f.some((x) => !vacio(x)));
  const recogido = new Map(); // id → lista de filas de valores
  let ignoradas = 0;

  // ¿Cabecera horizontal (nombres de campo en una fila y valores debajo)?
  const horizontal = limpias.findIndex((f) => f.filter((x) => campoDe(x)).length >= 2 && !CABECERAS_NOMBRE.has(normalizar(f[0])));
  const verticales = limpias.filter((f) => campoDe(f[0])).length;
  if (horizontal >= 0 && verticales < 2) {
    const cab = limpias[horizontal];
    const datos = limpias[horizontal + 1] ?? [];
    cab.forEach((nombre, k) => { const c = campoDe(nombre); if (c && !vacio(datos[k])) recogido.set(c.id, [[datos[k]]]); });
    ignoradas = cab.filter((x) => !vacio(x) && !campoDe(x)).length;
    // Campos de varias líneas en horizontal: el resto de filas de esa columna.
    for (const [k, nombre] of cab.entries()) {
      const c = campoDe(nombre);
      if (c && MULTILINEA.has(c.tipo)) recogido.set(c.id, limpias.slice(horizontal + 1).map((f) => [f[k]]).filter((v) => !vacio(v[0])));
    }
  } else {
    // Vertical: «Campo;Descripción;Valor…» (plantilla) o «nombre;valor…».
    let desde = 1;
    for (const f of limpias) {
      const n0 = normalizar(f[0]);
      if (CABECERAS_NOMBRE.has(n0) && f.some((x) => CABECERAS_VALOR.has(normalizar(x)))) { desde = f.findIndex((x) => CABECERAS_VALOR.has(normalizar(x))); continue; }
      const c = campoDe(f[0]);
      if (!c) { ignoradas++; continue; }
      // Sin cabecera, una segunda columna con la descripción del propio campo también se salta.
      const inicio = desde === 1 && f.length > 2 && campoDe(f[1]) === c ? 2 : desde;
      const valores = f.slice(inicio);
      if (!recogido.has(c.id)) recogido.set(c.id, []);
      recogido.get(c.id).push(valores);
      // Hojas de balance «concepto; año actual; año anterior» (op.dosAnios = { sufijo, casilla }).
      const dos = op.dosAnios;
      const anterior = dos && op.campos.find((x) => x.id === `${c.id}${dos.sufijo}`);
      const segundo = valores.filter((x) => !vacio(x))[1];
      if (anterior && segundo !== undefined && inicio === 1 && !recogido.has(anterior.id)) {
        recogido.set(anterior.id, [[segundo]]);
        recogido.set(dos.casilla, [['si']]);
      }
    }
  }

  const textos = {}; const avisos = []; const reconocidos = [];
  for (const c of op.campos) {
    const filasCampo = recogido.get(c.id);
    if (!filasCampo) continue;
    if (MULTILINEA.has(c.tipo)) {
      const lineas = filasCampo.map((v) => valorCampo(c, v).texto).filter((t) => t);
      textos[c.id] = lineas.join('\n');
      reconocidos.push(c.id);
      continue;
    }
    const r = valorCampo(c, filasCampo[0]);
    if (r.error) { avisos.push(`⚠️ ${r.error}: se mantiene el valor actual.`); continue; }
    // Un campo presente pero vacío se deja vacío, como en la plantilla (p. ej. el año anterior sin datos).
    textos[c.id] = r.texto;
    reconocidos.push(c.id);
  }
  const sinDato = op.campos.filter((c) => !reconocidos.includes(c.id)).map((c) => c.id);
  if (!reconocidos.length) {
    throw new Error('No se ha reconocido ningún campo. Descarga la plantilla de la operación (columna «Dato a incluir») o usa como nombre la etiqueta del formulario.');
  }
  if (ignoradas) avisos.push(`${ignoradas} ${ignoradas === 1 ? 'fila o columna no corresponde' : 'filas o columnas no corresponden'} a ningún campo y se ${ignoradas === 1 ? 'ha' : 'han'} ignorado.`);
  if (sinDato.length) avisos.push(`${sinDato.length} ${sinDato.length === 1 ? 'campo no viene' : 'campos no vienen'} en el archivo: se mantiene su valor actual (${op.campos.filter((c) => sinDato.includes(c.id)).map((c) => c.etiqueta).join(', ')}).`);
  return { textos, reconocidos, sinDato, ignoradas, avisos };
}

const UNIDADES_TIEMPO = new Set(['días', 'meses', 'años']);
const SIGUE = '↑ Igual que la fila anterior (otra línea del mismo dato).';

/** Cómo se escribe el dato según su tipo y unidad (se añade a la explicación). */
export function formatoCampo(c, op, { condicion = true } = {}) {
  const u = c.unidad ?? '';
  let f;
  if (c.tipo === 'porcentaje') f = 'Porcentaje sin el símbolo «%»: 3,5 significa 3,5 %. Decimales con coma.';
  else if (c.tipo === 'fecha') f = 'Fecha con formato dd/mm/aaaa (p. ej. 15/01/2026).';
  else if (c.tipo === 'casilla') f = 'Escribe «sí» o «no».';
  else if (c.tipo === 'seleccion') f = `Escribe una de estas opciones (vale el código o el nombre): ${c.opciones.map((o) => (o.valor === o.etiqueta ? `«${o.valor}»` : `«${o.valor}» = ${o.etiqueta}`)).join('; ')}.`;
  else if (c.tipo === 'lineas') f = 'Una fila por línea: repite este nombre en la columna A y escribe cada parte en su columna, desde la C (C, D, E…), en el orden indicado. Importes con coma decimal y fechas dd/mm/aaaa.';
  else if (c.tipo === 'serie') f = 'Un valor por fila: repite este nombre en la columna A y escribe el valor en la columna C. Decimales con coma.';
  else if (u === 'EUR') f = 'Importe en euros, sin «€»: 100000 o 100.000; decimales con coma (1.250,50).';
  else if (u === 'M€') f = 'En millones de euros: 12,5 = 12.500.000 €.';
  else if (u === 'pb') f = 'En puntos básicos: 100 pb = 1 %. Negativo si baja.';
  else if (u === '%') f = 'Número sin el símbolo «%»: 10 significa 10 %.';
  else if (u === 'x') f = 'En veces: 3,5 = 3,5 veces.';
  else if (c.tipo === 'entero') f = `Número entero, sin decimales${UNIDADES_TIEMPO.has(u) ? `, en ${u}` : ''}.`;
  else f = `Número; decimales con coma${u ? ` (en ${u})` : ''}.`;
  if (condicion && c.visibleSi && op) {
    const otro = op.campos.find((x) => x.id === c.visibleSi.campo);
    const opcion = [c.visibleSi.valor].flat()
      .map((x) => `«${otro?.opciones?.find((o) => o.valor === x)?.etiqueta ?? (x === 'si' ? 'sí' : x)}»`).join(' o ');
    if (otro) f += ` Solo se usa si «${otro.etiqueta}» es ${opcion}; si no, se ignora.`;
  }
  return f;
}

/**
 * Filas de la plantilla: cabecera y, por campo, nombre; explicación + formato; valor(es) actuales.
 * `salto` separa las partes de la explicación: en CSV un espacio (los saltos de línea dentro de una
 * celda no se leen bien en todos los programas); en .xlsx, un salto de línea.
 */
export function filasPlantilla(op, textos = {}, { salto = ' ' } = {}) {
  const nombres = nombresPlantilla(op);
  const filas = [[...CABECERA_PLANTILLA]];
  for (const c of op.campos) {
    const texto = textos[c.id] ?? c.defecto ?? '';
    const propia = explicacionDe(op.id, c.id) || c.ayuda || '';
    // Las notas de la ayuda pendientes de verificar (⚠️) se copian siempre (AGENTS §7).
    const nota = propia !== c.ayuda && c.ayuda?.includes('⚠️') ? `Nota: ${c.ayuda}` : '';
    const formato = `Formato: ${formatoCampo(c, op, { condicion: !/\bSolo\b/.test(propia) })}`;
    const explicacion = [propia, nota, formato].filter(Boolean).join(salto);
    const nombre = nombres.get(c.id);
    if (c.tipo === 'lineas') {
      const lineas = String(texto).split(/\r?\n/).filter((l) => l.trim());
      if (!lineas.length) filas.push([nombre, explicacion, '']);
      lineas.forEach((l, k) => filas.push([nombre, k ? SIGUE : explicacion, ...l.split(/\s*;\s*/)]));
    } else if (c.tipo === 'serie') {
      const valores = String(texto).split(/[\s;]+/).filter(Boolean);
      if (!valores.length) filas.push([nombre, explicacion, '']);
      valores.forEach((v, k) => filas.push([nombre, k ? SIGUE : explicacion, v]));
    } else {
      filas.push([nombre, explicacion, c.tipo === 'casilla' ? (texto === 'si' ? 'sí' : 'no') : texto]);
    }
  }
  return filas;
}

/** Plantilla CSV de una operación con los valores actuales del formulario (sirve también para guardarlos). */
export function plantillaOperacion(op, textos = {}) {
  return `\ufeff${filasPlantilla(op, textos).map((f) => f.map((x) => celdaCsv(String(x))).join(';')).join('\r\n')}\r\n`;
}

/** La misma plantilla en Excel (.xlsx): columnas anchas, texto ajustado y la columna del dato resaltada. */
export function plantillaOperacionXlsx(op, textos = {}) {
  return crearXlsx(filasPlantilla(op, textos, { salto: '\n' }), { hoja: 'Plantilla', anchos: [42, 75, 22, 18], columnaDatos: 2 });
}

/**
 * Un Excel que no está en español abre la plantilla «;» con cada fila entera en la columna A;
 * si se guarda así como .xlsx, esas filas de una sola celda se vuelven a separar por «;».
 */
export function separarCeldasUnicas(filas) {
  return filas.map((f) => {
    const llenas = f.filter((x) => !vacio(x));
    return llenas.length === 1 && typeof llenas[0] === 'string' && llenas[0].includes(';')
      ? llenas[0].split(';').map((x) => x.trim().replace(/^"(.*)"$/, '$1'))
      : f;
  });
}

/** Lee un archivo (.xlsx, .csv o .txt) y devuelve los textos de la operación. */
export async function importarDatos(op, nombre, bytes) {
  if (bytes.length > MAX_BYTES_EXTRACTO) throw new Error('El archivo supera 5 MB.');
  const ext = String(nombre).toLowerCase().split('.').pop();
  if (ext === 'xls') throw new Error('Los .xls antiguos no se pueden leer sin librerías: guárdalo como .xlsx o .csv.');
  let filas;
  if (ext === 'xlsx' || (bytes[0] === 0x50 && bytes[1] === 0x4b)) filas = separarCeldasUnicas(await leerFilasXlsx(bytes));
  else {
    let texto;
    try { texto = new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { texto = new TextDecoder('windows-1252').decode(bytes); }
    ({ filas } = leerFilasCsv(texto));
  }
  return datosDesdeFilas(op, filas);
}
