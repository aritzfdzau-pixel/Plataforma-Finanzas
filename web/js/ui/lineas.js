// «Mis líneas» (D-061): gráfico propio en SVG donde se dibujan líneas que SE GUARDAN en el
// navegador (localStorage) y siguen ahí al cerrar y volver a abrir la web. Copia de seguridad en
// JSON (exportar / importar). Datos: series oficiales (datos/historicos.json) o un CSV del usuario.
// Nada sale del navegador. Los cálculos (rectas, Fibonacci, medir) son de P-034 (operativa/lib/tecnico.js).
import { h, vaciar } from './dom.js';
import { numero } from '../lib/formato.js';
import { fechaEs } from '../lib/divisas.js';
import { avisosDe } from '../lib/tipos.js';
import { leerCsvSerie, MAX_BYTES_CSV } from '../lib/series.js';
import {
  CLAVE_ALMACEN, HERRAMIENTAS, herramienta, COLORES, ESTILOS, EXTENSIONES, OPCIONES_AYUDA, MAX_DIBUJOS_SERIE,
  nuevoDibujo, normalizarAlmacen, exportarAlmacen, fusionarAlmacen, claveSubida,
} from '../lib/dibujos.js';
import { valorEnRecta, canalParalelo, nivelesFibonacci, medir, puntoMasCercano } from '../../../operativa/lib/tecnico.js';

const NS = 'http://www.w3.org/2000/svg';
const DIA = 86400000;
const RANGOS = [['1M', '1 mes', 31], ['3M', '3 meses', 92], ['6M', '6 meses', 183], ['1A', '1 año', 366], ['3A', '3 años', 1096], ['5A', '5 años', 1827], ['TODO', 'Todo', null]];
const GRUPOS = { 'renta-fija': 'Renta fija (rentabilidad, %)', monetario: 'Tipos de interés (%)', divisas: 'Divisas' };

const ms = (f) => Date.parse(`${f}T00:00:00Z`);
const iso = (t) => new Date(Math.round(t / DIA) * DIA).toISOString().slice(0, 10);
const svg = (tag, at = {}) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(at)) if (v !== null && v !== undefined) e.setAttribute(k, String(v)); return e; };
const texto = (x, y, t, clase, ancla = 'start') => { const e = svg('text', { x, y, class: clase, 'text-anchor': ancla }); e.textContent = t; return e; };
const pct = (x) => `${x >= 0 ? '+' : '−'}${numero(Math.abs(x) * 100, 2, 2)} %`;
const sig = (x, d) => `${x >= 0 ? '+' : '−'}${numero(Math.abs(x), d, d)}`;

function leerAlmacen() {
  try { return normalizarAlmacen(JSON.parse(localStorage.getItem(CLAVE_ALMACEN) ?? 'null')); } catch { return normalizarAlmacen(null); }
}

/** Escala «bonita» para el eje: unos 5 valores redondos entre a y b. */
function marcas(a, b, n = 5) {
  const paso0 = (b - a) / n; if (!(paso0 > 0)) return [a];
  const p10 = 10 ** Math.floor(Math.log10(paso0));
  const paso = [1, 2, 2.5, 5, 10].map((k) => k * p10).find((k) => k >= paso0) ?? 10 * p10;
  const out = []; for (let v = Math.ceil(a / paso) * paso; v <= b + 1e-9; v += paso) out.push(v);
  return out;
}

/**
 * Pinta «Mis líneas» en `raiz`. `cargarHistoricos` devuelve datos/historicos.json (o null).
 */
export async function pintarMisLineas(raiz, { cargarHistoricos, alGuardar = () => {} } = {}) {
  const datos = await cargarHistoricos?.();
  const oficiales = (datos?.series ?? []).filter((s) => s.puntos?.length >= 3);
  let almacen = leerAlmacen();
  const estado = {
    fuente: null, rango: '1A', herramienta: null, pendientes: [], iman: true, seleccion: null, ocultarTodas: false,
  };
  const deshacer = [];

  const opcionesFuente = () => [
    ...Object.entries(almacen.subidas).map(([clave, s]) => ({ clave, nombre: s.nombre, grupo: 'Subidas por ti (solo en este navegador)', puntos: s.puntos, unidad: '', etiqueta: 'subida por ti' })),
    ...oficiales.map((s) => ({ clave: `of:${s.id}`, nombre: s.nombre, grupo: GRUPOS[s.grupo] ?? 'Otras series oficiales', puntos: s.puntos, unidad: s.unidad ?? '', etiqueta: s.etiqueta, aviso: s.aviso })),
  ];
  const fuenteActual = () => opcionesFuente().find((f) => f.clave === estado.fuente) ?? null;
  const dibujos = () => almacen.dibujos[estado.fuente] ?? [];
  const decimales = (f) => { const v = Math.abs(f?.puntos?.at(-1)?.[1] ?? 1); return v >= 1000 ? 2 : v >= 10 ? 2 : 3; };

  // Elegir la primera fuente con líneas guardadas; si no, el Bund a 10 años o la primera.
  const conLineas = Object.keys(almacen.dibujos).find((k) => opcionesFuente().some((f) => f.clave === k));
  estado.fuente = conLineas ?? opcionesFuente().find((f) => f.clave === 'of:de10y')?.clave ?? opcionesFuente()[0]?.clave ?? null;

  // ---------- Guardado ----------
  const estadoGuardado = h('p', { class: 'ml__guardado', 'aria-live': 'polite' });
  function guardar(mensaje = 'Guardado en este navegador') {
    const texto = JSON.stringify(almacen);
    let ok = false;
    try { localStorage.setItem(CLAVE_ALMACEN, texto); ok = true; } catch { ok = false; }
    vaciar(estadoGuardado).append(ok
      ? `✓ ${mensaje} · ${new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}`
      : h('span', { class: 'error' }, '⚠️ No se ha podido guardar en este navegador (modo privado o sin espacio). Usa «Exportar copia» para no perder tus líneas.'));
    alGuardar(ok);
  }
  function cambiarDibujos(fn, mensaje) {
    deshacer.push(JSON.stringify(almacen.dibujos[estado.fuente] ?? []));
    if (deshacer.length > 50) deshacer.shift();
    const lista = fn([...(almacen.dibujos[estado.fuente] ?? [])]);
    if (lista.length) almacen.dibujos[estado.fuente] = lista.slice(0, MAX_DIBUJOS_SERIE); else delete almacen.dibujos[estado.fuente];
    guardar(mensaje);
  }

  // ---------- Zonas ----------
  const zonaFuente = h('div', { class: 'ml__fuente' });
  const zonaHerr = h('div', { class: 'ml__herramientas', role: 'toolbar', 'aria-label': 'Herramientas de dibujo' });
  const instruccion = h('p', { class: 'ml__instruccion', 'aria-live': 'polite' });
  const marco = h('div', { class: 'ml__marco' });
  const lectura = h('p', { class: 'ml__lectura', 'aria-live': 'off' }, 'Pasa el ratón (o toca) por el gráfico para ver la fecha y el valor.');
  const zonaLista = h('div', { class: 'ml__lista' });
  const zonaCopia = h('div', { class: 'ml__copia' });

  // ---------- Fuente de datos y rango ----------
  function pintarFuente() {
    const ops = opcionesFuente();
    const grupos = [...new Set(ops.map((o) => o.grupo))];
    const sel = h('select', { id: 'ml-fuente', onchange: (e) => { estado.fuente = e.target.value; estado.pendientes = []; estado.seleccion = null; deshacer.length = 0; pintarTodo(); } },
      grupos.map((g) => h('optgroup', { label: g }, ops.filter((o) => o.grupo === g).map((o) => {
        const n = (almacen.dibujos[o.clave] ?? []).length;
        return h('option', { value: o.clave, selected: o.clave === estado.fuente }, `${o.nombre}${n ? ` · ${n} ${n === 1 ? 'línea' : 'líneas'}` : ''}`);
      }))));
    const archivo = h('input', { type: 'file', id: 'ml-csv', accept: '.csv,.txt,text/csv' });
    const msg = h('span', { class: 'campo__ayuda', 'aria-live': 'polite' });
    archivo.addEventListener('change', async () => {
      const f = archivo.files?.[0]; archivo.value = ''; if (!f) return;
      try {
        if (f.size > MAX_BYTES_CSV) throw new Error('El archivo supera 5 MB.');
        const s = leerCsvSerie(await f.text(), f.name);
        const clave = claveSubida(s.nombre);
        almacen.subidas[clave] = { nombre: s.nombre, puntos: s.puntos };
        estado.fuente = clave; estado.pendientes = []; estado.seleccion = null;
        guardar(`Serie «${s.nombre}» guardada (${s.puntos.length} datos)`);
        pintarTodo();
      } catch (e) { vaciar(msg).append(h('span', { class: 'error' }, e.message)); }
    });
    const f = fuenteActual();
    vaciar(zonaFuente).append(
      h('div', { class: 'ml__fila' },
        ops.length ? h('div', { class: 'campo campo--linea' }, h('label', { for: 'ml-fuente' }, 'Serie'), sel) : h('p', { class: 'vacio' }, 'Todavía no hay series oficiales cargadas: sube un CSV.'),
        h('div', { class: 'campo campo--linea' }, h('label', { for: 'ml-csv' }, 'O sube la tuya (CSV)'), archivo), msg),
      h('small', { class: 'campo__ayuda' }, 'CSV: dos columnas, fecha y cierre (o una exportación con «Date» y «Close»). Sirve para dibujar sobre un índice o una acción. Se guarda solo en este navegador.'),
      f ? h('p', { class: 'ml__fila ml__info' },
        h('span', { class: 'chip' }, f.etiqueta || 'dato'),
        h('small', { class: 'campo__ayuda' }, ` ${f.puntos.length} datos, del ${fechaEs(f.puntos[0][0])} al ${fechaEs(f.puntos.at(-1)[0])}${f.unidad ? ` · unidad: ${f.unidad}` : ''}. `),
        ...avisosDe([f]).map((a) => h('small', { class: 'nota-licencia', lang: 'en' }, a)),
        f.clave.startsWith('csv:') ? h('button', { type: 'button', class: 'button button--mini', onclick: () => {
          if (!confirm(`¿Quitar la serie «${f.nombre}» y sus líneas de este navegador?`)) return;
          delete almacen.subidas[f.clave]; delete almacen.dibujos[f.clave]; estado.fuente = opcionesFuente()[0]?.clave ?? null; guardar('Serie quitada'); pintarTodo();
        } }, 'Quitar esta serie') : null) : null,
      h('div', { class: 'pestanas pestanas--mini', role: 'group', 'aria-label': 'Periodo visible' }, RANGOS.map(([id, nombre]) => h('button', {
        type: 'button', class: 'pestana', 'aria-pressed': String(id === estado.rango), title: `Ver ${nombre.toLowerCase()}`, onclick: () => { estado.rango = id; pintarGrafico(); pintarRangos(); },
      }, id))));
  }
  const pintarRangos = () => zonaFuente.querySelectorAll('[aria-label="Periodo visible"] .pestana').forEach((b, k) => b.setAttribute('aria-pressed', String(RANGOS[k][0] === estado.rango)));

  // ---------- Herramientas ----------
  function elegir(id) {
    estado.herramienta = estado.herramienta === id ? null : id;
    estado.pendientes = []; estado.seleccion = null;
    pintarHerramientas(); pintarGrafico(); pintarLista();
  }
  function pintarHerramientas() {
    vaciar(zonaHerr).append(
      h('button', { type: 'button', class: 'ml__herr', 'aria-pressed': String(!estado.herramienta), title: 'Cursor: mirar sin dibujar. Clic en una línea para seleccionarla.', onclick: () => elegir(null) }, h('span', { 'aria-hidden': 'true' }, '✛'), ' Cursor'),
      ...HERRAMIENTAS.map((t) => h('button', { type: 'button', class: 'ml__herr', 'aria-pressed': String(estado.herramienta === t.id), title: t.ayuda, onclick: () => elegir(t.id) },
        h('span', { 'aria-hidden': 'true' }, t.icono), ` ${t.nombre}`)),
      h('label', { class: 'ml__casilla', title: 'Imán: si haces clic cerca de la línea del precio, el punto se pega al dato de ese día (así la línea empieza justo en un máximo o un mínimo). Si haces clic lejos, se queda donde has pulsado.' },
        h('input', { type: 'checkbox', checked: estado.iman, onchange: (e) => { estado.iman = e.target.checked; } }), ' 🧲 Imán'),
      h('button', { type: 'button', class: 'button button--mini', disabled: !deshacer.length, title: 'Deshace el último cambio de líneas de esta serie.', onclick: () => {
        const prev = deshacer.pop(); if (prev === undefined) return;
        const lista = JSON.parse(prev);
        if (lista.length) almacen.dibujos[estado.fuente] = lista; else delete almacen.dibujos[estado.fuente];
        guardar('Cambio deshecho'); pintarTodo();
      } }, '↶ Deshacer'),
      h('button', { type: 'button', class: 'button button--mini', 'aria-pressed': String(estado.ocultarTodas), title: 'Esconde todas las líneas sin borrarlas (para ver el gráfico limpio).', onclick: () => { estado.ocultarTodas = !estado.ocultarTodas; pintarHerramientas(); pintarGrafico(); } }, estado.ocultarTodas ? '👁 Mostrar líneas' : '🙈 Ocultar líneas'),
      h('button', { type: 'button', class: 'button button--mini', disabled: !dibujos().length, title: 'Borra todas las líneas de esta serie (se puede deshacer).', onclick: () => {
        if (!confirm('¿Borrar todas las líneas de esta serie?')) return;
        cambiarDibujos(() => [], 'Líneas borradas'); estado.seleccion = null; pintarTodo();
      } }, '🗑 Borrar todas'));
    const t = herramienta(estado.herramienta);
    vaciar(instruccion).append(t
      ? h('span', {}, h('strong', {}, `${t.icono} ${t.nombre}: `), `haz clic en el gráfico (punto ${estado.pendientes.length + 1} de ${t.puntos}). `, h('small', {}, t.ayuda), ' ', h('small', {}, 'Esc o «Cursor» para cancelar.'))
      : h('span', {}, 'Elige una herramienta y haz clic en el gráfico. Pasa el ratón por encima de cada botón para ver qué hace. Con «Cursor», un clic en una línea la selecciona para cambiarla.'));
  }

  // ---------- Gráfico ----------
  let geo = null; // escalas del último pintado
  function dominio(f) {
    const dias = RANGOS.find((r) => r[0] === estado.rango)?.[2];
    const ult = ms(f.puntos.at(-1)[0]);
    const desdeT = dias ? ult - dias * DIA : ms(f.puntos[0][0]);
    let vis = f.puntos.filter((p) => ms(p[0]) >= desdeT);
    if (vis.length < 2) vis = f.puntos.slice(-2);
    const t0 = ms(vis[0][0]); const span = Math.max(ult - t0, DIA);
    const vals = vis.map((p) => p[1]);
    let [y0, y1] = [Math.min(...vals), Math.max(...vals)];
    const pad = (y1 - y0 || Math.abs(y1) * 0.02 || 1) * 0.08;
    return { vis, t0, t1: ult + span * 0.1, y0: y0 - pad, y1: y1 + pad };
  }

  function pintarGrafico(provisional = null) {
    vaciar(marco);
    const f = fuenteActual();
    if (!f) { marco.append(h('p', { class: 'vacio' }, 'Elige una serie o sube un CSV para empezar a dibujar.')); geo = null; return; }
    const W = Math.max(320, Math.round(marco.clientWidth || 800)); const H = W < 600 ? 300 : 420;
    const M = { i: 8, d: 64, a: 12, b: 26 };
    const d = dominio(f);
    const x = (t) => M.i + ((t - d.t0) / (d.t1 - d.t0)) * (W - M.i - M.d);
    const y = (v) => M.a + (1 - (v - d.y0) / (d.y1 - d.y0)) * (H - M.a - M.b);
    const xInv = (px) => d.t0 + ((px - M.i) / (W - M.i - M.d)) * (d.t1 - d.t0);
    const yInv = (py) => d.y0 + (1 - (py - M.a) / (H - M.a - M.b)) * (d.y1 - d.y0);
    const dec = decimales(f);
    geo = { x, y, xInv, yInv, W, H, M, d, f, dec };

    const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, class: 'ml__svg', role: 'img', 'aria-label': `Gráfico de ${f.nombre} con ${dibujos().length} líneas guardadas` });
    const clip = svg('clipPath', { id: 'ml-clip' }); clip.append(svg('rect', { x: M.i, y: M.a, width: W - M.i - M.d, height: H - M.a - M.b }));
    const defs = svg('defs'); defs.append(clip);
    const flecha = svg('marker', { id: 'ml-flecha', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' });
    flecha.append(svg('path', { d: 'M0,0 L10,5 L0,10 z', class: 'ml__punta' })); defs.append(flecha);
    s.append(defs);

    // Ejes y rejilla
    for (const v of marcas(d.y0, d.y1)) {
      s.append(svg('line', { x1: M.i, x2: W - M.d, y1: y(v), y2: y(v), class: 'ml__rejilla' }));
      s.append(texto(W - M.d + 6, y(v) + 4, numero(v, dec, dec), 'ml__eje'));
    }
    const nX = Math.max(2, Math.floor((W - M.d) / 130));
    for (let k = 0; k <= nX; k++) {
      const t = d.t0 + (k / nX) * (ms(d.vis.at(-1)[0]) - d.t0);
      s.append(texto(x(t), H - 8, fechaEs(iso(t)), 'ml__eje', k === 0 ? 'start' : k === nX ? 'end' : 'middle'));
    }
    // Serie
    s.append(svg('polyline', { points: d.vis.map((p) => `${x(ms(p[0])).toFixed(1)},${y(p[1]).toFixed(1)}`).join(' '), class: 'ml__serie' }));
    const ult = d.vis.at(-1);
    s.append(svg('rect', { x: W - M.d + 2, y: y(ult[1]) - 9, width: M.d - 4, height: 18, rx: 3, class: 'ml__ultimo' }));
    s.append(texto(W - M.d + 6, y(ult[1]) + 4, numero(ult[1], dec, dec), 'ml__ultimo-texto'));

    // Dibujos
    const capa = svg('g', { 'clip-path': 'url(#ml-clip)' });
    const lista = estado.ocultarTodas ? [] : dibujos().filter((x) => !x.oculto);
    for (const dib of lista) capa.append(dibujar(dib, dib.id === estado.seleccion));
    if (provisional) capa.append(dibujar(provisional, false, true));
    for (const p of estado.pendientes) capa.append(svg('circle', { cx: x(ms(p.fecha)), cy: y(p.valor), r: 4, class: 'ml__pendiente' }));

    // Cruz (crosshair)
    const cruzV = svg('line', { y1: M.a, y2: H - M.b, class: 'ml__cruz', visibility: 'hidden' });
    const cruzH = svg('line', { x1: M.i, x2: W - M.d, class: 'ml__cruz', visibility: 'hidden' });
    const fondo = svg('rect', { x: M.i, y: M.a, width: W - M.i - M.d, height: H - M.a - M.b, class: `ml__fondo${estado.herramienta ? ' ml__fondo--dibujar' : ''}` });
    s.append(fondo, capa, cruzV, cruzH);
    marco.append(s);

    const punto = (ev) => {
      const r = s.getBoundingClientRect();
      const px = ((ev.clientX - r.left) / r.width) * W; const py = ((ev.clientY - r.top) / r.height) * H;
      let p = { fecha: iso(xInv(px)), valor: yInv(py) };
      // Imán suave: solo se pega al dato si el clic cae cerca de la línea del precio (14 px).
      if (estado.iman && estado.herramienta) {
        const dato = puntoMasCercano(f.puntos, p.fecha);
        if (dato && Math.abs(y(dato.valor) - py) <= 14) p = dato;
      }
      return { p, px, py };
    };
    s.addEventListener('pointermove', (ev) => {
      const { p, px, py } = punto(ev);
      cruzV.setAttribute('x1', px); cruzV.setAttribute('x2', px); cruzH.setAttribute('y1', py); cruzH.setAttribute('y2', py);
      cruzV.setAttribute('visibility', 'visible'); cruzH.setAttribute('visibility', 'visible');
      const dato = puntoMasCercano(f.puntos, p.fecha);
      lectura.textContent = `Cursor: ${fechaEs(p.fecha)} · ${numero(yInv(py), dec, dec)}${dato ? `   |   Dato de ese día (${fechaEs(dato.fecha)}): ${numero(dato.valor, dec, dec)}` : ''}`;
      const t = herramienta(estado.herramienta);
      if (t && estado.pendientes.length && estado.pendientes.length < t.puntos) {
        const pts = [...estado.pendientes, p];
        while (pts.length < t.puntos) pts.push(p);
        repintarCapa(capa, nuevoDibujo(t.id, pts, 'provisional'));
      }
    });
    s.addEventListener('pointerleave', () => { cruzV.setAttribute('visibility', 'hidden'); cruzH.setAttribute('visibility', 'hidden'); });
    s.addEventListener('click', (ev) => {
      const t = herramienta(estado.herramienta);
      if (!t) {
        const id = ev.target?.closest?.('[data-id]')?.getAttribute('data-id') ?? null;
        estado.seleccion = id; pintarGrafico(); pintarLista();
        if (id) zonaLista.querySelector(`[data-lista="${id}"]`)?.scrollIntoView({ block: 'nearest' });
        return;
      }
      const { p } = punto(ev);
      estado.pendientes.push(p);
      if (estado.pendientes.length >= t.puntos) {
        if (dibujos().length >= MAX_DIBUJOS_SERIE) { estado.pendientes = []; instruccion.textContent = `Máximo ${MAX_DIBUJOS_SERIE} líneas por serie.`; return; }
        const nuevo = nuevoDibujo(t.id, estado.pendientes, `d${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`);
        if (t.id === 'texto') nuevo.texto = 'Nota';
        estado.pendientes = [];
        cambiarDibujos((l) => [...l, nuevo], `${t.nombre} guardada`);
        estado.seleccion = nuevo.id;
        pintarHerramientas(); pintarGrafico(); pintarLista();
      } else { pintarHerramientas(); pintarGrafico(); }
    });
  }
  function repintarCapa(capa, provisional) {
    for (const n of [...capa.querySelectorAll('.ml__provisional')]) n.remove();
    capa.append(dibujar(provisional, false, true));
  }

  /** Extremos de una recta p1–p2 recortada/extendida al dominio visible. */
  function tramoRecta(p1, p2, extender) {
    const { d } = geo;
    if (p1.fecha === p2.fecha) return [[ms(p1.fecha), p1.valor], [ms(p2.fecha), p2.valor]];
    const [a, b] = ms(p1.fecha) <= ms(p2.fecha) ? [p1, p2] : [p2, p1];
    const ini = extender === 'ambos' ? d.t0 - (d.t1 - d.t0) : ms(a.fecha);
    const fin = extender === 'no' ? ms(b.fecha) : d.t1 + (d.t1 - d.t0);
    return [[ini, valorEnRecta(a, b, iso(ini))], [fin, valorEnRecta(a, b, iso(fin))]];
  }

  function dibujar(dib, seleccionada, provisional = false) {
    const { x, y, W, H, M, d, f, dec } = geo;
    const g = svg('g', { class: `ml__dib ml-c-${dib.color} ml-e-${dib.estilo}${seleccionada ? ' is-sel' : ''}${provisional ? ' ml__provisional' : ''}`, 'data-id': provisional ? null : dib.id });
    const sw = dib.grosor + (seleccionada ? 1 : 0);
    const linea = (x1, y1, x2, y2, extra = {}) => {
      g.append(svg('line', { x1, y1, x2, y2, class: 'ml__trazo', 'stroke-width': sw, ...extra }));
      if (!provisional) g.append(svg('line', { x1, y1, x2, y2, class: 'ml__toque' })); // zona de clic más ancha
    };
    const etiqueta = (px, py, t, ancla = 'start') => { if (dib.etiquetas) g.append(texto(px, py, t, 'ml__etiqueta', ancla)); };
    const [p1, p2, p3] = dib.puntos;
    const xMax = W - M.d - 4;
    switch (dib.tipo) {
      case 'tendencia': {
        const [[ta, va], [tb, vb]] = tramoRecta(p1, p2, dib.extender);
        linea(x(ta), y(va), x(tb), y(vb));
        etiqueta(x(ms(p2.fecha)) + 4, y(p2.valor) - 6, `${numero(p2.valor, dec, dec)}${dib.texto ? ` · ${dib.texto}` : ''}`);
        break;
      }
      case 'canal': {
        const c = canalParalelo(p1, p2, p3) ?? { desplazamiento: 0 };
        const [[ta, va], [tb, vb]] = tramoRecta(p1, p2, dib.extender);
        g.append(svg('polygon', { points: `${x(ta)},${y(va)} ${x(tb)},${y(vb)} ${x(tb)},${y(vb + c.desplazamiento)} ${x(ta)},${y(va + c.desplazamiento)}`, class: 'ml__relleno' }));
        linea(x(ta), y(va), x(tb), y(vb));
        linea(x(ta), y(va + c.desplazamiento), x(tb), y(vb + c.desplazamiento));
        etiqueta(x(ms(p2.fecha)) + 4, y(p2.valor) - 6, `Anchura ${numero(Math.abs(c.desplazamiento), dec, dec)}${dib.texto ? ` · ${dib.texto}` : ''}`);
        break;
      }
      case 'horizontal':
        linea(M.i, y(p1.valor), xMax, y(p1.valor));
        etiqueta(xMax, y(p1.valor) - 5, `${dib.texto ? `${dib.texto} · ` : ''}${numero(p1.valor, dec, dec)}`, 'end');
        break;
      case 'vertical':
        linea(x(ms(p1.fecha)), M.a, x(ms(p1.fecha)), H - M.b);
        etiqueta(x(ms(p1.fecha)) + 4, M.a + 12, `${fechaEs(p1.fecha)}${dib.texto ? ` · ${dib.texto}` : ''}`);
        break;
      case 'rectangulo': {
        const xa = x(Math.min(ms(p1.fecha), ms(p2.fecha))); const xb = x(Math.max(ms(p1.fecha), ms(p2.fecha)));
        const ya = y(Math.max(p1.valor, p2.valor)); const yb = y(Math.min(p1.valor, p2.valor));
        g.append(svg('rect', { x: xa, y: ya, width: Math.max(1, xb - xa), height: Math.max(1, yb - ya), class: 'ml__relleno ml__trazo', 'stroke-width': sw }));
        etiqueta(xa + 4, ya - 5, `${numero(Math.min(p1.valor, p2.valor), dec, dec)} – ${numero(Math.max(p1.valor, p2.valor), dec, dec)}${dib.texto ? ` · ${dib.texto}` : ''}`);
        break;
      }
      case 'fibonacci': {
        const xa = x(Math.min(ms(p1.fecha), ms(p2.fecha)));
        const xb = dib.extender === 'no' ? x(Math.max(ms(p1.fecha), ms(p2.fecha))) : xMax;
        g.append(svg('line', { x1: x(ms(p1.fecha)), y1: y(p1.valor), x2: x(ms(p2.fecha)), y2: y(p2.valor), class: 'ml__trazo ml__guia' }));
        // Si los niveles quedan muy juntos (movimiento pequeño o mucho zoom), se escriben solo los que caben.
        let ultimaY = -Infinity;
        for (const n of [...nivelesFibonacci(p1.valor, p2.valor)].sort((a, b) => y(a.valor) - y(b.valor))) {
          linea(xa, y(n.valor), Math.max(xb, xa + 40), y(n.valor), { 'stroke-width': n.ratio === 0.618 || n.ratio === 0.5 ? sw : Math.max(1, sw - 1) });
          if (y(n.valor) - ultimaY >= 12) { etiqueta(xa + 2, y(n.valor) - 3, `${numero(n.ratio * 100, 1, 1)} % · ${numero(n.valor, dec, dec)}`); ultimaY = y(n.valor); }
        }
        if (dib.texto) etiqueta(xa + 2, y(Math.max(p1.valor, p2.valor)) - 16, dib.texto);
        break;
      }
      case 'medir': {
        const m = medir(p1, p2, f.puntos.map((p) => p[0]));
        g.append(svg('line', { x1: x(ms(p1.fecha)), y1: y(p1.valor), x2: x(ms(p2.fecha)), y2: y(p2.valor), class: 'ml__trazo', 'stroke-width': sw, 'marker-end': 'url(#ml-flecha)' }));
        if (!provisional) g.append(svg('line', { x1: x(ms(p1.fecha)), y1: y(p1.valor), x2: x(ms(p2.fecha)), y2: y(p2.valor), class: 'ml__toque' }));
        const t = `${sig(m.cambio, dec)}${m.pct !== null ? ` (${pct(m.pct)})` : ''} · ${Math.round(Math.abs(m.dias))} días · ${m.barras} datos`;
        const xm = (x(ms(p1.fecha)) + x(ms(p2.fecha))) / 2; const ym = (y(p1.valor) + y(p2.valor)) / 2;
        g.append(texto(xm, ym - 8, `${t}${dib.texto ? ` · ${dib.texto}` : ''}`, 'ml__etiqueta ml__etiqueta--fuerte', 'middle'));
        break;
      }
      case 'texto': {
        g.append(svg('circle', { cx: x(ms(p1.fecha)), cy: y(p1.valor), r: 3, class: 'ml__punto' }));
        const t = texto(x(ms(p1.fecha)) + 6, y(p1.valor) - 6, dib.texto || 'Nota', 'ml__nota'); g.append(t);
        if (!provisional) g.append(svg('circle', { cx: x(ms(p1.fecha)), cy: y(p1.valor), r: 10, class: 'ml__toque' }));
        break;
      }
      default: break;
    }
    if (seleccionada) for (const p of dib.puntos) g.append(svg('circle', { cx: x(ms(p.fecha)), cy: y(p.valor), r: 4, class: 'ml__asa' }));
    return g;
  }

  // ---------- Lista de líneas (editar opciones) ----------
  function resumen(dib, dec) {
    const v = (p) => numero(p.valor, dec, dec);
    if (dib.tipo === 'horizontal') return `en ${v(dib.puntos[0])}`;
    if (dib.tipo === 'vertical') return `el ${fechaEs(dib.puntos[0].fecha)}`;
    if (dib.tipo === 'texto') return `«${dib.texto || 'Nota'}» el ${fechaEs(dib.puntos[0].fecha)}`;
    return dib.puntos.map((p) => `${fechaEs(p.fecha)}: ${v(p)}`).join(' → ');
  }
  function editar(id, cambios, mensaje = 'Cambio guardado') {
    cambiarDibujos((l) => l.map((dd) => (dd.id === id ? { ...dd, ...cambios } : dd)), mensaje);
    pintarGrafico(); pintarLista();
  }
  function pintarLista() {
    const f = fuenteActual(); vaciar(zonaLista);
    if (!f) return;
    const dec = decimales(f);
    const lista = dibujos();
    zonaLista.append(h('h4', {}, `Tus líneas en «${f.nombre}» · ${lista.length}`));
    if (!lista.length) { zonaLista.append(h('p', { class: 'vacio' }, 'Aún no has dibujado nada en esta serie. Elige una herramienta de arriba y haz clic en el gráfico.')); return; }
    zonaLista.append(h('details', { class: 'ml__ayuda-opciones' }, h('summary', {}, '¿Qué es cada opción? (color, grosor, estilo, extender…)'),
      h('dl', { class: 'guia__dl' }, Object.entries({ Color: OPCIONES_AYUDA.color, Grosor: OPCIONES_AYUDA.grosor, Estilo: OPCIONES_AYUDA.estilo, Extender: OPCIONES_AYUDA.extender, 'Mostrar valores': OPCIONES_AYUDA.etiquetas, 'Texto o nombre': OPCIONES_AYUDA.texto, Ocultar: OPCIONES_AYUDA.oculto }).flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)])),
      h('ul', { class: 'avisos' }, [...ESTILOS, ...EXTENSIONES].map((o) => h('li', {}, h('strong', {}, `${o.nombre}: `), o.ayuda)))));
    for (const dib of lista) {
      const t = herramienta(dib.tipo);
      const idp = `ml-${dib.id}`;
      const sel = (campo, opciones, etiqueta, ayuda) => h('div', { class: 'campo campo--linea' },
        h('label', { for: `${idp}-${campo}`, title: ayuda }, etiqueta),
        h('select', { id: `${idp}-${campo}`, title: ayuda, onchange: (e) => editar(dib.id, { [campo]: campo === 'grosor' ? Number(e.target.value) : e.target.value }) },
          opciones.map((o) => h('option', { value: o.valor, selected: String(o.valor) === String(dib[campo]) }, o.nombre))));
      const coordenadas = dib.puntos.map((p, k) => h('div', { class: 'ml__coord' },
        h('span', {}, dib.puntos.length > 1 ? `Punto ${k + 1}` : 'Punto'),
        h('input', { type: 'date', value: p.fecha, 'aria-label': `Fecha del punto ${k + 1}`, onchange: (e) => { if (!e.target.value) return; const pts = dib.puntos.map((q, j) => (j === k ? { ...q, fecha: e.target.value } : q)); editar(dib.id, { puntos: pts }); } }),
        h('input', { type: 'number', step: 'any', value: String(Number(p.valor.toFixed(6))), 'aria-label': `Valor del punto ${k + 1}`, class: 'num', onchange: (e) => { const v = Number(e.target.value); if (!Number.isFinite(v)) return; const pts = dib.puntos.map((q, j) => (j === k ? { ...q, valor: v } : q)); editar(dib.id, { puntos: pts }); } })));
      zonaLista.append(h('details', { class: `ml__item${dib.id === estado.seleccion ? ' is-sel' : ''}`, 'data-lista': dib.id, open: dib.id === estado.seleccion },
        h('summary', {}, h('span', { class: `ml__muestra ml-c-${dib.color}`, 'aria-hidden': 'true' }), ` ${t.icono} ${t.nombre}${dib.texto && dib.tipo !== 'texto' ? ` «${dib.texto}»` : ''} · `, h('small', {}, resumen(dib, dec)), dib.oculto ? h('small', {}, ' (oculta)') : null),
        h('p', { class: 'campo__ayuda' }, t.ayuda),
        h('div', { class: 'ml__opciones' },
          sel('color', COLORES, 'Color', OPCIONES_AYUDA.color),
          sel('grosor', [1, 2, 3, 4].map((n) => ({ valor: n, nombre: String(n) })), 'Grosor', OPCIONES_AYUDA.grosor),
          sel('estilo', ESTILOS, 'Estilo', OPCIONES_AYUDA.estilo),
          t.lineal || dib.tipo === 'fibonacci' ? sel('extender', dib.tipo === 'fibonacci' ? EXTENSIONES.slice(0, 2) : EXTENSIONES, 'Extender', OPCIONES_AYUDA.extender) : null,
          h('label', { class: 'ml__casilla', title: OPCIONES_AYUDA.etiquetas }, h('input', { type: 'checkbox', checked: dib.etiquetas, onchange: (e) => editar(dib.id, { etiquetas: e.target.checked }) }), ' Mostrar valores'),
          h('label', { class: 'ml__casilla', title: OPCIONES_AYUDA.oculto }, h('input', { type: 'checkbox', checked: dib.oculto, onchange: (e) => editar(dib.id, { oculto: e.target.checked }) }), ' Ocultar'),
          h('div', { class: 'campo campo--linea' }, h('label', { for: `${idp}-texto`, title: OPCIONES_AYUDA.texto }, dib.tipo === 'texto' ? 'Texto' : 'Nombre o nota'),
            h('input', { type: 'text', id: `${idp}-texto`, maxlength: 120, value: dib.texto, placeholder: dib.tipo === 'horizontal' ? 'p. ej. soporte' : '', onchange: (e) => editar(dib.id, { texto: e.target.value.slice(0, 120) }) }))),
        h('div', { class: 'ml__coords' }, h('small', { class: 'campo__ayuda' }, 'Ajuste fino: cambia la fecha o el valor de cada punto.'), coordenadas),
        h('p', { class: 'estr__acciones' },
          h('button', { type: 'button', class: 'button button--mini', onclick: () => { estado.seleccion = dib.id === estado.seleccion ? null : dib.id; pintarGrafico(); pintarLista(); } }, dib.id === estado.seleccion ? 'Quitar selección' : 'Resaltar en el gráfico'),
          h('button', { type: 'button', class: 'button button--mini', onclick: () => { cambiarDibujos((l) => l.filter((x) => x.id !== dib.id), `${t.nombre} borrada`); estado.seleccion = null; pintarHerramientas(); pintarGrafico(); pintarLista(); } }, '🗑 Borrar esta línea'))));
    }
  }

  // ---------- Copia de seguridad ----------
  function pintarCopia() {
    const archivo = h('input', { type: 'file', id: 'ml-importar', accept: '.json,application/json' });
    const msg = h('span', { class: 'campo__ayuda', 'aria-live': 'polite' });
    archivo.addEventListener('change', async () => {
      const f = archivo.files?.[0]; archivo.value = ''; if (!f) return;
      try {
        if (f.size > MAX_BYTES_CSV) throw new Error('El archivo supera 5 MB.');
        let json; try { json = JSON.parse(await f.text()); } catch { throw new Error('No es un JSON válido: ¿es una copia de «Mis líneas»?'); }
        const antes = Object.values(almacen.dibujos).flat().length;
        almacen = fusionarAlmacen(almacen, json);
        const despues = Object.values(almacen.dibujos).flat().length;
        guardar(`Copia importada: ${despues - antes} líneas nuevas${almacen.descartados ? `, ${almacen.descartados} descartadas por no ser válidas` : ''}`);
        if (!fuenteActual()) estado.fuente = opcionesFuente()[0]?.clave ?? null;
        pintarTodo();
      } catch (e) { vaciar(msg).append(h('span', { class: 'error' }, e.message)); }
    });
    const total = Object.values(almacen.dibujos).flat().length;
    vaciar(zonaCopia).append(
      h('h4', {}, '💾 Dónde se guardan y cómo no perderlas'),
      h('ul', { class: 'avisos' },
        h('li', {}, 'Cada cambio se guarda solo, en este navegador y en este ordenador. Si cierras la web y vuelves, siguen ahí.'),
        h('li', {}, 'Se pierden si borras los datos de navegación, si usas el modo incógnito o si entras desde otro ordenador o navegador. Para eso está la copia: «Exportar copia» descarga un archivo con todas tus líneas (y las series que subiste); «Importar copia» las recupera.'),
        h('li', {}, 'Nada se envía a ningún sitio: ni las líneas ni los CSV.')),
      h('p', { class: 'estr__acciones' },
        h('button', { type: 'button', class: 'button button--mini', disabled: !total && !Object.keys(almacen.subidas).length, onclick: () => descargar(exportarAlmacen(almacen), `mis-lineas-${new Date().toISOString().slice(0, 10)}.json`) }, `⬇ Exportar copia (${total} ${total === 1 ? 'línea' : 'líneas'})`),
        h('span', { class: 'campo campo--linea' }, h('label', { for: 'ml-importar' }, '⬆ Importar copia (.json)'), archivo), msg),
      estadoGuardado);
  }
  function descargar(textoArchivo, nombre) {
    const url = URL.createObjectURL(new Blob([textoArchivo], { type: 'application/json;charset=utf-8' }));
    const a = h('a', { href: url, download: nombre }); document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function pintarTodo() { pintarFuente(); pintarHerramientas(); pintarGrafico(); pintarLista(); pintarCopia(); }

  vaciar(raiz).append(
    h('p', {}, 'Aquí dibujas tus líneas sobre una serie y ', h('strong', {}, 'se quedan guardadas'), ' aunque cierres la web. Funciona con las series oficiales que ya tiene la plataforma (bonos, tipos, divisas) o con un CSV tuyo (por ejemplo, los cierres de un índice o de una acción).'),
    zonaFuente, zonaHerr, instruccion, marco, lectura, zonaLista, zonaCopia);
  pintarTodo();

  // Repintar al cambiar el ancho (pantalla grande, móvil…) y cancelar con Esc.
  let ancho = 0;
  const obs = new ResizeObserver((e) => { const w = Math.round(e[0].contentRect.width); if (Math.abs(w - ancho) > 24) { ancho = w; pintarGrafico(); } });
  obs.observe(marco);
  raiz.addEventListener('keydown', (e) => { if (e.key === 'Escape' && (estado.herramienta || estado.pendientes.length)) { e.preventDefault(); e.stopPropagation(); estado.pendientes = []; elegir(null); } });
  return { destruir: () => obs.disconnect() };
}
