// Componente aislado de TradingView (única excepción documentada a "sin terceros", AGENTS.md §5).
//
// Aislamiento: no se carga NINGÚN script de TradingView en esta web. Cada widget es un
// <iframe> que apunta al dominio de widgets de TradingView, con `sandbox`: el contenido corre
// en su propio origen y no puede leer esta página ni lo que el usuario escribe en ella.
// Este archivo es el único de la web que conoce las direcciones de TradingView (lo comprueba
// tests/estructura.test.js) y la CSP de index.html solo permite ese dominio en frame-src.
//
// La dirección /embed-widget/<tipo>/ es la que generan los scripts oficiales de inserción de
// TradingView (comprobada en la web publicada el 2026-11-24, D-026), pero no es una API
// documentada. Si cambia, los widgets se quedan en blanco y basta con actualizar ORIGEN o RUTA.

export const ORIGEN = 'https://www.tradingview-widget.com';
const RUTA = '/embed-widget/';
// Fase 8: mapa de calor de componentes (stock-heatmap) y gráfica simple de un valor
// (symbol-overview). ⚠️ Pendiente de verificar en la web publicada (D-037).
// D-061: gráfico avanzado (advanced-chart), con velas, temporalidades, herramientas de dibujo e
// indicadores. ⚠️ Pendiente de verificar en la web publicada. Sus dibujos NO se guardan: viven
// dentro del iframe y se pierden al recargar (para guardarlos está «Mis líneas»).
const TIPOS = new Set(['tickers', 'market-quotes', 'events', 'stock-heatmap', 'symbol-overview', 'advanced-chart']);

/** Símbolo de TradingView para un par (proveedor ICE / FX_IDC; comprobado, D-026). */
export const simbolo = (par) => `FX_IDC:${par}`;

/** Dirección del widget: la configuración va en el fragmento (#), que no se envía al servidor.
 *  En tema oscuro el widget pinta su propio fondo oscuro (isTransparent: false): si fuera
 *  transparente, se vería el fondo que pone el navegador detrás del iframe, que puede ser
 *  blanco (D-028). En tema claro sigue transparente sobre el fondo de la página. */
export function urlWidget(tipo, config) {
  if (!TIPOS.has(tipo)) throw new Error(`Widget de TradingView no permitido: ${tipo}`);
  const transparente = config?.colorTheme !== 'dark';
  const conf = { width: '100%', height: '100%', isTransparent: transparente, locale: 'es', ...config };
  return `${ORIGEN}${RUTA}${tipo}/?locale=es#${encodeURIComponent(JSON.stringify(conf))}`;
}

/** Configuraciones de los tres widgets que usa el panel. */
export const configTickers = (pares, tema) => ({
  colorTheme: tema, showSymbolLogo: false,
  symbols: pares.map((p) => ({ proName: simbolo(p), title: `${p.slice(0, 3)}/${p.slice(3)}` })),
});

export const configCotizaciones = (nombreGrupo, pares, tema) => ({
  colorTheme: tema, showSymbolLogo: false,
  symbolsGroups: [{ name: nombreGrupo, symbols: pares.map((p) => ({ name: simbolo(p), displayName: `${p.slice(0, 3)}/${p.slice(3)}` })) }],
});

/**
 * Cotizaciones en grupos con símbolos propios (índices de renta variable).
 * grupos: [{ nombre, simbolos: [{ simbolo, nombre }] }]
 */
export const configGrupos = (grupos, tema) => ({
  colorTheme: tema, showSymbolLogo: false,
  symbolsGroups: grupos.map((g) => ({ name: g.nombre, symbols: g.simbolos.map((x) => ({ name: x.simbolo, displayName: x.nombre })) })),
});

/** Cinta de cotizaciones con símbolos propios: [{ simbolo, nombre }]. */
export const configCinta = (simbolos, tema) => ({
  colorTheme: tema, showSymbolLogo: false,
  symbols: simbolos.map((x) => ({ proName: x.simbolo, title: x.nombre })),
});

/** Mapa de calor de los componentes de un índice (dataSource del widget, p. ej. "SPX500"). */
export const configMapaCalor = (fuente, tema) => ({
  colorTheme: tema, dataSource: fuente, exchanges: [], grouping: 'sector',
  blockSize: 'market_cap_basic', blockColor: 'change', hasTopBar: false, isDataSetEnabled: false,
  isZoomEnabled: true, hasSymbolTooltip: true, isMonoSize: false,
});

/** Gráfica simple de un valor o índice (símbolo de TradingView, p. ej. "BME:SAN"). */
export const configGrafico = (simbolo, nombre, tema) => ({
  colorTheme: tema, symbols: [[nombre, `${simbolo}|12M`]], chartOnly: false, scalePosition: 'right',
  scaleMode: 'Normal', chartType: 'area', dateRanges: ['1m|30', '3m|60', '12m|1D', '60m|1W', 'all|1M'],
});

/** Temporalidades del gráfico avanzado (valor del widget → nombre en pantalla). */
export const INTERVALOS = Object.freeze([
  ['1', '1 minuto'], ['5', '5 minutos'], ['15', '15 minutos'], ['60', '1 hora'], ['240', '4 horas'],
  ['D', '1 día'], ['W', '1 semana'], ['M', '1 mes'],
]);

/**
 * Gráfico avanzado de un símbolo: velas japonesas (style 1), barra lateral de dibujo, rangos de
 * fechas, buscador de símbolos y hora de Madrid. `detalles`: panel derecho con el último precio.
 */
export const configAvanzado = (simbolo, tema, { intervalo = 'D', detalles = false } = {}) => ({
  colorTheme: tema, theme: tema, symbol: simbolo, interval: INTERVALOS.some(([v]) => v === intervalo) ? intervalo : 'D',
  timezone: 'Europe/Madrid', style: '1', locale: 'es', autosize: true,
  allow_symbol_change: true, hide_side_toolbar: false, hide_top_toolbar: false, withdateranges: true,
  details: Boolean(detalles), hotlist: false, calendar: false, save_image: true, studies: [],
});

/**
 * Enlace normal (no iframe) al gráfico del símbolo en la web de TradingView, para los mercados
 * que TradingView no deja ver en gráficos insertados en otras webs (D-071).
 */
export const urlGraficoTradingView = (simbolo) => `https://www.tradingview.com/chart/?symbol=${encodeURIComponent(simbolo)}`;

/** Calendario: zona euro (eu y sus mayores economías), EE. UU., Reino Unido y Japón. */
export const PAISES_CALENDARIO = 'eu,de,fr,it,es,us,gb,jp';
export const configCalendario = (tema) => ({
  colorTheme: tema, importanceFilter: '0,1', countryFilter: PAISES_CALENDARIO,
});

/** Crea el iframe aislado (necesita DOM). */
export function iframeWidget(tipo, config, titulo) {
  const f = document.createElement('iframe');
  f.src = urlWidget(tipo, config);
  f.title = titulo;
  f.className = 'tv-widget';
  f.loading = 'lazy';
  f.referrerPolicy = 'no-referrer';
  // Origen propio de TradingView (allow-same-origin se refiere a SU origen, distinto del nuestro);
  // sin acceso a esta página. Los enlaces del widget se abren en pestaña nueva.
  f.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox');
  return f;
}
