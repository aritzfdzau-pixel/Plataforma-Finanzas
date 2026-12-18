// Zona de Operativa: listado por categoría y formulario genérico de cada operación.
import { h, vaciar, chipCategoria } from './dom.js';
import { cargarOperacion, sufijoVersion } from '../../../operativa/operaciones/indice.js';
import { AVISO_ESTUDIO } from '../../../operativa/operaciones/_comun.js';
import { leerCampo, campoVisible } from '../lib/campos.js';
import { formatear, leerNumero, esMilesConPunto, numero, sentidoVariacion } from '../lib/formato.js';
import { buscar } from '../lib/buscar.js';
import { CATEGORIAS, nombreCategoria } from '../lib/categorias.js';
import { tablaACsv } from '../lib/csv.js';
import { informeOperacion, informeOperacionAMarkdown, columnasResultados, filaResultado as filaInforme } from '../lib/informe.js';
import { importarExtracto, MAX_BYTES_EXTRACTO } from '../lib/extracto.js';
import { importarDatos, plantillaOperacion, plantillaOperacionXlsx } from '../lib/importar-datos.js';
import { lineasCambios } from '../lib/coberturas.js';
import { cargarHistoricos } from './historicos.js';
import { cargarTiposBce } from './divisas.js';
import { tipoBce, aTextoCampo, fechaEs } from '../lib/divisas.js';
import { campanaNormal } from './campana.js';
import { trasladosDesde, trasladoDisponible, aplicarTraslado, hashTraslado, PARAM_ORIGEN } from '../../../operativa/operaciones/_traslados.js';

const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

const ETIQUETAS_CONVENCIONES = {
  base: 'Base de cálculo', periodicidad: 'Periodicidad', nominalEfectivo: 'Nominal / efectivo', comisiones: 'Comisiones',
};

// Grupos plegables (D-065): cada categoría se abre al pulsar su nombre. Se recuerda cuáles abrió
// el usuario (en memoria) y la operación activa, para que filtrar o volver no los cierre.
const gruposAbiertos = new Set();
let operacionActiva = null;

export function pintarListado(contenedor, operaciones, filtro = '') {
  vaciar(contenedor);
  const elementos = operaciones.map((o) => ({ ...o, categoriaNombre: nombreCategoria(o.categoria) }));
  const visibles = buscar(elementos, filtro);
  if (visibles.length === 0) {
    contenedor.append(h('p', { class: 'vacio' }, 'Ninguna operación coincide con la búsqueda.'));
    return;
  }
  const filtrando = filtro.trim() !== '';
  for (const cat of CATEGORIAS) {
    const ops = visibles.filter((o) => o.categoria === cat.slug);
    if (ops.length === 0) continue;
    const grupo = h('details', { class: `grupo cat cat--${cat.slug}`, 'data-categoria': cat.slug },
      h('summary', { class: 'grupo__titulo' }, cat.nombre, h('span', { class: 'grupo__n' }, ` · ${ops.length}`)),
      h('ul', { class: 'lista' }, ops.map((o) => h('li', {},
        h('a', { class: `lista__item${o.id === operacionActiva ? ' is-activo' : ''}`, href: `#op=${encodeURIComponent(o.id)}`, 'data-id': o.id },
          h('span', { class: 'lista__titulo' }, o.titulo),
          h('span', { class: 'lista__resumen' }, o.resumen))))));
    // Al filtrar se abren todos los grupos con resultados; sin filtro, los que abrió el usuario
    // y el de la operación activa.
    grupo.open = filtrando || gruposAbiertos.has(cat.slug) || ops.some((o) => o.id === operacionActiva);
    grupo.addEventListener('toggle', () => {
      if (filtrando) return;
      if (grupo.open) gruposAbiertos.add(cat.slug); else gruposAbiertos.delete(cat.slug);
    });
    contenedor.append(grupo);
  }
}

/** Marca la operación activa (o ninguna con null) y abre su grupo. */
export function marcarOperacionActiva(contenedor, id) {
  operacionActiva = id;
  for (const a of contenedor.querySelectorAll('.lista__item')) {
    const activa = id !== null && a.dataset.id === id;
    a.classList.toggle('is-activo', activa);
    if (activa) { const g = a.closest('details'); if (g && !g.open) { g.open = true; gruposAbiertos.add(g.dataset.categoria); } }
  }
}

/** Abre el grupo de una categoría (p. ej. desde la zona de Tipos de interés) y lo devuelve. */
export function abrirGrupo(contenedor, slug) {
  const g = contenedor.querySelector(`details.grupo[data-categoria="${slug}"]`);
  if (g) { g.open = true; gruposAbiertos.add(slug); }
  return g;
}

/**
 * Pinta la operación `id` en `contenedor`; `params` rellena campos desde la URL.
 * `prefijo` distingue los id de los campos si la misma página muestra dos formularios.
 */
export async function pintarOperacion(contenedor, id, params = {}, { prefijo = 'campo', importar = true, trasladar = true } = {}) {
  vaciar(contenedor);
  let op;
  const version = document.querySelector('meta[name="version"]')?.getAttribute('content');
  try {
    op = await cargarOperacion(id, version);
  } catch {
    contenedor.append(h('p', { class: 'error' }, `Operación desconocida: ${id}`));
    return;
  }
  // Operaciones con interfaz propia (D-056): mismo contrato de cálculo, otra forma de introducir los datos.
  if (op.interfaz === 'estructurador' || op.interfaz === 'sensibilidad') {
    // Con la versión publicada, como la operación (D-046): sin ella el navegador puede servir una copia vieja.
    const { pintarEstructurador } = await import(`./estructurador.js${sufijoVersion(version)}`);
    pintarEstructurador(contenedor, op, { prefijo, seccionInforme, descargarTexto, modo: op.interfaz, bloqueTrasladar });
    return;
  }
  const textos = {};
  for (const c of op.campos) textos[c.id] = params[c.id] ?? c.defecto ?? '';

  // Campos que se rellenan con el tipo de referencia del BCE del día (datos/tipos-bce.json).
  const conBce = op.campos.filter((c) => c.rellenarCon?.fuente === 'bce');
  const datosBce = conBce.length ? await cargarTiposBce() : null;
  const notaBce = (c) => {
    const t = tipoBce(datosBce, textos[c.rellenarCon.divisa]);
    if (!datosBce) return 'Tipo BCE no disponible: introdúcelo a mano.';
    return t ? `Referencia BCE del ${fechaEs(datosBce.fecha)}, cargada automáticamente (puedes cambiarla).`
      : 'Sin tipo BCE para esta divisa: introdúcelo a mano.';
  };
  const rellenarBce = (c) => {
    const t = tipoBce(datosBce, textos[c.rellenarCon.divisa]);
    // Sin tipo para la divisa elegida se vacía el campo: nunca se deja el de otra divisa.
    textos[c.id] = t ? aTextoCampo(t.tipo) : (datosBce ? '' : textos[c.id]);
  };
  for (const c of conBce) if (params[c.id] === undefined) rellenarBce(c);
  // Tipos de cambio y volatilidades de la web (coberturas por tramo, D-052).
  let notaCambios = null;
  if (op.rellenarCambios && params[op.rellenarCambios] === undefined) {
    const [historicos, bce] = await Promise.all([cargarHistoricos(), cargarTiposBce()]);
    const l = lineasCambios(historicos, bce);
    if (l) { textos[op.rellenarCambios] = l.texto; notaCambios = `Tipos BCE y volatilidad de 1 año (Históricos) del ${fechaEs(l.fecha)}, cargados automáticamente; puedes cambiarlos o añadir divisas.`; }
    else notaCambios = 'Datos de la web no disponibles: los valores son de ejemplo, sustitúyelos.';
  }

  const salida = h('div', { class: 'op__salida', 'aria-live': 'polite' });
  const form = h('form', { class: 'op__form', onsubmit: (e) => e.preventDefault(), novalidate: true });

  const recalcular = () => {
    const valores = {}; let hayErrores = false;
    for (const c of op.campos) {
      const ayuda = form.querySelector(`[data-lectura="${c.id}"]`);
      const visible = campoVisible(c, textos, op.campos);
      form.querySelector(`[data-campo="${c.id}"]`).hidden = !visible;
      if (!visible) { valores[c.id] = null; continue; }
      try {
        valores[c.id] = leerCampo(c, textos[c.id]);
        ayuda.textContent = lectura(c, textos[c.id], valores[c.id]);
        ayuda.classList.remove('campo__lectura--error');
      } catch (e) {
        hayErrores = true;
        ayuda.textContent = e.message;
        ayuda.classList.add('campo__lectura--error');
      }
    }
    vaciar(salida);
    if (hayErrores) { salida.append(h('p', { class: 'error' }, 'Revisa los campos marcados.')); return; }
    try {
      pintarResultado(salida, op.calcular(valores), { op, textos, prefijo, valores, trasladar });
    } catch (e) {
      salida.append(h('p', { class: 'error' }, e.message));
    }
  };

  // Los campos con `grupo` se reúnen en un fieldset con su título (p. ej. "Año anterior").
  let grupoActual = null; let destino = form;
  for (const c of op.campos) {
    if ((c.grupo ?? null) !== grupoActual) {
      grupoActual = c.grupo ?? null;
      destino = grupoActual ? h('fieldset', { class: 'op__grupo' }, h('legend', {}, grupoActual)) : form;
      if (grupoActual) form.append(destino);
    }
    destino.append(campo(c, textos, recalcular, prefijo));
  }
  if (notaCambios) form.querySelector(`[data-campo="${op.rellenarCambios}"] .campo__lectura`)?.before(h('small', { class: 'campo__ayuda campo__ayuda--dato' }, notaCambios));
  if (importar) form.prepend(bloqueImportar(op, textos, form, prefijo, recalcular)); // en todas las operaciones (D-050)
  for (const c of conBce) {
    const nota = form.querySelector(`[data-nota-bce="${c.id}"]`);
    if (params[c.id] === undefined) nota.textContent = notaBce(c);
    else nota.textContent = 'Valor recibido del panel de divisas (puedes cambiarlo).';
    form.querySelector(`#${prefijo}-${c.rellenarCon.divisa}`).addEventListener('change', () => {
      rellenarBce(c);
      form.querySelector(`#${prefijo}-${c.id}`).value = textos[c.id];
      nota.textContent = notaBce(c);
      recalcular();
    });
  }

  contenedor.append(
    h('header', { class: 'op__cabecera' },
      chipCategoria(op.categoria, nombreCategoria(op.categoria)),
      h('h3', { class: 'op__titulo' }, op.titulo, op.tituloIngles ? h('span', { class: 'op__en' }, ` (${op.tituloIngles})`) : null),
      h('p', { class: 'op__resumen' }, op.resumen),
      formulas(op),
      h('p', { class: 'op__acciones' }, op.tema ? `Tema: ${op.tema} · ` : null,
        h('a', { href: `#ficha=${encodeURIComponent(op.ficha)}` }, 'Ver ficha →'),
        op.fichaFormulas ? [' · ', h('a', { href: `#ficha=${encodeURIComponent(op.fichaFormulas)}` }, 'Resumen de fórmulas →')] : null)),
    h('p', { class: 'aviso' }, AVISO_ESTUDIO),
    await avisoTraslado(op, params, form, version),
    h('div', { class: 'op__cuerpo' }, form, salida),
  );
  recalcular();
}

/**
 * Si se llega desde «Trasladar información» (D-074): aviso con lo que se ha traído y de dónde,
 * y los campos traídos resaltados. Devuelve null si no se viene de otra operación.
 */
async function avisoTraslado(op, params, form, version) {
  const de = params[PARAM_ORIGEN];
  if (!de) return null;
  const traidos = op.campos.filter((c) => params[c.id] !== undefined);
  if (!traidos.length) return null;
  let titulo = de;
  try { titulo = (await cargarOperacion(de, version)).titulo; } catch { /* se deja el id */ }
  for (const c of traidos) form.querySelector(`[data-campo="${c.id}"]`)?.classList.add('campo--traido');
  return h('p', { class: 'aviso aviso--traslado', role: 'status' },
    h('strong', {}, `Datos traídos de «${titulo}»: `), traidos.map((c) => c.etiqueta).join(', '), '. ',
    'Están resaltados; revísalos. El resto de campos tienen los valores de ejemplo. ',
    h('small', {}, 'Con «Atrás» del navegador vuelves a la calculadora de origen con tus datos.'));
}

/**
 * Botón «Trasladar información» (D-074): desplegable con las operaciones que pueden recibir
 * datos o resultados de esta. Al abrirlo se calcula qué se lleva a cada una; al elegir una se
 * guarda en el historial la calculadora de origen con sus datos (para volver con «Atrás») y se
 * abre el destino con #op=…: los datos no salen del navegador.
 * @param {object} ctx  { op, valores, textos (null: no guardar el origen en el historial), extra }
 *   `extra`: entradas propias [{ titulo, categoria, lleva, accion }] (p. ej. el estructurador).
 */
function bloqueTrasladar({ op, valores, textos = null, extra = [] }, res) {
  const traslados = trasladosDesde(op.id).filter((t) => trasladoDisponible(t, valores));
  if (!traslados.length && !extra.length) return null;
  const version = document.querySelector('meta[name="version"]')?.getAttribute('content');
  const lista = h('div', { class: 'trasladar__lista' }, h('p', { class: 'campo__ayuda' }, 'Calculando qué se puede trasladar…'));
  const guardarOrigen = () => {
    if (!textos) return;
    history.replaceState(null, '', `#${new URLSearchParams({ op: op.id, ...textos }).toString()}`);
  };
  const entrada = (titulo, lleva, omitidos, accion) => h('li', { class: 'trasladar__item' },
    accion.href ? h('a', { href: accion.href, onclick: guardarOrigen }, titulo) : h('button', { type: 'button', class: 'trasladar__boton', onclick: accion.onclick }, titulo),
    h('small', { class: 'trasladar__lleva' }, `Lleva: ${lleva}`),
    omitidos?.length ? h('small', { class: 'trasladar__omitidos' }, `Se queda con el valor de ejemplo: ${omitidos.join(', ')}`) : null);
  const rellenar = async () => {
    const items = [];
    for (const t of traslados) {
      let destino;
      try { destino = await cargarOperacion(t.destino, version); } catch { continue; }
      const r = aplicarTraslado(t, valores, res.resultados, destino);
      if (!r.llevados.length) continue;
      items.push({ categoria: destino.categoria, li: entrada(destino.titulo, r.llevados.join(', '), r.omitidos, { href: hashTraslado(t, r.textos) }) });
    }
    for (const x of extra) items.push({ categoria: x.categoria, li: entrada(x.titulo, x.lleva, null, { onclick: x.accion }) });
    vaciar(lista);
    if (!items.length) { lista.append(h('p', { class: 'campo__ayuda' }, 'Con estos datos no hay nada que trasladar.')); return; }
    for (const cat of CATEGORIAS) {
      const grupo = items.filter((x) => x.categoria === cat.slug);
      if (!grupo.length) continue;
      lista.append(h('div', { class: `trasladar__grupo cat cat--${cat.slug}` },
        h('p', { class: 'grupo__titulo' }, cat.nombre),
        h('ul', { class: 'trasladar__items' }, grupo.map((x) => x.li))));
    }
  };
  let relleno = false;
  const desplegable = h('details', { class: 'trasladar' },
    h('summary', { class: 'button' }, 'Trasladar información'),
    h('div', { class: 'trasladar__panel' },
      h('p', { class: 'campo__ayuda' }, 'Abre otra calculadora con los datos y resultados de esta ya puestos. Los datos viajan en la dirección de la página y no salen de tu navegador.'),
      lista));
  desplegable.addEventListener('toggle', () => { if (desplegable.open && !relleno) { relleno = true; rellenar(); } });
  return desplegable;
}

/** Descarga un texto (o bytes, p. ej. un .xlsx) como archivo generado en el navegador. */
function descargarTexto(texto, nombre, tipo = 'text/csv;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([texto], { type: tipo }));
  const a = h('a', { href: url, download: nombre });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Importar TODOS los datos de la operación desde un Excel (.xlsx) o CSV (D-050), y descargar la
 * plantilla con los valores actuales. En el saldo medio, si el archivo no trae nombres de campo,
 * se lee como extracto de cuenta (fecha, importe, saldo; D-045). Todo ocurre en el navegador.
 */
function bloqueImportar(op, textos, form, prefijo, recalcular) {
  const mensaje = h('div', { class: 'importar__mensaje', 'aria-live': 'polite' });
  const archivo = h('input', { type: 'file', id: `${prefijo}-importar`, accept: '.xlsx,.csv,.txt,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const aplicar = (nuevos) => {
    for (const [id, texto] of Object.entries(nuevos)) {
      textos[id] = texto;
      const control = form.querySelector(`#${prefijo}-${id}`);
      if (!control) continue;
      if (control.type === 'checkbox') control.checked = texto === 'si';
      else control.value = texto;
    }
    recalcular();
  };
  archivo.addEventListener('change', async () => {
    const f = archivo.files?.[0];
    archivo.value = '';
    if (!f) return;
    vaciar(mensaje);
    try {
      if (f.size > MAX_BYTES_EXTRACTO) throw new Error('El archivo supera 5 MB.');
      const bytes = new Uint8Array(await f.arrayBuffer());
      let r;
      try {
        const d = await importarDatos(op, f.name, bytes);
        r = { textos: d.textos, resumen: `${d.reconocidos.length} de ${op.campos.length} campos leídos de «${f.name}».`, avisos: d.avisos };
      } catch (e) {
        if (op.importador !== 'extracto') throw e;
        r = await importarExtracto(f.name, bytes, { porDefecto: textos.entrada }); // extracto de cuenta
      }
      aplicar(r.textos);
      mensaje.append(h('p', {}, `✓ ${r.resumen}`), r.avisos.length ? h('ul', { class: 'avisos' }, r.avisos.map((a) => h('li', {}, a))) : '');
    } catch (e) {
      mensaje.append(h('p', { class: 'error' }, e.message));
    }
  });
  const ayuda = op.importador === 'extracto'
    ? 'Sirve la plantilla de la operación o un extracto de cuenta con columnas «Fecha valor» (o «Fecha»), «Importe» (o «Cargo» y «Abono») y/o «Saldo»; del extracto solo se leen esas columnas.'
    : `Descarga la plantilla: cada fila tiene el dato a incluir, su explicación y su formato. Rellena la columna «Importe / dato» (en amarillo en el Excel) y súbela. También vale una hoja propia con el nombre de cada campo (como aparece en el formulario) y su valor al lado, o los nombres en una fila y los valores debajo.${op.dosAnios ? ' Con dos columnas de importes («concepto; año actual; año anterior») se rellenan los dos ejercicios.' : ''}`;
  return h('fieldset', { class: 'op__grupo importar' },
    h('legend', {}, 'Importar datos (Excel o CSV)'),
    h('label', { for: archivo.id }, 'Archivo .xlsx o .csv'),
    archivo,
    h('p', { class: 'importar__descargas' },
      h('button', {
        type: 'button', class: 'button button--mini',
        onclick: () => descargarTexto(plantillaOperacionXlsx(op, textos), `plantilla-${op.id}.xlsx`, XLSX_MIME),
      }, 'Descargar plantilla con los datos actuales (Excel)'),
      h('button', {
        type: 'button', class: 'button button--mini',
        onclick: () => descargarTexto(plantillaOperacion(op, textos), `plantilla-${op.id}.csv`),
      }, 'CSV')),
    h('small', { class: 'campo__ayuda' }, `${ayuda} El archivo se lee en tu navegador y no se envía ni se guarda.`),
    mensaje);
}

function campo(c, textos, recalcular, prefijo = 'campo') {
  const idInput = `${prefijo}-${c.id}`;
  let control;
  const alCambiar = (e) => { textos[c.id] = e.target.value; recalcular(); };
  if (c.tipo === 'casilla') {
    control = h('input', { id: idInput, type: 'checkbox', checked: textos[c.id] === 'si',
      onchange: (e) => { textos[c.id] = e.target.checked ? 'si' : 'no'; recalcular(); } });
    return h('div', { class: 'campo campo--casilla', 'data-campo': c.id },
      h('label', { for: idInput }, control, ` ${c.etiqueta}`),
      c.ayuda ? h('small', { class: 'campo__ayuda' }, c.ayuda) : null,
      h('small', { class: 'campo__lectura', 'data-lectura': c.id }));
  }
  if (c.tipo === 'seleccion') {
    control = h('select', { id: idInput, onchange: alCambiar },
      c.opciones.map((o) => h('option', { value: o.valor, selected: o.valor === textos[c.id] }, o.etiqueta)));
  } else if (c.tipo === 'serie' || c.tipo === 'lineas') {
    control = h('textarea', { id: idInput, rows: c.filas ?? 6, spellcheck: 'false', oninput: alCambiar });
    control.value = textos[c.id];
  } else {
    control = h('input', { id: idInput, type: 'text', inputmode: c.tipo === 'entero' ? 'numeric' : c.tipo === 'fecha' ? 'text' : 'decimal', autocomplete: 'off', spellcheck: 'false', oninput: alCambiar,
      placeholder: c.opcional ? 'opcional' : c.tipo === 'fecha' ? 'dd/mm/aaaa' : null });
    control.value = textos[c.id];
  }
  return h('div', { class: `campo campo--${c.tipo}`, 'data-campo': c.id },
    h('label', { for: idInput }, c.etiqueta, c.unidad ? h('span', { class: 'campo__unidad' }, ` (${c.unidad})`) : null),
    control,
    c.ayuda ? h('small', { class: 'campo__ayuda' }, c.ayuda) : null,
    c.rellenarCon ? h('small', { class: 'campo__ayuda campo__ayuda--dato', 'data-nota-bce': c.id }) : null,
    h('small', { class: 'campo__lectura', 'data-lectura': c.id }));
}

/** Texto que muestra cómo se ha interpretado lo escrito. */
function lectura(c, texto, valor) {
  if (c.tipo === 'seleccion' || c.tipo === 'casilla') return '';
  if (valor === null) return 'Sin dato (opcional)';
  if (c.tipo === 'serie') return `${valor.length} valores leídos`;
  if (c.tipo === 'lineas') return '';
  if (c.tipo === 'fecha') return `= ${fechaEs(valor)}`;
  const n = leerNumero(texto);
  const base = c.tipo === 'porcentaje' ? `= ${numero(n, 2, 6)} %` : `= ${numero(n, c.tipo === 'entero' ? 0 : 2, 6)}`;
  return esMilesConPunto(texto) ? `${base} (punto leído como separador de miles)` : base;
}

// Semáforo: siempre icono + texto (nunca solo color, AGENTS §12).
/** Fórmula(s) visibles en la cabecera (D-073), en texto. */
function formulas(op) {
  if (!op.formula) return null;
  const lista = Array.isArray(op.formula) ? op.formula : [op.formula];
  return h('div', { class: 'op__formulas', 'aria-label': 'Fórmulas' },
    lista.map((f) => h('p', { class: 'op__formula' }, h('code', { class: 'formula' }, f))));
}

const ICONO_ESTADO = { ok: '✓', vigilancia: '!', alto: '✕', nd: '–' };

function filaResultado(r) {
  const clases = ['num', 'res__valor'];
  const sv = r.variacion ? sentidoVariacion(r.valor, r.variacion) : null;
  if (sv) clases.push(sv.clase);
  const numerico = Number.isFinite(r.valor);
  const texto = r.variacion && numerico ? formatear(Math.abs(r.valor), r.formato) : formatear(r.valor, r.formato);
  return h('div', { class: `res${r.destacado ? ' res--destacado' : ''}` },
    h('dt', { class: 'res__etiqueta' }, r.etiqueta,
      r.nota ? h('small', { class: 'res__nota' }, r.nota) : null,
      r.rango ? h('small', { class: 'res__nota res__rango' }, `Rango recomendado: ${r.rango}`) : null,
      r.anterior !== undefined && r.anterior !== null && Number.isFinite(r.anterior)
        ? h('small', { class: 'res__nota' }, `Año anterior: ${formatear(r.anterior, r.formato)}`,
          r.evolucion ? [' · Evolución: ', evolucion(r.evolucion)] : null) : null,
      r.comentario ? h('small', { class: 'res__nota res__comentario' }, r.comentario) : null),
    h('dd', { class: clases.join(' ') },
      sv ? h('span', { class: 'visually-hidden' }, sv.texto) : null,
      texto,
      r.estado ? h('span', { class: `semaforo semaforo--${r.estado.nivel}` },
        h('span', { 'aria-hidden': 'true' }, ICONO_ESTADO[r.estado.nivel] ?? ''), ` ${r.estado.texto}`) : null));
}

/** Cambio entre años con ▲ ▼ (color invertido si es un ratio en que subir empeora, D-013). */
function evolucion(ev) {
  const sv = sentidoVariacion(ev.valor, ev.variacion);
  const texto = formatear(Math.abs(ev.valor), ev.formato);
  return sv ? h('span', { class: `num ${sv.clase}` }, h('span', { class: 'visually-hidden' }, sv.texto), texto) : h('span', { class: 'num' }, texto);
}

/** Análisis por reglas de una operación (Estados financieros, D-042) dentro del informe. */
function pintarAnalisis(inf) {
  return [
    h('h5', {}, 'Análisis: resumen'),
    h('ul', {}, inf.resumen.map((f) => h('li', {}, f))),
    h('p', { class: 'informe__conclusion' }, h('strong', {}, 'Conclusión: '), inf.conclusion),
    ...inf.bloques.flatMap((b) => [
      h('h5', {}, b.titulo),
      h('div', { class: 'tabla-scroll' }, h('table', { class: 'tabla-num informe__tabla' },
        h('thead', {}, h('tr', {}, inf.columnas.map((c) => h('th', { scope: 'col' }, c)))),
        h('tbody', {}, b.filas.map((f) => h('tr', {}, f.map((c, k) => (k === 0 ? h('th', { scope: 'row' }, c) : h('td', {}, c)))))))),
      b.comentarios.length ? h('ul', { class: 'informe__comentarios' }, b.comentarios.map((c) => h('li', {}, c))) : null,
    ]),
  ];
}

const tablaInforme = (columnas, filas, { cabeceraFila = true } = {}) => h('div', { class: 'tabla-scroll' },
  h('table', { class: 'tabla-num informe__tabla' },
    h('thead', {}, h('tr', {}, columnas.map((c) => h('th', { scope: 'col' }, c)))),
    h('tbody', {}, filas.map((f) => h('tr', {}, f.map((c, k) => (k === 0 && cabeceraFila ? h('th', { scope: 'row' }, c) : h('td', {}, c))))))));

/**
 * Informe de cualquier operación (D-055): datos de entrada, resultados, convenciones, avisos,
 * análisis y tabla, con descarga (.md) e impresión o PDF. Se genera en el navegador al pulsar.
 */
function seccionInforme({ op, textos, prefijo }, res) {
  const idTitulo = `${prefijo}-informe-titulo`;
  const zona = h('section', { class: 'informe', hidden: true, 'aria-labelledby': idTitulo });
  let inf = null;
  const pintar = () => {
    inf = informeOperacion({ op, textos, res, categoria: nombreCategoria(op.categoria), fecha: new Date() });
    vaciar(zona).append(...[
      h('h4', { id: idTitulo, class: 'informe__titulo' }, inf.titulo),
      h('p', { class: 'informe__subtitulo' }, inf.subtitulo),
      inf.resumen ? h('p', {}, inf.resumen) : null,
      h('h5', {}, 'Datos de entrada'),
      ...inf.entradas.flatMap((b) => [b.grupo ? h('h6', { class: 'informe__grupo' }, b.grupo) : null, tablaInforme(['Dato', 'Valor'], b.filas)]),
      h('h5', {}, 'Resultados'),
      ...inf.resultados.flatMap((g) => [
        g.grupo ? h('h6', { class: 'informe__grupo' }, g.grupo) : null,
        tablaInforme(columnasResultados(inf), g.filas.map((f) => filaInforme(inf, f))),
      ]),
      inf.convenciones.length ? h('h5', {}, 'Convenciones') : null,
      inf.convenciones.length ? tablaInforme(['Convención', 'Valor'], inf.convenciones) : null,
      inf.avisos.length ? h('h5', {}, 'Avisos') : null,
      inf.avisos.length ? h('ul', { class: 'informe__comentarios' }, inf.avisos.map((a) => h('li', {}, a))) : null,
      ...(inf.analisis ? pintarAnalisis(inf.analisis) : []),
      inf.tabla ? h('h5', {}, `Tabla (${inf.tabla.filas.length} filas)`) : null,
      inf.tabla ? tablaInforme(inf.tabla.columnas, inf.tabla.filas, { cabeceraFila: false }) : null,
      ...inf.anexos.flatMap((a) => [h('h5', {}, `Anexo: ${a.titulo}`), h('pre', { class: 'informe__anexo' }, a.texto)]),
      h('p', { class: 'aviso' }, inf.aviso),
      h('p', { class: 'informe__acciones' },
        h('button', { type: 'button', class: 'button', onclick: imprimir }, 'Imprimir o guardar en PDF'),
        h('button', { type: 'button', class: 'button', onclick: descargar }, 'Descargar informe (.md)')),
    ].filter(Boolean));
  };
  const descargar = () => descargarTexto(informeOperacionAMarkdown(inf), inf.archivo, 'text/markdown;charset=utf-8');
  const imprimir = () => {
    const area = h('div', { id: 'area-impresion' }, zona.cloneNode(true));
    area.querySelector('.informe__acciones')?.remove();
    document.body.append(area);
    document.body.classList.add('imprimir-informe');
    const limpiar = () => { area.remove(); document.body.classList.remove('imprimir-informe'); window.removeEventListener('afterprint', limpiar); };
    window.addEventListener('afterprint', limpiar);
    window.print();
  };
  const boton = h('button', { type: 'button', class: 'button button--acento', 'aria-expanded': 'false', onclick: () => {
    const abrir = zona.hidden;
    if (abrir) pintar();
    zona.hidden = !abrir;
    boton.setAttribute('aria-expanded', String(abrir));
    boton.textContent = abrir ? 'Ocultar informe' : 'Generar informe';
    if (abrir) zona.scrollIntoView({ block: 'nearest' });
  } }, 'Generar informe');
  return h('div', { class: 'informe-op' }, boton, zona);
}

function pintarResultado(salida, res, contexto) {
  // Divulgación progresiva: los destacados y los resultados sin grupo, a la vista; cada grupo
  // ("Liquidez", "Rentabilidad"…), en un bloque desplegable con su detalle.
  const sueltos = res.resultados.filter((r) => !r.grupo);
  const grupos = [...new Set(res.resultados.filter((r) => r.grupo).map((r) => r.grupo))];
  const resumen = sueltos.length ? sueltos : res.resultados.filter((r) => r.destacado);
  salida.append(...[
    res.etiquetaDato ? h('p', {}, h('span', { class: 'chip' }, res.etiquetaDato)) : null,
    h('dl', { class: 'resultados' }, resumen.map(filaResultado)),
    ...grupos.map((g) => h('details', { class: 'res-grupo' },
      h('summary', {}, g),
      h('dl', { class: 'resultados' }, res.resultados.filter((r) => r.grupo === g).map(filaResultado)))),
    h('div', { class: 'convenciones' },
      h('h4', {}, 'Convenciones'),
      h('dl', {}, Object.entries(ETIQUETAS_CONVENCIONES).map(([k, et]) => h('div', {}, h('dt', {}, et), h('dd', {}, res.convenciones[k]))))),
    res.avisos?.length ? h('ul', { class: 'avisos' }, res.avisos.map((a) => h('li', {}, a))) : null,
    res.grafico?.tipo === 'normal' ? campanaNormal(res.grafico) : null,
    res.tabla ? tabla(res.tabla) : null,
    contexto.trasladar ? bloqueTrasladar(contexto, res) : null, // D-074
    seccionInforme(contexto, res), // en todas las operaciones (D-055)
  ].filter(Boolean));
}

function tabla(t) {
  const descargar = () => {
    const blob = new Blob([tablaACsv(t)], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = h('a', { href: url, download: t.nombreCsv ?? 'tabla.csv' });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return h('details', { class: 'tabla-op' },
    h('summary', {}, `Ver tabla (${t.filas.length} filas)`),
    h('p', {}, h('button', { type: 'button', class: 'button', onclick: descargar }, 'Exportar CSV'),
      h('small', { class: 'campo__ayuda' }, ' Separador «;» y coma decimal. Se genera en tu navegador.')),
    h('div', { class: 'tabla-scroll' }, h('table', { class: 'tabla-num' },
      h('thead', {}, h('tr', {}, t.columnas.map((c) => h('th', { scope: 'col', class: c.formato === 'texto' ? 'texto' : null }, c.etiqueta)))),
      h('tbody', {}, t.filas.map((f) => h('tr', {}, t.columnas.map((c) =>
        c.formato === 'texto' ? h('td', {}, String(f[c.id] ?? '—'))
          : h('td', { class: 'num' }, Number.isFinite(f[c.id]) ? formatear(f[c.id], c.formato) : '—'))))))));
}
