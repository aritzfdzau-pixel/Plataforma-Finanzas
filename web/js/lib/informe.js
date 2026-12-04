// Informes de las operaciones (D-042, D-055). Puro: sin DOM ni red. Se generan en el navegador
// con lo que hay en pantalla; no se envían ni se guardan.
//
// - `informeAMarkdown(inf)`: el análisis por reglas de Estados financieros (D-042).
//   `inf`: { titulo, subtitulo, resumen: [frases], conclusion, columnas, bloques: [{ titulo, filas, comentarios }], aviso }
// - `informeOperacion(...)`: informe de CUALQUIER operación (D-055): datos de entrada, resultados,
//   convenciones, avisos, tabla y, si la operación lo trae, su análisis. `informeOperacionAMarkdown`
//   lo pasa a Markdown para descargarlo.
import { formatear, leerNumero, numero } from './formato.js';
import { campoVisible } from './campos.js';
import { fechaEs } from './divisas.js';

// Primero las barras invertidas y luego «|», para que «\|» en un texto no rompa la tabla.
const celda = (t) => String(t ?? '').replace(/\\/g, '\\\\').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');

export { celda as celdaMarkdown };

export const AVISO_INFORME = 'Informe generado en tu navegador con los datos de pantalla; no se envía ni se guarda.';

/** Líneas de Markdown del análisis por reglas (sin el título, para incluirlo en otro informe). */
function analisisMarkdown(inf, nivel = '##') {
  const l = [`${nivel} Resumen`, ''];
  for (const f of inf.resumen) l.push(`- ${f}`);
  l.push('', `**Conclusión:** ${inf.conclusion}`, '');
  for (const b of inf.bloques) {
    l.push(`${nivel} ${b.titulo}`, '', `| ${inf.columnas.map(celda).join(' | ')} |`, `| ${inf.columnas.map(() => '---').join(' | ')} |`);
    for (const f of b.filas) l.push(`| ${f.map(celda).join(' | ')} |`);
    if (b.comentarios?.length) { l.push(''); for (const c of b.comentarios) l.push(`- ${c}`); }
    l.push('');
  }
  return l;
}

export function informeAMarkdown(inf) {
  return [`# ${inf.titulo}`, '', `_${inf.subtitulo}_`, '', ...analisisMarkdown(inf), '---', '', `_${inf.aviso}_`, ''].join('\n');
}

/** Texto de un dato de entrada tal como se interpreta (mismo criterio que la lectura bajo el campo). */
export function textoCampo(c, texto) {
  const t = String(texto ?? '').trim();
  if (c.tipo === 'casilla') return t === 'si' ? 'Sí' : 'No';
  if (c.tipo === 'seleccion') return c.opciones?.find((o) => o.valor === t)?.etiqueta ?? (t || '—');
  if (c.tipo === 'serie' || c.tipo === 'lineas') {
    const n = t ? t.split(/\r?\n/).filter((x) => x.trim() && !x.trim().startsWith('#')).length : 0;
    return n ? `${numero(n, 0)} ${n === 1 ? 'línea' : 'líneas'} (ver anexo)` : '—';
  }
  if (!t) return '—';
  if (c.tipo === 'fecha') return t;
  const n = leerNumero(t);
  if (!Number.isFinite(n)) return t;
  const unidad = c.unidad ? ` ${c.unidad}` : '';
  if (c.tipo === 'porcentaje') return `${numero(n, 2, 6)} %`;
  if (c.tipo === 'entero') return `${numero(n, 0)}${unidad}`;
  return `${numero(n, 2, 6)}${unidad}`;
}

const valorResultado = (r) => {
  if (r.valor === null || r.valor === undefined) return '—';
  try { return formatear(r.valor, r.formato); } catch { return String(r.valor); }
};

/** Notas de un resultado (rango, año anterior, comentario) en una sola frase. */
function notasResultado(r) {
  const n = [];
  if (r.nota) n.push(r.nota);
  if (r.rango) n.push(`Rango recomendado: ${r.rango}`);
  if (Number.isFinite(r.anterior)) n.push(`Año anterior: ${valorResultado({ ...r, valor: r.anterior })}`);
  if (r.comentario) n.push(r.comentario);
  return n.join(' · ');
}

const celdaTabla = (f, c) => {
  if (c.formato === 'texto') return String(f[c.id] ?? '—');
  return Number.isFinite(f[c.id]) ? formatear(f[c.id], c.formato) : '—';
};

/**
 * Informe de una operación con lo que hay en pantalla.
 * @param {object} p
 * @param {object} p.op         definición de la operación (titulo, resumen, campos, ficha…)
 * @param {object} p.textos     textos de los campos tal como están escritos
 * @param {object} p.res        resultado de op.calcular
 * @param {string} p.categoria  nombre de la categoría
 * @param {Date}   p.fecha      momento en que se genera
 */
export function informeOperacion({ op, textos, res, categoria = '', fecha = new Date() }) {
  const hora = `${String(fecha.getHours()).padStart(2, '0')}:${String(fecha.getMinutes()).padStart(2, '0')}`;
  const dia = fechaEs(`${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}-${String(fecha.getDate()).padStart(2, '0')}`);

  // Datos de entrada visibles, por grupo («Año anterior», «Tramo 2»…).
  const entradas = [];
  const anexos = [];
  for (const c of op.campos) {
    if (!campoVisible(c, textos, op.campos)) continue;
    const grupo = c.grupo ?? null;
    let bloque = entradas.at(-1);
    if (!bloque || bloque.grupo !== grupo) { bloque = { grupo, filas: [] }; entradas.push(bloque); }
    bloque.filas.push([c.etiqueta, textoCampo(c, textos[c.id])]);
    if ((c.tipo === 'serie' || c.tipo === 'lineas') && String(textos[c.id] ?? '').trim()) {
      anexos.push({ titulo: c.etiqueta, texto: String(textos[c.id]).trim() });
    }
  }

  // Resultados: primero los sueltos, luego cada grupo.
  const grupos = [];
  for (const r of res.resultados ?? []) {
    const g = r.grupo ?? null;
    let bloque = grupos.find((x) => x.grupo === g);
    if (!bloque) { bloque = { grupo: g, filas: [] }; if (g === null) grupos.unshift(bloque); else grupos.push(bloque); }
    bloque.filas.push({
      etiqueta: r.etiqueta, valor: valorResultado(r), destacado: Boolean(r.destacado),
      estado: r.estado ? r.estado.texto : '', notas: notasResultado(r),
    });
  }

  return {
    titulo: `Informe · ${op.titulo}`,
    subtitulo: [categoria, `generado el ${dia} a las ${hora}`, res.etiquetaDato].filter(Boolean).join(' · '),
    resumen: op.resumen ?? '',
    entradas,
    resultados: grupos,
    conEstado: grupos.some((g) => g.filas.some((f) => f.estado)),
    conNotas: grupos.some((g) => g.filas.some((f) => f.notas)),
    convenciones: Object.entries({
      'Base de cálculo': res.convenciones?.base, Periodicidad: res.convenciones?.periodicidad,
      'Nominal / efectivo': res.convenciones?.nominalEfectivo, Comisiones: res.convenciones?.comisiones,
    }).filter(([, v]) => v).map(([k, v]) => [k, v]),
    avisos: [...(res.avisos ?? [])],
    tabla: res.tabla ? {
      columnas: res.tabla.columnas.map((c) => c.etiqueta),
      filas: res.tabla.filas.map((f) => res.tabla.columnas.map((c) => celdaTabla(f, c))),
    } : null,
    analisis: res.informe ?? null,
    anexos,
    aviso: `${AVISO_INFORME} ${res.aviso ?? 'Herramienta de estudio; resultados orientativos.'}`,
    archivo: `informe-${op.id}-${fecha.getFullYear()}${String(fecha.getMonth() + 1).padStart(2, '0')}${String(fecha.getDate()).padStart(2, '0')}.md`,
  };
}

/** Columnas de la tabla de resultados: Valoración y Notas solo si alguna fila las tiene. */
export const columnasResultados = (inf) => ['Resultado', 'Valor', ...(inf.conEstado ? ['Valoración'] : []), ...(inf.conNotas ? ['Notas'] : [])];
export const filaResultado = (inf, f) => [f.etiqueta, f.valor, ...(inf.conEstado ? [f.estado] : []), ...(inf.conNotas ? [f.notas] : [])];

const tablaMd = (columnas, filas) => [
  `| ${columnas.map(celda).join(' | ')} |`, `| ${columnas.map(() => '---').join(' | ')} |`,
  ...filas.map((f) => `| ${f.map(celda).join(' | ')} |`),
];

/** El informe de una operación en Markdown. */
export function informeOperacionAMarkdown(inf) {
  const l = [`# ${inf.titulo}`, '', `_${inf.subtitulo}_`, ''];
  if (inf.resumen) l.push(inf.resumen, '');
  l.push('## Datos de entrada', '');
  for (const b of inf.entradas) {
    if (b.grupo) l.push(`### ${b.grupo}`, '');
    l.push(...tablaMd(['Dato', 'Valor'], b.filas), '');
  }
  l.push('## Resultados', '');
  for (const g of inf.resultados) {
    if (g.grupo) l.push(`### ${g.grupo}`, '');
    l.push(...tablaMd(columnasResultados(inf), g.filas.map((f) => filaResultado(inf, { ...f, etiqueta: f.destacado ? `**${f.etiqueta}**` : f.etiqueta }))), '');
  }
  if (inf.convenciones.length) l.push('## Convenciones', '', ...tablaMd(['Convención', 'Valor'], inf.convenciones), '');
  if (inf.avisos.length) { l.push('## Avisos', ''); for (const a of inf.avisos) l.push(`- ${a}`); l.push(''); }
  if (inf.analisis) l.push('## Análisis', '', ...analisisMarkdown(inf.analisis, '###'));
  if (inf.tabla) l.push(`## Tabla (${inf.tabla.filas.length} filas)`, '', ...tablaMd(inf.tabla.columnas, inf.tabla.filas), '');
  for (const a of inf.anexos) l.push(`## Anexo: ${a.titulo}`, '', '```', a.texto.replace(/```/g, "'''"), '```', '');
  l.push('---', '', `_${inf.aviso}_`, '');
  return l.join('\n');
}
