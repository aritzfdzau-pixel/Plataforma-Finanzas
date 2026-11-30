// Zona de Divisas: portada a todo el ancho (D-049) y panel completo.
// "tiempo real (indicativo)" = widgets de TradingView (componente aislado).
// "referencia BCE" = datos/tipos-bce.json, generado por la tarea programada diaria.
import { h, vaciar } from './dom.js';
import { formatear, leerNumero } from '../lib/formato.js';
import { convertirConReferencia } from '../../../operativa/lib/finanzas.js';
import {
  DIVISAS_PANEL, CINTA_PORTADA, GRAFICA_PORTADA, MAJORS, AVISO_CNY_CNH, decimalesTipo, tipoBce, fechaEs, enlaceForward, enlaceConversion,
} from '../lib/divisas.js';
import { iframeWidget, configTickers, configCotizaciones, configCalendario, configGrafico, simbolo } from '../componentes/tradingview.js';

let promesaBce = null;
/** Carga (una vez) los tipos de referencia del BCE. Devuelve null si no están publicados. */
export function cargarTiposBce() {
  promesaBce ??= fetch('../datos/tipos-bce.json')
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null);
  return promesaBce;
}

const tema = () => (document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark');
const PARES_EURO = DIVISAS_PANEL.map((d) => `EUR${d.codigo}`);

function variacion(v) {
  if (!Number.isFinite(v)) return h('span', { class: 'num tc__var' }, '—');
  if (v === 0) return h('span', { class: 'num tc__var' }, formatear(0, 'pct:2'));
  return h('span', { class: `num tc__var ${v > 0 ? 'var-up' : 'var-down'}` },
    h('span', { class: 'visually-hidden' }, v > 0 ? 'sube ' : 'baja '), formatear(Math.abs(v), 'pct:2'));
}

const tipoTexto = (t) => formatear(t.tipo, `num:${decimalesTipo(t.divisa)}`);
const chip = (texto) => h('span', { class: 'chip' }, texto);

/**
 * Portada de Divisas, a todo el ancho (D-049):
 *  - cinta de cotizaciones contra el euro y gráfica del par elegido (TradingView, tiempo real indicativo);
 *  - tabla de referencias BCE con la variación diaria y conversor rápido (P-008);
 *  - accesos a las operaciones de FX y al panel completo (majors y calendario).
 */
export async function pintarCabeceraDivisas(cuerpo, abrirPanel) {
  const estado = { par: GRAFICA_PORTADA[0] };
  const cinta = h('div', { class: 'tv-marco tv-marco--tickers' });
  const grafica = h('div', { class: 'tv-marco tv-marco--grafico-fx' });
  const chips = h('div', { class: 'divisas__pares', role: 'group', 'aria-label': 'Par de la gráfica' });
  const pintarWidgets = () => {
    vaciar(cinta).append(iframeWidget('tickers', configTickers(CINTA_PORTADA.map((c) => `EUR${c}`), tema()),
      `Cotizaciones contra el euro: ${CINTA_PORTADA.join(', ')} (TradingView)`));
    vaciar(grafica).append(iframeWidget('symbol-overview', configGrafico(simbolo(`EUR${estado.par}`), `EUR/${estado.par}`, tema()),
      `Gráfica EUR/${estado.par} (TradingView)`));
    vaciar(chips).append(...GRAFICA_PORTADA.map((c) => h('button', {
      type: 'button', class: 'button button--mini', 'aria-pressed': String(c === estado.par),
      onclick: () => { estado.par = c; pintarWidgets(); },
    }, `EUR/${c}`)));
  };
  pintarWidgets();
  alCambiarTema(pintarWidgets);

  const ref = h('div', { class: 'divisas__ref' }, h('p', { class: 'vacio' }, 'Cargando referencia BCE…'));
  const ir = (hash) => { location.hash = hash; };
  vaciar(cuerpo).append(
    cinta,
    h('div', { class: 'divisas__frontal' },
      h('div', { class: 'divisas__grafica' },
        h('p', { class: 'mercados__subtitulo' }, 'Gráfica', ' ', chip('tiempo real (indicativo)')), chips, grafica),
      ref),
    h('div', { class: 'divisas__acciones' },
      h('button', { type: 'button', class: 'button', onclick: () => ir('#op=fx-conversion-bce') }, 'Conversión con tipo BCE'),
      h('button', { type: 'button', class: 'button', onclick: () => ir('#op=fx-forward') }, 'Seguro de cambio (forward)'),
      h('button', { type: 'button', class: 'button', onclick: () => ir('#op=escenario-tipo-cambio') }, 'Escenario de tipo de cambio'),
      h('button', { type: 'button', class: 'button', onclick: abrirPanel }, 'Panel completo: majors y calendario')));

  const datos = await cargarTiposBce();
  vaciar(ref);
  ref.append(h('p', { class: 'mercados__subtitulo' }, 'Tipos del día', ' ', chip('referencia BCE')));
  if (!datos) { ref.append(h('p', { class: 'vacio' }, 'Referencia BCE no disponible (se publica cada día hábil hacia las 16:00 CET).')); return; }
  const filas = DIVISAS_PANEL.map((d) => [tipoBce(datos, d.codigo), d]).filter(([t]) => t);
  ref.append(
    h('p', { class: 'campo__ayuda' }, `Publicados el ${fechaEs(datos.fecha)}; variación frente al ${fechaEs(datos.fechaAnterior)}. Divisa por 1 EUR.`),
    h('div', { class: 'tabla-scroll' }, h('table', { class: 'tabla-num divisas__tabla' },
      h('caption', { class: 'visually-hidden' }, 'Tipos de referencia del BCE'),
      h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Par'), h('th', { scope: 'col' }, 'Tipo'), h('th', { scope: 'col' }, 'Variación'))),
      h('tbody', {}, filas.map(([t, d]) => h('tr', {},
        h('th', { scope: 'row', title: d.nombre }, `EUR/${t.divisa}`),
        h('td', { class: 'num' }, tipoTexto(t)),
        h('td', { class: 'num' }, variacion(t.variacion))))))),
    conversorRapido(datos, filas.map(([t]) => t)));
}

/** Conversor rápido con el tipo de referencia del BCE (P-008, redondeo al céntimo / al yen). */
function conversorRapido(datos, tipos) {
  const importe = h('input', { id: 'fx-rapido-importe', type: 'text', inputmode: 'decimal', autocomplete: 'off', value: '1.000' });
  const divisa = h('select', { id: 'fx-rapido-divisa' }, tipos.map((t) => h('option', { value: t.divisa }, t.divisa)));
  const sentido = h('select', { id: 'fx-rapido-sentido' },
    h('option', { value: 'EUR->DIV' }, 'EUR → divisa'), h('option', { value: 'DIV->EUR' }, 'divisa → EUR'));
  const resultado = h('p', { class: 'divisas__resultado', 'aria-live': 'polite' });
  const calcular = () => {
    const t = tipoBce(datos, divisa.value);
    const n = leerNumero(importe.value);
    if (!t || !Number.isFinite(n)) { resultado.textContent = 'Introduce un importe válido.'; return; }
    const dec = sentido.value === 'EUR->DIV' ? (divisa.value === 'JPY' ? 0 : 2) : 2;
    const r = convertirConReferencia(n, t.tipo, sentido.value, dec);
    resultado.textContent = sentido.value === 'EUR->DIV'
      ? `${formatear(n, 'num:2')} EUR = ${formatear(r, `num:${dec}`)} ${divisa.value}`
      : `${formatear(n, 'num:2')} ${divisa.value} = ${formatear(r, 'num:2')} EUR`;
  };
  for (const c of [importe, divisa, sentido]) c.addEventListener(c === importe ? 'input' : 'change', calcular);
  calcular();
  return h('div', { class: 'divisas__conversor' },
    h('p', { class: 'mercados__subtitulo' }, 'Conversor rápido'),
    h('div', { class: 'divisas__conversor-campos' },
      h('label', { class: 'visually-hidden', for: importe.id }, 'Importe'), importe,
      h('label', { class: 'visually-hidden', for: divisa.id }, 'Divisa'), divisa,
      h('label', { class: 'visually-hidden', for: sentido.id }, 'Sentido'), sentido),
    resultado,
    h('small', { class: 'campo__ayuda' }, 'Con el tipo de referencia del BCE, solo informativo: los bancos aplican su propio cambio con margen.'));
}

/** Panel completo (dentro de un <dialog>). */
export async function pintarPanelDivisas(dialogo, cerrar) {
  const contenido = dialogo.querySelector('.panel__contenido');
  const pestanas = [
    { id: 'euro', titulo: 'Contra el euro', grupo: 'Contra el euro', pares: PARES_EURO },
    { id: 'majors', titulo: 'Majors (contra el dólar)', grupo: 'Majors', pares: [...MAJORS] },
  ];
  const lista = h('div', { class: 'pestanas', role: 'tablist', 'aria-label': 'Cotizaciones' });
  const paneles = h('div', {});
  const pintarPestana = (activa) => {
    vaciar(lista); vaciar(paneles);
    for (const p of pestanas) {
      const sel = p.id === activa;
      lista.append(h('button', {
        type: 'button', role: 'tab', id: `tab-${p.id}`, class: 'pestana', 'aria-selected': String(sel),
        'aria-controls': `panel-${p.id}`, tabindex: sel ? '0' : '-1', onclick: () => pintarPestana(p.id),
        onkeydown: (e) => {
          if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
            const otra = pestanas[(pestanas.indexOf(p) + 1) % pestanas.length].id;
            pintarPestana(otra); lista.querySelector(`#tab-${otra}`).focus();
          }
        },
      }, p.titulo));
    }
    const p = pestanas.find((x) => x.id === activa);
    paneles.append(h('div', { role: 'tabpanel', id: `panel-${p.id}`, 'aria-labelledby': `tab-${p.id}` },
      h('p', {}, chip('tiempo real (indicativo)'), h('small', { class: 'campo__ayuda' }, ' Cotización indicativa de TradingView; no es un precio negociable.')),
      h('div', { class: 'tv-marco tv-marco--cotizaciones' },
        iframeWidget('market-quotes', configCotizaciones(p.grupo, p.pares, tema()), `Cotizaciones ${p.titulo} (TradingView)`)),
      h('p', { class: 'aviso aviso--info' }, AVISO_CNY_CNH)));
  };

  const calendario = h('div', { class: 'tv-marco tv-marco--calendario' });
  const pintarCalendario = () => vaciar(calendario).append(
    iframeWidget('events', configCalendario(tema()), 'Calendario económico EUR, USD, GBP y JPY (TradingView)'));

  let activa = 'euro';
  const repintarWidgets = () => {
    activa = lista.querySelector('[aria-selected="true"]')?.id.replace('tab-', '') ?? 'euro';
    pintarPestana(activa); pintarCalendario();
  };

  const bce = h('section', { class: 'panel__seccion', 'aria-labelledby': 'tit-bce' }, h('p', { class: 'vacio' }, 'Cargando…'));
  vaciar(contenido).append(
    h('section', { class: 'panel__seccion' }, lista, paneles),
    bce,
    h('section', { class: 'panel__seccion', 'aria-labelledby': 'tit-cal' },
      h('h3', { class: 'panel__subtitulo', id: 'tit-cal' }, 'Calendario económico (EUR · USD · GBP · JPY)'),
      h('p', {}, chip('tiempo real (indicativo)'), h('small', { class: 'campo__ayuda' }, ' Zona euro (y Alemania, Francia, Italia, España), EE. UU., Reino Unido y Japón. Importancia media y alta.')),
      calendario));
  pintarPestana(activa); pintarCalendario();
  alCambiarTema(() => { if (dialogo.open) repintarWidgets(); });

  pintarTablaBce(bce, await cargarTiposBce(), cerrar);
}

function pintarTablaBce(seccion, datos, cerrar) {
  vaciar(seccion);
  seccion.append(h('h3', { class: 'panel__subtitulo', id: 'tit-bce' }, 'Tipos de referencia del BCE'));
  if (!datos) {
    seccion.append(h('p', { class: 'vacio' }, 'No disponibles todavía: la tarea diaria los publica cada día hábil hacia las 16:00 CET.'));
    return;
  }
  const ir = (hash) => { cerrar(); location.hash = hash; };
  const fila = (t, nombre) => h('tr', {},
    h('th', { scope: 'row' }, `EUR/${t.divisa}`, nombre ? h('small', { class: 'tabla-bce__nombre' }, nombre) : null),
    h('td', { class: 'num' }, tipoTexto(t)),
    h('td', { class: 'num' }, variacion(t.variacion)),
    h('td', { class: 'tabla-bce__acciones' },
      h('button', { type: 'button', class: 'button button--mini', onclick: () => ir(enlaceConversion(t.divisa)) }, 'Convertir'),
      DIVISAS_PANEL.some((d) => d.codigo === t.divisa)
        ? h('button', { type: 'button', class: 'button button--mini', onclick: () => ir(enlaceForward(t.divisa, datos)) }, 'Seguro de cambio')
        : null));
  const cabecera = h('thead', {}, h('tr', {},
    h('th', { scope: 'col' }, 'Par'), h('th', { scope: 'col' }, 'Tipo (divisa por 1 EUR)'),
    h('th', { scope: 'col' }, `Variación vs ${fechaEs(datos.fechaAnterior)}`), h('th', { scope: 'col' }, 'Operaciones')));
  const principales = DIVISAS_PANEL.map((d) => [tipoBce(datos, d.codigo), d.nombre]).filter(([t]) => t);
  const resto = datos.tipos.filter((t) => !DIVISAS_PANEL.some((d) => d.codigo === t.divisa));

  const selector = h('select', { id: 'par-forward' }, DIVISAS_PANEL.map((d) => h('option', { value: d.codigo }, `EUR/${d.codigo}`)));
  seccion.append(
    h('p', {}, chip('referencia BCE'), ` Publicados el ${fechaEs(datos.fecha)}. Solo informativos: los bancos aplican su propio cambio con margen. `,
      h('a', { href: datos.url, target: '_blank', rel: 'noopener noreferrer' }, 'Fuente: BCE')),
    h('div', { class: 'tabla-scroll' }, h('table', { class: 'tabla-num tabla-bce' }, cabecera,
      h('tbody', {}, principales.map(([t, n]) => fila(t, n))))),
    resto.length ? h('details', { class: 'tabla-op' }, h('summary', {}, `Resto de divisas del BCE (${resto.length})`),
      h('div', { class: 'tabla-scroll' }, h('table', { class: 'tabla-num tabla-bce' }, cabecera.cloneNode(true),
        h('tbody', {}, resto.map((t) => fila(t))))))
      : '',
    h('div', { class: 'forward-rapido' },
      h('label', { for: 'par-forward' }, 'Par'), selector,
      h('button', { type: 'button', class: 'button button--acento', onclick: () => ir(enlaceForward(selector.value, datos)) }, 'Calcular seguro de cambio'),
      h('small', { class: 'campo__ayuda' }, 'Abre la operación con el par elegido y el tipo BCE como spot (sustitúyelo por el de mercado). Tendrás que introducir el tipo de interés de la divisa.')));
}

/** Llama a `fn` cada vez que cambia el tema (los widgets se recrean con sus colores). */
function alCambiarTema(fn) {
  new MutationObserver(fn).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
}
