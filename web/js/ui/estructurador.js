// Estructurador de financiación (D-056): interfaz propia en 4 pasos sobre el motor puro
// operativa/lib/estructuracion.js (P-033). Todo es editable: cada supuesto vive en `defaults`
// y aquí solo se pinta. Recálculo en vivo (sin botón «Calcular»). Ningún dato sale del
// navegador: los escenarios se guardan en localStorage y el JSON se exporta/importa en local.
import { h, vaciar, chipCategoria } from './dom.js';
import { leerNumero, numero } from '../lib/formato.js';
import { nombreCategoria } from '../lib/categorias.js';
import { tablaACsv } from '../lib/csv.js';
import { fechaEs } from '../lib/divisas.js';
import { AVISO_ESTUDIO } from '../../../operativa/operaciones/_comun.js';
import { textosDesdeConfig, resultadoOperacion } from '../../../operativa/operaciones/estructurador-financiacion.js';
import { textosSensibilidadDesdeConfig, resultadoSensibilidad } from '../../../operativa/operaciones/sensibilidad-financiacion.js';
import {
  defaults, clonar, normalizarConfig, valoresSerie, copiarATodos, crecerSerie, desplazarSerie,
  PRESETS_EURIBOR, presetEuribor, leerCurva, REJILLA_DSCR, PLAZO_MAXIMO, aniosFinanciacion,
  calcularEstructura, proponerEstructura, tablaCalendario, minus,
  VARIABLES_SENSIBILIDAD, METRICAS_SENSIBILIDAD, RUPTURAS, sensibilidadTornado, tablaSensibilidad, puntoRuptura,
} from '../../../operativa/lib/estructuracion.js';
import { cargarHistoricos } from './historicos.js';
import { importarDatos, plantillaOperacion, plantillaOperacionXlsx } from '../lib/importar-datos.js';
import { MAX_BYTES_EXTRACTO } from '../lib/extracto.js';
import { leerCampos } from '../lib/campos.js';

const CLAVE_GUARDADOS = 'estructurador:escenarios';
// Pasar la configuración entre el estructurador y el análisis de sensibilidad (misma pestaña).
const CLAVE_TRANSFERIR = 'estructurador:transferir';
const OP_ESTRUCTURADOR = 'estructurador-financiacion';
const OP_SENSIBILIDAD = 'sensibilidad-financiacion';
const MAX_BYTES_JSON = 200 * 1024;
const PASOS = ['Empresa', 'Tramos', 'Precio y coberturas', 'Resultado'];
const SEMAFORO = { ok: '🟢', justo: '🟡', incumple: '🔴' };
const TEXTO_SEMAFORO = { ok: 'cumple con holgura', justo: 'cumple justo', incumple: 'incumple' };
const PERFILES = [['lineal', 'Lineal'], ['frances', 'Francés (cuota constante)'], ['bullet', 'Bullet (todo al final)'], ['personalizado', 'Personalizado (% por año)']];

/** Frase sencilla + fórmula de cada término (tooltips ⓘ). */
const GLOSARIO = {
  cfads: ['CFADS: la caja que genera la empresa para pagar la deuda.', 'CFADS = EBITDA − capex − ΔNOF − impuestos'],
  dscr: ['DSCR: cuántas veces cubre la caja el servicio de la deuda del año. Por debajo de 1 no llega.', 'DSCR = CFADS / (intereses + principal sin el bullet)'],
  icr: ['ICR: cuántas veces cubre el EBITDA los intereses.', 'ICR = EBITDA / intereses'],
  dfn: ['DFN/EBITDA: años de EBITDA que harían falta para pagar la deuda neta.', 'DFN/EBITDA = (deuda viva − caja) / EBITDA'],
  bullet: ['Bullet: el tramo se devuelve entero al vencimiento; normalmente se refinancia.', 'Principal = 0 cada año y el 100 % el último'],
  ratchet: ['Margin ratchet: el margen baja si la empresa se desapalanca (y sube si no).', 'Margen del año t = rejilla(ratio al cierre de t − 1)'],
  irs: ['IRS (swap de tipos): la empresa paga un tipo fijo y recibe Euríbor; así fija el coste de la parte cubierta.', 'Coste neto = nocional × (tipo swap − Euríbor)'],
  tir: ['TIR (IRR) del banco: la rentabilidad anual de lo que entrega y lo que cobra.', '−entregado + Σ cobros_t / (1 + TIR)^t = 0'],
  raroc: ['RAROC: beneficio del banco, ajustado por el riesgo, sobre el capital que consume la operación.', 'RAROC = (intereses + comisiones − coste de fondos − PD·LGD·deuda − opex) × (1 − t) / capital'],
  deudaMax: ['Deuda máxima: la menor de dos, la que permite el múltiplo DFN/EBITDA y la que se puede pagar con el DSCR mínimo.', 'mín(múltiplo × EBITDA₀ + caja ; VA(CFADS / DSCR mín) + bullets)'],
};

// ---------------------------------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------------------------------
const leer = (obj, ruta) => ruta.split('.').reduce((o, k) => (o === null || o === undefined ? undefined : o[k]), obj);
function escribir(obj, ruta, v) {
  const ks = ruta.split('.'); const ultima = ks.pop();
  ks.reduce((o, k) => o[k], obj)[ultima] = v;
}
const iguales = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const es = (v, d = 2) => (Number.isFinite(v) ? new Intl.NumberFormat('es-ES', { maximumFractionDigits: d, useGrouping: false }).format(v) : '');
const pct = (v, d = 2) => (Number.isFinite(v) ? `${numero(v * 100, d)} %` : '—');
const veces = (v, d = 2) => (Number.isFinite(v) ? `${numero(v, d)}x` : '—');
const meur = (v, d = 2) => (Number.isFinite(v) ? `${numero(v, d)} M€` : '—');
/** Tamaños dinámicos por CSSOM (la CSP no admite atributos style en línea). */
const anchura = (el, prop, pctValor) => { el.style.setProperty(prop, `${Math.max(0, pctValor).toFixed(2)}%`); return el; };
const sem = (s) => (s ? `${SEMAFORO[s]} ` : '');

/** ⓘ con frase sencilla y fórmula (sin JavaScript: <details>). */
function info(clave) {
  const [frase, formula] = GLOSARIO[clave];
  return h('details', { class: 'estr__info' },
    h('summary', { 'aria-label': `Qué es: ${frase.split(':')[0]}`, title: frase }, 'ⓘ'),
    h('span', { class: 'estr__info-texto' }, frase, h('code', {}, formula)));
}

function leerGuardados() {
  try { const t = localStorage.getItem(CLAVE_GUARDADOS); const o = t ? JSON.parse(t) : {}; return o && typeof o === 'object' ? o : {}; } catch { return {}; }
}
function escribirGuardados(o) {
  try { localStorage.setItem(CLAVE_GUARDADOS, JSON.stringify(o)); return true; } catch { return false; }
}

// ---------------------------------------------------------------------------------------------
// Interfaz
// ---------------------------------------------------------------------------------------------
/**
 * @param {HTMLElement} contenedor
 * @param {object} op  definición de la operación (estructurador-financiacion)
 * @param {object} ayudas  { prefijo, seccionInforme, descargarTexto } de operativa.js
 */
export function pintarEstructurador(contenedor, op, { prefijo = 'campo', seccionInforme, descargarTexto, modo = 'estructurador', bloqueTrasladar }) {
  // modo 'sensibilidad' (D-058): solo los datos de la financiación y el análisis de sensibilidad.
  const soloSens = modo === 'sensibilidad';
  const pre = `${prefijo}-estr`;
  let cfg = clonar(defaults);
  const recibida = (() => { try { const t = sessionStorage.getItem(CLAVE_TRANSFERIR); sessionStorage.removeItem(CLAVE_TRANSFERIR); return t ? normalizarConfig(JSON.parse(t)) : null; } catch { return null; } })();
  if (recibida) cfg = recibida; // sin almacenamiento o JSON dañado: se queda el ejemplo
  const abiertos = [true, false, false]; // bloques de datos desplegados en el modo sensibilidad
  let paso = 0;
  let res = null;
  let mensajePropuesta = '';
  let euriborDatos = null; // { etiquetaPlazo: { valor, fecha } } de Históricos
  let todoAqui = false;
  let comparar = ['__actual', ''];
  const zonaSens = h('section', { class: 'estr__sens', 'aria-label': 'Análisis de sensibilidad', 'aria-live': 'polite' });
  let temporizadorSens = null;

  const raiz = h('div', { class: 'estr' });
  const zonaAlerta = h('div', { class: 'estr__alerta-zona', 'aria-live': 'polite' });
  const zonaKpis = h('div', { class: 'estr__kpis' });
  const zonaPaso = h('div', { class: 'estr__paso' });
  const zonaDetalle = h('section', { class: 'estr__detalle', 'aria-label': 'Calendario y gráficas' });
  const zonaEscenario = h('div', { class: 'estr__escenarios' });
  const zonaProgreso = h('ol', { class: 'estr__progreso' });
  const zonaGuardar = h('details', { class: 'estr__guardar' });
  let vivo = null; // salida en vivo del paso actual

  const nAnios = () => Math.max(Number(cfg.empresa.anios) || 1, aniosFinanciacion(cfg));

  const recalcular = () => {
    try { res = calcularEstructura(cfg); } catch (e) { res = { error: e.message }; }
  };
  /** Un dato ha cambiado: se recalcula y se repintan las salidas (los campos no, para no perder el foco). */
  const cambio = () => { mensajePropuesta = ''; recalcular(); pintarSalidas(); };
  /** Cambio estructural (tramos, modos, cargar, restablecer): se repinta todo. */
  const repintar = () => { recalcular(); pintarTodo(); };

  // ---------- Controles ----------
  /**
   * Deslizador + número + ↺ + punto de «cambiado». `tipo`: 'pct' (se muestra en %), 'num', 'x', 'entero'.
   */
  function control(ruta, { etiqueta, tipo = 'num', min = 0, max = 100, paso: pasoR, dec, infoClave, unidad, ayuda, defecto } = {}) {
    const escala = tipo === 'pct' ? 100 : 1;
    const decimales = dec ?? (tipo === 'entero' ? 0 : tipo === 'pct' ? 2 : 2);
    const id = `${pre}-${ruta.replace(/\./g, '-')}`;
    const porDefecto = defecto !== undefined ? defecto : leer(defaults, ruta);
    const valor = () => Number(leer(cfg, ruta));
    const punto = h('span', { class: 'estr__cambiado', title: 'Cambiado respecto al ejemplo', 'aria-label': 'cambiado' }, '●');
    const rango = h('input', { type: 'range', min, max, step: pasoR ?? (tipo === 'entero' ? 1 : (max - min) / 200), 'aria-label': `${etiqueta} (deslizador)`, tabindex: '-1' });
    const num = h('input', { id, type: 'text', inputmode: 'decimal', class: 'estr__num', autocomplete: 'off' });
    const error = h('small', { class: 'campo__lectura campo__lectura--error', hidden: true }, 'Escribe un número (coma decimal).');
    const pintar = (desde) => {
      const v = valor() * escala;
      if (desde !== 'num') num.value = es(v, decimales + (tipo === 'pct' ? 2 : 0));
      if (desde !== 'rango') rango.value = String(v);
      punto.hidden = porDefecto === undefined || Math.abs(Number(porDefecto) - valor()) < 1e-12;
    };
    const fijar = (v) => escribir(cfg, ruta, tipo === 'entero' ? Math.round(v) : v);
    rango.addEventListener('input', () => { fijar(Number(rango.value) / escala); pintar('rango'); cambio(); });
    num.addEventListener('input', () => {
      const n = leerNumero(num.value.replace(/%/g, '').replace(/x$/i, ''));
      error.hidden = Number.isFinite(n);
      if (!Number.isFinite(n)) return;
      fijar(n / escala); pintar('num'); cambio();
    });
    num.addEventListener('blur', () => pintar());
    const reset = h('button', { type: 'button', class: 'estr__reset', title: 'Volver al valor del ejemplo', 'aria-label': `Restablecer ${etiqueta}`,
      onclick: () => { if (porDefecto === undefined) return; fijar(Number(porDefecto)); error.hidden = true; pintar(); cambio(); } }, '↺');
    pintar();
    return h('div', { class: 'estr__control' },
      h('label', { for: id }, punto, etiqueta, infoClave ? info(infoClave) : null),
      h('div', { class: 'estr__control-fila' }, rango, num, h('span', { class: 'estr__unidad' }, unidad ?? (tipo === 'pct' ? '%' : tipo === 'x' ? 'x' : '')), porDefecto !== undefined ? reset : null),
      ayuda ? h('small', { class: 'campo__ayuda' }, ayuda) : null, error);
  }

  /** Serie año a año: «Igual todos los años» o «Año a año» con mini tabla y acciones rápidas. */
  function controlSerie(ruta, opciones) {
    const caja = h('div', { class: 'estr__serie' });
    const esPct = opciones.tipo === 'pct';
    const pintar = () => {
      const s = leer(cfg, ruta);
      const n = nAnios();
      const porDefecto = leer(defaults, ruta);
      const cambiadoSerie = porDefecto !== undefined && !iguales({ m: s.modo, v: valoresSerie(s, n) }, { m: porDefecto.modo, v: valoresSerie(porDefecto, n) });
      const modo = (m) => {
        const actual = leer(cfg, ruta);
        if (m === actual.modo) return;
        if (m === 'anual') escribir(cfg, ruta, { ...actual, modo: 'anual', valores: valoresSerie(actual, n) });
        else escribir(cfg, ruta, { ...actual, modo: 'fijo', valor: valoresSerie(actual, n)[0], valores: [] });
        pintar(); cambio();
      };
      const conmutador = h('div', { class: 'estr__conmutador', role: 'group', 'aria-label': `${opciones.etiqueta}: modo` },
        h('button', { type: 'button', class: 'button button--mini', 'aria-pressed': String(s.modo !== 'anual'), onclick: () => modo('fijo') }, 'Igual todos los años'),
        h('button', { type: 'button', class: 'button button--mini', 'aria-pressed': String(s.modo === 'anual'), onclick: () => modo('anual') }, 'Año a año'));
      if (s.modo !== 'anual') {
        vaciar(caja).append(control(`${ruta}.valor`, { ...opciones, defecto: porDefecto?.modo === 'anual' ? undefined : porDefecto?.valor }), conmutador);
        return;
      }
      const escala = esPct ? 100 : 1;
      const valores = valoresSerie(s, n);
      const aplicar = (nueva) => { escribir(cfg, ruta, nueva); pintar(); cambio(); };
      const crecer = h('input', { type: 'text', inputmode: 'decimal', class: 'estr__num estr__num--corto', value: '5', 'aria-label': 'Crecimiento anual en %' });
      const celdas = valores.map((v, k) => {
        const inp = h('input', { type: 'text', inputmode: 'decimal', class: 'estr__num estr__num--celda', value: es(v * escala, esPct ? 4 : 2), 'aria-label': `${opciones.etiqueta}, año ${k + 1}` });
        inp.addEventListener('input', () => {
          const x = leerNumero(inp.value.replace(/%/g, ''));
          inp.classList.toggle('estr__num--error', !Number.isFinite(x));
          if (!Number.isFinite(x)) return;
          const actual = leer(cfg, ruta);
          const vs = valoresSerie(actual, n); vs[k] = x / escala;
          escribir(cfg, ruta, { ...actual, modo: 'anual', valores: vs });
          cambio();
        });
        return h('td', {}, inp);
      });
      vaciar(caja).append(
        h('div', { class: 'estr__serie-cab' },
          h('span', { class: 'estr__control-etiqueta' }, cambiadoSerie ? h('span', { class: 'estr__cambiado', title: 'Cambiado respecto al ejemplo' }, '●') : null,
            `${opciones.etiqueta}${esPct ? ' (%)' : opciones.unidad ? ` (${opciones.unidad})` : ''}`, opciones.infoClave ? info(opciones.infoClave) : null),
          porDefecto !== undefined ? h('button', { type: 'button', class: 'estr__reset', title: 'Volver al ejemplo', 'aria-label': `Restablecer ${opciones.etiqueta}`, onclick: () => aplicar(clonar(porDefecto)) }, '↺') : null),
        conmutador,
        h('div', { class: 'tabla-scroll' }, h('table', { class: 'tabla-num estr__mini' },
          h('thead', {}, h('tr', {}, valores.map((_, k) => h('th', { scope: 'col' }, `Año ${k + 1}`)))),
          h('tbody', {}, h('tr', {}, celdas)))),
        h('div', { class: 'estr__serie-acciones' },
          h('button', { type: 'button', class: 'button button--mini', onclick: () => aplicar(copiarATodos(leer(cfg, ruta), n)) }, 'Copiar el año 1 a todos'),
          h('span', { class: 'estr__crecer' }, 'Crecer', crecer, '% anual',
            h('button', { type: 'button', class: 'button button--mini', onclick: () => {
              const x = leerNumero(crecer.value.replace(/%/g, ''));
              if (Number.isFinite(x)) aplicar(crecerSerie(leer(cfg, ruta), x / 100, n));
            } }, 'Aplicar')),
          h('button', { type: 'button', class: 'button button--mini', onclick: () => aplicar(desplazarSerie(leer(cfg, ruta), esPct ? 0.01 : opciones.salto ?? 1, n)) }, esPct ? '+100 pb' : `+${es(opciones.salto ?? 1)}`),
          h('button', { type: 'button', class: 'button button--mini', onclick: () => aplicar(desplazarSerie(leer(cfg, ruta), esPct ? -0.01 : -(opciones.salto ?? 1), n)) }, esPct ? '−100 pb' : `−${es(opciones.salto ?? 1)}`)));
    };
    pintar();
    return caja;
  }

  const seleccion = (ruta, etiqueta, opciones, { alCambiar, numero: esNumero = false } = {}) => {
    const id = `${pre}-${ruta.replace(/\./g, '-')}`;
    const sel = h('select', { id }, opciones.map(([v, t]) => h('option', { value: String(v), selected: String(leer(cfg, ruta)) === String(v) }, t)));
    sel.addEventListener('change', () => {
      escribir(cfg, ruta, esNumero ? Number(sel.value) : sel.value);
      if (alCambiar) alCambiar(sel.value); else cambio();
    });
    return h('div', { class: 'campo estr__select' }, h('label', { for: id }, etiqueta), sel);
  };
  const casilla = (ruta, etiqueta, alCambiar = repintar) => {
    const id = `${pre}-${ruta.replace(/\./g, '-')}`;
    const c = h('input', { id, type: 'checkbox', checked: Boolean(leer(cfg, ruta)) });
    c.addEventListener('change', () => { escribir(cfg, ruta, c.checked); alCambiar(); });
    return h('div', { class: 'campo campo--casilla' }, h('label', { for: id }, c, etiqueta));
  };
  const grupo = (titulo, ...hijos) => h('fieldset', { class: 'op__grupo estr__grupo' }, h('legend', {}, titulo), ...hijos);

  // ---------- Paso 1: Empresa ----------
  function paso1() {
    vivo = h('div', { class: 'estr__vivo' });
    return [
      grupo('Cuenta de resultados',
        control('empresa.ebitda0', { etiqueta: 'EBITDA año 0 (último cierre)', unidad: 'M€', max: 100, paso: 0.1 }),
        controlSerie('empresa.ebitda', { etiqueta: 'EBITDA de cada año (años 1…n)', unidad: 'M€', max: 100, paso: 0.1, salto: 1,
          ayuda: 'En el escenario Base se usa esta proyección; Pesimista y Optimista la calculan desde el EBITDA año 0.' }),
        controlSerie('empresa.da', { etiqueta: 'Amortizaciones (D&A)', unidad: 'M€', max: 30, paso: 0.1, salto: 0.5 }),
        control('empresa.impuesto', { etiqueta: 'Tipo del impuesto de sociedades', tipo: 'pct', max: 0.5 })),
      grupo('Caja',
        controlSerie('empresa.capex', { etiqueta: 'Capex', unidad: 'M€', max: 30, paso: 0.1, salto: 0.5 }),
        controlSerie('empresa.anof', { etiqueta: 'Variación de circulante (ΔNOF)', unidad: 'M€', min: -10, max: 10, paso: 0.1, salto: 0.5 }),
        controlSerie('empresa.caja', { etiqueta: 'Caja mínima', unidad: 'M€', max: 30, paso: 0.1, salto: 0.5 })),
      grupo('Capacidad de deuda',
        control('empresa.multiploMaximo', { etiqueta: 'Múltiplo máximo DFN/EBITDA para dimensionar', tipo: 'x', max: 8, paso: 0.05, infoClave: 'dfn' }),
        control('empresa.anios', { etiqueta: 'Años de proyección', tipo: 'entero', min: 1, max: PLAZO_MAXIMO, unidad: 'años',
          ayuda: 'Como mínimo se calculan los años hasta el vencimiento del último tramo.' })),
      vivo,
    ];
  }
  function vivoPaso1() {
    const dm = res.deudaMaxima;
    return [
      h('div', { class: 'estr__tarjeta' },
        h('p', { class: 'estr__tarjeta-titulo' }, 'Deuda máxima ', info('deudaMax')),
        h('p', { class: 'estr__tarjeta-valor' }, meur(dm.valor)),
        h('p', { class: 'campo__ayuda' }, `Por múltiplo (${veces(cfg.empresa.multiploMaximo)} × EBITDA año 0 + caja): ${meur(dm.porMultiplo)} · Por DSCR mínimo: ${meur(dm.porDscr)}. Limita ${dm.limita === 'multiplo' ? 'el múltiplo' : 'el DSCR'}.`)),
      h('h5', {}, 'CFADS por año ', info('cfads')),
      h('div', { class: 'tabla-scroll' }, h('table', { class: 'tabla-num estr__mini' },
        h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'M€'), res.anios.map((a) => h('th', { scope: 'col' }, `Año ${a.anio}`)))),
        h('tbody', {}, [['EBITDA', 'ebitda'], ['− Capex', 'capex'], ['− ΔNOF', 'anof'], ['− Impuestos', 'impuestos'], ['= CFADS', 'cfads']].map(([et, k]) =>
          h('tr', { class: k === 'cfads' ? 'estr__fila-total' : null }, h('th', { scope: 'row' }, et), res.anios.map((a) => h('td', {}, numero(a[k], 2)))))))),
    ];
  }

  // ---------- Paso 2: Tramos ----------
  function nuevoTramo(rcf) {
    const usados = new Set(cfg.tramos.map((t) => t.id));
    let id = rcf ? 'RCF' : 'C';
    if (rcf) { let k = 2; while (usados.has(id)) id = `RCF${k++}`; } else { let c = 65; while (usados.has(String.fromCharCode(c))) c++; id = String.fromCharCode(c); }
    cfg.tramos.push(rcf
      ? { id, nombre: id, tipo: 'rcf', importe: 5, plazo: 5, inicio: 0, perfil: 'bullet', porcentajes: [], carencia: 0, margenAdicional: 0, comision: null, dispuesto: 0.3 }
      : { id, nombre: `Tramo ${id}`, tipo: 'termino', importe: 5, plazo: 5, inicio: 0, perfil: 'lineal', porcentajes: [], carencia: 0, margenAdicional: 0.0025, comision: null, dispuesto: 1 });
    repintar();
  }
  function tarjetaTramo(t, k) {
    const ruta = `tramos.${k}`;
    const nombre = h('input', { type: 'text', value: t.nombre, 'aria-label': 'Nombre del tramo', class: 'estr__nombre' });
    nombre.addEventListener('input', () => { t.nombre = nombre.value.trim() || t.id; cambio(); });
    const porcentajes = h('input', { type: 'text', class: 'estr__texto', value: (t.porcentajes ?? []).map((v) => es(v * 100)).join('; '), 'aria-label': `% del importe que se devuelve cada año, ${t.nombre}` });
    porcentajes.addEventListener('input', () => {
      const v = porcentajes.value.split(/[;\s]+/).filter(Boolean).map((x) => leerNumero(x.replace(/%/g, '')) / 100);
      porcentajes.classList.toggle('estr__num--error', v.some((x) => !Number.isFinite(x)));
      if (v.some((x) => !Number.isFinite(x))) return;
      t.porcentajes = v; cambio();
    });
    const rcf = t.tipo === 'rcf';
    const propia = Number.isFinite(t.comision);
    return h('div', { class: `estr__tramo estr__tramo--${k % 3 + 1}` },
      h('div', { class: 'estr__tramo-cab' }, h('span', { class: 'estr__muestra', 'aria-hidden': 'true' }), nombre,
        cfg.tramos.length > 1 ? h('button', { type: 'button', class: 'button button--mini', 'aria-label': `Quitar ${t.nombre}`, onclick: () => { cfg.tramos.splice(k, 1); repintar(); } }, '✕ Quitar') : null),
      seleccion(`${ruta}.tipo`, 'Tipo', [['termino', 'Préstamo a plazo'], ['rcf', 'Línea revolving (RCF)']], { alCambiar: (v) => { if (v === 'rcf') t.perfil = 'bullet'; repintar(); } }),
      control(`${ruta}.importe`, { etiqueta: rcf ? 'Límite' : 'Importe', unidad: 'M€', max: 100, paso: 0.5 }),
      rcf ? control(`${ruta}.dispuesto`, { etiqueta: '% dispuesto (lo no dispuesto paga comisión de disponibilidad)', tipo: 'pct', max: 1 }) : null,
      control(`${ruta}.plazo`, { etiqueta: 'Plazo', tipo: 'entero', min: 1, max: PLAZO_MAXIMO, unidad: 'años' }),
      control(`${ruta}.inicio`, { etiqueta: 'Fecha de inicio (año de disposición)', tipo: 'entero', min: 0, max: 10, unidad: 'año', ayuda: '0 = se dispone al firmar.' }),
      rcf ? null : seleccion(`${ruta}.perfil`, 'Perfil de amortización', PERFILES, { alCambiar: repintar }),
      rcf || t.perfil !== 'personalizado' ? null : h('div', { class: 'campo' }, h('label', {}, '% del importe por año (separados por «;»)'), porcentajes,
        h('small', { class: 'campo__ayuda' }, 'Deben sumar 100 %; lo que falte se devuelve al vencimiento.')),
      rcf || t.perfil === 'bullet' ? null : control(`${ruta}.carencia`, { etiqueta: 'Carencia de principal', tipo: 'entero', min: 0, max: 5, unidad: 'años' }),
      control(`${ruta}.margenAdicional`, { etiqueta: 'Margen adicional sobre la rejilla', tipo: 'pct', min: -0.01, max: 0.03 }),
      h('div', { class: 'campo campo--casilla' }, h('label', {},
        h('input', { type: 'checkbox', checked: propia, onchange: (e) => { t.comision = e.target.checked ? cfg.comisiones.apertura : null; repintar(); } }),
        'Comisión de apertura propia')),
      propia ? control(`${ruta}.comision`, { etiqueta: 'Comisión de apertura del tramo', tipo: 'pct', max: 0.03 }) : null,
      t.perfil === 'bullet' && !rcf ? h('p', { class: 'campo__ayuda' }, '¿Qué es un bullet? ', info('bullet')) : null);
  }
  function paso2() {
    vivo = h('div', { class: 'estr__vivo' });
    return [
      h('div', { class: 'estr__tramos' }, cfg.tramos.map(tarjetaTramo)),
      h('p', { class: 'estr__acciones' },
        h('button', { type: 'button', class: 'button', onclick: () => nuevoTramo(false) }, '➕ Añadir tramo'),
        h('button', { type: 'button', class: 'button', onclick: () => nuevoTramo(true) }, '➕ Añadir RCF')),
      vivo,
      grupo('Comisiones',
        control('comisiones.apertura', { etiqueta: 'Apertura (general)', tipo: 'pct', max: 0.03 }),
        control('comisiones.estudio', { etiqueta: 'Estudio', tipo: 'pct', max: 0.02 }),
        control('comisiones.disponibilidad', { etiqueta: 'Disponibilidad (sobre el RCF no dispuesto)', tipo: 'pct', max: 0.02 }),
        control('comisiones.agencia', { etiqueta: 'Agencia (anual)', unidad: 'M€', max: 0.5, paso: 0.01 })),
      grupo('Covenants',
        casilla('covenants.dfnEbitda.activo', 'DFN/EBITDA máximo'),
        cfg.covenants.dfnEbitda.activo ? controlSerie('covenants.dfnEbitda', { etiqueta: 'DFN/EBITDA máximo', tipo: 'x', max: 8, paso: 0.05, salto: 0.25, infoClave: 'dfn' }) : null,
        casilla('covenants.dscr.activo', 'DSCR mínimo'),
        cfg.covenants.dscr.activo ? controlSerie('covenants.dscr', { etiqueta: 'DSCR mínimo', tipo: 'x', max: 3, paso: 0.01, salto: 0.05, infoClave: 'dscr' }) : null,
        casilla('covenants.icr.activo', 'ICR mínimo'),
        cfg.covenants.icr.activo ? controlSerie('covenants.icr', { etiqueta: 'ICR mínimo', tipo: 'x', max: 10, paso: 0.1, salto: 0.5, infoClave: 'icr' }) : null,
        h('small', { class: 'campo__ayuda' }, 'En «Año a año» puedes escalonar los covenants (p. ej. 3,5x → 3,0x → 2,5x).')),
    ];
  }
  function barraTramos() {
    const total = res.tramos.reduce((s, t) => s + t.importe, 0);
    const escala = Math.max(total, res.deudaMaxima.valor, 1e-9);
    const marca = (res.deudaMaxima.valor / escala) * 100;
    return h('div', { class: 'estr__barra-caja' },
      h('div', { class: 'estr__barra', role: 'img', 'aria-label': `Tramos ${meur(total)} frente a deuda máxima ${meur(res.deudaMaxima.valor)}` },
        res.tramos.map((t, k) => anchura(h('span', { class: `estr__barra-tramo estr__tramo--${k % 3 + 1}`, title: `${t.nombre}: ${meur(t.importe)}` }, t.importe / escala > 0.08 ? t.id : ''), 'width', (t.importe / escala) * 100)),
        anchura(h('span', { class: 'estr__barra-marca', title: 'Deuda máxima' }), 'left', marca)),
      h('p', { class: 'campo__ayuda' }, `${res.tramos.map((t) => `${t.nombre} ${meur(t.importe)}`).join(' + ')} = ${meur(total)} · Deuda máxima ${meur(res.deudaMaxima.valor)} (línea) ${total > res.deudaMaxima.valor + 1e-9 ? '🔴 la supera' : '🟢 dentro'}`));
  }
  function vivoPaso2() {
    const a1 = res.anios[0];
    return [
      barraTramos(),
      h('p', { class: 'estr__semaforos' },
        h('span', {}, `${sem(a1.semaforos.dscr)}DSCR año 1 ${veces(a1.dscr)}`, info('dscr')),
        h('span', {}, `${sem(a1.semaforos.icr)}ICR año 1 ${veces(a1.icr, 1)}`, info('icr')),
        h('span', {}, `${sem(a1.semaforos.dfnEbitda)}DFN/EBITDA cierre año 1 ${veces(a1.dfnEbitda)}`, info('dfn'))),
    ];
  }

  // ---------- Paso 3: Precio y coberturas ----------
  function bloqueEuribor() {
    const plazo = cfg.precio.plazoEuribor;
    const dato = euriborDatos?.[plazo];
    const base = dato ? dato.valor : defaults.precio.euribor.valor;
    const curva = h('input', { type: 'text', class: 'estr__texto', placeholder: '2,10; 2,25; 2,40', 'aria-label': 'Curva forward del Euríbor en %, separada por «;»' });
    const errorCurva = h('small', { class: 'campo__lectura campo__lectura--error', hidden: true });
    return h('div', { class: 'estr__euribor' },
      seleccion('precio.plazoEuribor', 'Plazo del Euríbor', [['1M', '1 mes'], ['3M', '3 meses'], ['6M', '6 meses'], ['12M', '12 meses']], { alCambiar: repintar }),
      h('p', { class: 'campo__ayuda campo__ayuda--dato' }, dato
        ? `Euríbor ${plazo} del ${fechaEs(dato.fecha)} (Históricos): ${pct(dato.valor, 3)}. Pulsa «Actual» para usarlo.`
        : 'Dato del Euríbor no disponible: «Actual» usa el del ejemplo (2,10 %).'),
      h('div', { class: 'estr__presets', role: 'group', 'aria-label': 'Escenarios de Euríbor' },
        PRESETS_EURIBOR.map((p) => h('button', { type: 'button', class: 'button button--mini', onclick: () => { cfg.precio.euribor = presetEuribor(p.id, base, nAnios()); repintar(); } }, p.nombre))),
      controlSerie('precio.euribor', { etiqueta: 'Euríbor (curva)', tipo: 'pct', min: -0.01, max: 0.08 }),
      h('div', { class: 'campo' }, h('label', {}, 'Curva forward a mano (en %, un valor por año)'),
        h('div', { class: 'estr__control-fila' }, curva, h('button', { type: 'button', class: 'button button--mini', onclick: () => {
          try { cfg.precio.euribor = leerCurva(curva.value); errorCurva.hidden = true; repintar(); } catch (e) { errorCurva.textContent = e.message; errorCurva.hidden = false; }
        } }, 'Aplicar curva')), errorCurva));
  }
  function tablaRejilla() {
    const r = cfg.precio.rejilla;
    const dfn = r.ratio !== 'dscr';
    const filas = r.filas.map((f, k) => {
      const umbral = h('input', { type: 'text', inputmode: 'decimal', class: 'estr__num estr__num--celda', value: Number.isFinite(f.umbral) ? es(f.umbral) : 'resto', 'aria-label': `Umbral de la fila ${k + 1}` });
      umbral.addEventListener('input', () => {
        const t = umbral.value.trim();
        const v = /^resto$/i.test(t) || t === '' ? null : leerNumero(t.replace(/x$/i, ''));
        umbral.classList.toggle('estr__num--error', v !== null && !Number.isFinite(v));
        if (v !== null && !Number.isFinite(v)) return;
        f.umbral = v; cambio();
      });
      const margen = h('input', { type: 'text', inputmode: 'decimal', class: 'estr__num estr__num--celda', value: es(f.margen * 100, 4), 'aria-label': `Margen de la fila ${k + 1} en %` });
      margen.addEventListener('input', () => {
        const v = leerNumero(margen.value.replace(/%/g, ''));
        margen.classList.toggle('estr__num--error', !Number.isFinite(v));
        if (!Number.isFinite(v)) return;
        f.margen = v / 100; cambio();
      });
      return h('tr', {}, h('td', {}, dfn ? '≤ ' : '≥ ', umbral, 'x'), h('td', {}, margen, '%'),
        h('td', {}, r.filas.length > 1 ? h('button', { type: 'button', class: 'button button--mini', 'aria-label': `Quitar la fila ${k + 1}`, onclick: () => { r.filas.splice(k, 1); repintar(); } }, '✕') : null));
    });
    const cambiado = !iguales(r, defaults.precio.rejilla);
    return h('div', { class: 'estr__rejilla' },
      h('p', { class: 'estr__control-etiqueta' }, cambiado ? h('span', { class: 'estr__cambiado', title: 'Cambiado respecto al ejemplo' }, '●') : null, 'Rejilla del margen (margin ratchet) ', info('ratchet'),
        h('button', { type: 'button', class: 'estr__reset', 'aria-label': 'Restablecer la rejilla', title: 'Volver al ejemplo', onclick: () => { cfg.precio.rejilla = clonar(defaults.precio.rejilla); repintar(); } }, '↺')),
      seleccion('precio.rejilla.ratio', 'Ratio que mueve el margen', [['dfn', 'DFN/EBITDA'], ['dscr', 'DSCR']], { alCambiar: (v) => {
        cfg.precio.rejilla.filas = clonar(v === 'dscr' ? REJILLA_DSCR : defaults.precio.rejilla.filas); repintar();
      } }),
      seleccion('precio.rejilla.retardo', 'Retardo del ratchet', [[1, '1 año (ratio del cierre anterior)'], [0, '0 (ratio del propio año)']], { numero: true }),
      h('div', { class: 'tabla-scroll' }, h('table', { class: 'tabla-num estr__mini' },
        h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, dfn ? 'DFN/EBITDA' : 'DSCR'), h('th', { scope: 'col' }, 'Margen'), h('th', { scope: 'col' }, ''))),
        h('tbody', {}, filas))),
      h('p', { class: 'campo__ayuda' }, dfn ? 'Se aplica el margen de la primera fila con ratio ≤ umbral; «resto» para lo demás.' : 'Se aplica el margen de la primera fila con DSCR ≥ umbral; «resto» para lo demás.',
        ' ', h('button', { type: 'button', class: 'button button--mini', onclick: () => {
          const conUmbral = r.filas.filter((f) => Number.isFinite(f.umbral));
          const ultimo = conUmbral.length ? Math.max(...conUmbral.map((f) => f.umbral)) : 2;
          const iResto = r.filas.findIndex((f) => !Number.isFinite(f.umbral));
          r.filas.splice(iResto === -1 ? r.filas.length : iResto, 0, { umbral: ultimo + 0.5, margen: r.filas.at(-1).margen });
          repintar();
        } }, '➕ Añadir fila')));
  }
  function paso3() {
    vivo = h('div', { class: 'estr__vivo' });
    const fijo = cfg.precio.indice === 'fijo';
    return [
      grupo('Índice',
        seleccion('precio.indice', 'Tipo de interés', [['euribor', 'Variable: Euríbor + margen'], ['fijo', 'Fijo + margen']], { alCambiar: repintar }),
        fijo ? control('precio.tipoFijo', { etiqueta: 'Tipo fijo base', tipo: 'pct', max: 0.08 }) : bloqueEuribor(),
        fijo ? null : casilla('precio.suelo.activo', 'Suelo del índice (floor)'),
        !fijo && cfg.precio.suelo.activo ? control('precio.suelo.nivel', { etiqueta: 'Nivel del suelo', tipo: 'pct', min: -0.01, max: 0.03 }) : null),
      grupo('Margen', tablaRejilla()),
      vivo,
      grupo('Cobertura de tipos (IRS)',
        casilla('irs.activo', h('span', {}, 'Contratar swap (IRS) ', info('irs'))),
        cfg.irs.activo ? control('irs.cobertura', { etiqueta: '% de la deuda cubierto', tipo: 'pct', max: 1.2 }) : null,
        cfg.irs.activo ? controlSerie('irs.tipoSwap', { etiqueta: 'Tipo swap', tipo: 'pct', max: 0.08 }) : null,
        cfg.irs.activo ? control('irs.plazo', { etiqueta: 'Plazo del swap', tipo: 'entero', min: 1, max: PLAZO_MAXIMO, unidad: 'años' }) : null,
        cfg.irs.activo ? seleccion('irs.nocional', 'Nocional', [['amortizable', 'Amortizable (sigue a la deuda)'], ['fijo', 'Fijo (hasta donde haya deuda)']]) : null,
        cfg.irs.activo ? control('irs.spread', { etiqueta: 'Spread comercial del banco', tipo: 'pct', max: 0.01 }) : null),
      grupo('Banco (parámetros orientativos)',
        controlSerie('banco.costeFondos', { etiqueta: 'Coste de fondos (diferencial sobre Euríbor)', tipo: 'pct', max: 0.02 }),
        controlSerie('banco.pd', { etiqueta: 'Probabilidad de impago (PD)', tipo: 'pct', max: 0.1 }),
        control('banco.lgd', { etiqueta: 'Severidad (LGD)', tipo: 'pct', max: 1 }),
        control('banco.opex', { etiqueta: 'Costes operativos (sobre la deuda)', tipo: 'pct', max: 0.02 }),
        control('banco.capital', { etiqueta: 'Capital (% de la exposición)', tipo: 'pct', max: 0.3 }),
        control('banco.costeCapital', { etiqueta: 'Coste de capital objetivo', tipo: 'pct', max: 0.25 }),
        control('banco.impuesto', { etiqueta: 'Impuesto del banco', tipo: 'pct', max: 0.5 }),
        h('small', { class: 'campo__ayuda' }, 'ℹ️ Valores de ejemplo: no son la metodología de ninguna entidad. Ajústalos a la tuya.')),
      grupo('Cálculo',
        seleccion('calculo.periodicidad', 'Periodicidad de pago', [[1, 'Anual'], [2, 'Semestral'], [4, 'Trimestral']], { numero: true }),
        seleccion('calculo.base', 'Base de cálculo', [['30/360', '30/360'], ['ACT/360', 'Act/360'], ['ACT/365', 'Act/365']])),
    ];
  }
  function vivoPaso3() {
    return [
      h('h5', {}, 'Margen y tipo de cada año'),
      h('div', { class: 'tabla-scroll' }, h('table', { class: 'tabla-num estr__mini' },
        h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, ''), res.anios.map((a) => h('th', { scope: 'col' }, `Año ${a.anio}`)))),
        h('tbody', {},
          h('tr', {}, h('th', { scope: 'row' }, 'Ratio'), res.anios.map((a) => h('td', {}, veces(a.ratio)))),
          h('tr', {}, h('th', { scope: 'row' }, 'Margen'), res.anios.map((a) => h('td', {}, pct(a.margenBase)))),
          h('tr', {}, h('th', { scope: 'row' }, 'Índice'), res.anios.map((a) => h('td', {}, pct(a.indice)))),
          cfg.irs.activo ? h('tr', {}, h('th', { scope: 'row' }, 'Coste neto swap (M€)'), res.anios.map((a) => h('td', {}, numero(a.costeSwap, 2)))) : null,
          h('tr', {}, h('th', { scope: 'row' }, 'RAROC'), res.anios.map((a) => h('td', {}, `${sem(a.semaforos.raroc)}${pct(a.raroc, 1)}`)))))),
    ];
  }

  // ---------- Paso 4: Resultado ----------
  function paso4() {
    vivo = h('div', { class: 'estr__vivo' });
    return [vivo];
  }
  function vivoPaso4() {
    return [
      h('h5', {}, 'Resumen en 3 frases'),
      h('ul', { class: 'estr__resumen' }, res.resumen.map((f) => h('li', {}, f))),
      h('h5', {}, '🎯 Punto de ruptura (cuánto aguanta antes de incumplir)'),
      listaRupturas(),
      h('p', { class: 'estr__acciones estr__solo-normal' },
        h('button', { type: 'button', class: 'button button--acento', onclick: verTodo }, todoAqui ? 'Ocultar calendario y gráficas' : '📊 Ver calendario, gráficas y sensibilidad')),
      trasladar(),
    ];
  }
  /** «Trasladar información» (D-074) al final del resultado: RAROC con los datos y la sensibilidad con toda la estructura. */
  function trasladar() {
    if (!bloqueTrasladar) return null;
    return bloqueTrasladar({
      op, valores: leerCampos(op.campos, textosDesdeConfig(cfg)).valores,
      // La sensibilidad recibe toda la configuración (tramos extra, series año a año…), como su botón.
      extra: [{ titulo: 'Análisis de sensibilidad de esta financiación', categoria: 'empresas', lleva: 'toda la estructura (empresa, tramos, covenants, precio, IRS y banco)', accion: transferirA(OP_SENSIBILIDAD) }],
    }, resultadoOperacion(res));
  }
  function verTodo() {
    const boton = document.getElementById('expandir-operativa');
    const zona = contenedor.closest('.zona');
    if (boton && boton.offsetParent !== null && zona && !zona.classList.contains('zona--expandida')) { boton.click(); return; }
    todoAqui = !todoAqui;
    raiz.classList.toggle('estr--todo', todoAqui);
    pintarSalidas();
  }

  // ---------- Salidas comunes: alerta, KPIs, detalle ----------
  function pintarAlerta() {
    vaciar(zonaAlerta);
    if (res.error) { zonaAlerta.append(h('p', { class: 'estr__alerta', role: 'alert' }, `No se puede calcular: ${res.error}`)); return; }
    const proponer = h('button', { type: 'button', class: 'button button--acento', onclick: () => {
      const p = proponerEstructura(cfg);
      if (p.cambiado) cfg = p.cfg;
      recalcular(); mensajePropuesta = p.mensaje; pintarTodo();
    } }, '✨ Proponer estructura');
    if (res.alertas.length) {
      zonaAlerta.append(h('div', { class: 'estr__alerta', role: 'alert' },
        h('ul', {}, res.alertas.map((a) => h('li', {}, `🔴 ${a.texto}`))), proponer));
    } else {
      zonaAlerta.append(h('div', { class: 'estr__ok' }, h('span', {}, `🟢 ${res.resumen[1]}`), proponer));
    }
    if (mensajePropuesta) zonaAlerta.append(h('p', { class: 'estr__propuesta' }, `✨ ${mensajePropuesta}`));
    if (res.avisos.length) zonaAlerta.append(h('ul', { class: 'avisos estr__avisos' }, res.avisos.map((a) => h('li', {}, `⚠️ ${a}`))));
  }
  function pintarKpis() {
    vaciar(zonaKpis);
    if (res.error) return;
    const k = res.kpis;
    const tarjeta = (icono, titulo, valor, nota, clave) => h('div', { class: 'estr__kpi' },
      h('p', { class: 'estr__kpi-titulo' }, `${icono} ${titulo}`, clave ? info(clave) : null),
      h('p', { class: 'estr__kpi-valor' }, valor), nota ? h('p', { class: 'estr__kpi-nota' }, nota) : null);
    zonaKpis.append(
      tarjeta('💶', 'Entregado', meur(k.entregado), `Deuda ${meur(k.deudaTotal)} − comisiones ${meur(k.comisionesIniciales)}`),
      tarjeta('🔁', 'Total que nos devuelve', meur(k.totalDevuelto), `Intereses ${meur(k.intereses)}`),
      tarjeta('📈', 'TIR del banco', pct(k.tirBanco), 'Efectiva anual', 'tir'),
      tarjeta('🏦', 'RAROC año 1', `${sem(k.semaforoRaroc)}${pct(k.raroc1, 1)}`, `Coste de capital ${pct(k.costeCapital, 0)}${k.semaforoRaroc ? ` · ${TEXTO_SEMAFORO[k.semaforoRaroc]}` : ''}`, 'raroc'));
  }
  function pintarDetalle() {
    vaciar(zonaDetalle);
    if (res.error) return;
    if (soloSens) { zonaDetalle.append(zonaSens); return; }
    const t = tablaCalendario(res);
    const celda = (a, clave, valor, d = 2) => h('td', {}, `${sem(a.semaforos[clave])}${veces(valor, d)}`);
    const tabla = h('div', { class: 'tabla-scroll' }, h('table', { class: 'tabla-num estr__calendario' },
      h('thead', {}, h('tr', {}, ['Año', 'Ratio', 'Margen', 'Deuda viva (inicio)', 'Intereses', 'Principal', 'Servicio', 'CFADS', 'DSCR', 'ICR', 'DFN/EBITDA', 'Nocional IRS', 'RAROC'].map((c) => h('th', { scope: 'col' }, c)))),
      h('tbody', {}, res.anios.map((a) => h('tr', {},
        h('th', { scope: 'row' }, String(a.anio)), h('td', {}, veces(a.ratio)), h('td', {}, pct(a.margenBase)),
        h('td', {}, numero(a.deudaInicioTotal, 2)), h('td', {}, numero(a.intereses, 2)), h('td', {}, numero(a.principal, 2)),
        h('td', {}, numero(a.servicio, 2)), h('td', {}, numero(a.cfads, 2)),
        h('td', {}, `${sem(a.semaforos.dscr)}${veces(a.dscr)}${a.dscrNota ? ` (sin bullet: ${a.dscrNota})` : ''}`),
        celda(a, 'icr', a.icr, 1), celda(a, 'dfnEbitda', a.dfnEbitda),
        h('td', {}, numero(a.nocional, 2)), h('td', {}, `${sem(a.semaforos.raroc)}${pct(a.raroc, 1)}`))))));
    const vencimientos = res.anios.filter((a) => Number.isFinite(a.dfnVencimiento));
    zonaDetalle.append(
      h('h4', {}, 'Calendario y semáforos'),
      h('p', { class: 'campo__ayuda' }, '🟢 holgura de más del 10 % sobre el límite · 🟡 cumple justo · 🔴 incumple. Importes en M€.'),
      tabla,
      vencimientos.length ? h('p', { class: 'campo__ayuda' }, vencimientos.map((a) => `Año ${a.anio}: vence un bullet de ${meur(a.bullet)}; DFN/EBITDA al vencimiento ${veces(a.dfnVencimiento)} (indicador de si se puede refinanciar).`).join(' ')) : null,
      h('p', { class: 'estr__acciones' },
        h('button', { type: 'button', class: 'button', onclick: () => descargarTexto(tablaACsv(t), t.nombreCsv) }, 'Exportar CSV'),
        h('small', { class: 'campo__ayuda' }, ' Separador «;» y coma decimal. Se genera en tu navegador.')),
      h('div', { class: 'estr__graficas' },
        figura('Deuda viva por tramo y nocional del swap', graficaDeuda()),
        figura('DSCR de cada año frente al covenant', graficaDscr()),
        figura('Escalones del margen', graficaMargen())),
      zonaSens,
      seccionInforme ? seccionInforme({ op, textos: textosDesdeConfig(cfg), prefijo: pre }, resultadoOperacion(res)) : null);
  }
  // ---------- Análisis de sensibilidad (D-057) ----------
  const UNIDADES = {
    rel: { escala: 100, texto: '%', etiqueta: (d) => `${d > 0 ? '+' : d < 0 ? '−' : '±'}${numero(Math.abs(d) * 100, 0, 2)} %` },
    pb: { escala: 10000, texto: 'pb', etiqueta: (d) => `${d > 0 ? '+' : d < 0 ? '−' : '±'}${numero(Math.abs(d) * 10000, 0, 1)} pb` },
    anios: { escala: 1, texto: 'años', etiqueta: (d) => `${d > 0 ? '+' : d < 0 ? '−' : '±'}${numero(Math.abs(d), 0)} ${Math.abs(d) === 1 ? 'año' : 'años'}` },
  };
  const variable = (id) => VARIABLES_SENSIBILIDAD.find((v) => v.id === id);
  const fmtMetrica = (metrica, v) => (METRICAS_SENSIBILIDAD[metrica].formato === 'veces' ? veces(v) : pct(v));
  const ICONO_RUPTURA = { ruptura: '⚠️', yaIncumple: '🔴', sinRuptura: '🟢', sinCovenants: 'ℹ️' };
  function listaRupturas() {
    if (res.error) return null;
    const lista = RUPTURAS.map((r) => { try { return puntoRuptura(cfg, r.id); } catch (e) { return { estado: 'error', texto: e.message }; } });
    if (lista.every((p) => p.estado === 'yaIncumple')) {
      return h('ul', { class: 'estr__resumen estr__rupturas' }, h('li', {}, '🔴 La estructura ya incumple algún covenant en este escenario: no hay margen hasta la ruptura. Prueba «✨ Proponer estructura».'));
    }
    if (lista.every((p) => p.estado === 'sinCovenants')) return h('p', { class: 'campo__ayuda' }, 'ℹ️ No hay covenants activos: activa alguno en ② Tramos.');
    return h('ul', { class: 'estr__resumen estr__rupturas' }, lista.map((p) => h('li', {}, `${ICONO_RUPTURA[p.estado] ?? ''} ${p.texto}`)));
  }
  const selectorMetrica = (ruta, etiqueta) => seleccion(ruta, etiqueta, Object.entries(METRICAS_SENSIBILIDAD).map(([k, m]) => [k, m.nombre]), { alCambiar: () => pintarSensibilidad() });
  /** Campo de lista de valores («−20; −10; 0; 10») en la unidad de la variable; se aplica al salir del campo. */
  function campoValores(rutaValores, idVariable, etiqueta) {
    const u = UNIDADES[variable(idVariable).unidad];
    const id = `${pre}-${rutaValores.replace(/\./g, '-')}`;
    const inp = h('input', { id, type: 'text', class: 'estr__texto', value: leer(cfg, rutaValores).map((v) => es(v * u.escala, 2)).join('; ') });
    const error = h('small', { class: 'campo__lectura campo__lectura--error', hidden: true }, 'Escribe números separados por «;» (p. ej. −10; 0; 10).');
    inp.addEventListener('change', () => {
      const v = inp.value.split(/;/).map((t) => t.trim()).filter(Boolean).map((t) => leerNumero(t.replace(/[%−]/g, (c) => (c === '−' ? '-' : '')).replace(/pb|años?/gi, '')));
      error.hidden = v.length > 0 && v.length <= 12 && v.every(Number.isFinite);
      if (!error.hidden) return;
      escribir(cfg, rutaValores, v.map((x) => x / u.escala));
      pintarSensibilidad();
    });
    return h('div', { class: 'campo' }, h('label', { for: id }, `${etiqueta} (${u.texto}; hasta 12 valores)`), inp, error);
  }
  function pintarSensibilidad() {
    if (res.error) { vaciar(zonaSens); return; }
    const sc = cfg.sensibilidad;
    // Tornado
    let tornado;
    try { tornado = sensibilidadTornado(cfg, sc); } catch (e) { tornado = { error: e.message }; }
    const pasos = h('details', { class: 'estr__ajustes' }, h('summary', {}, 'Pasos del tornado (cuánto se mueve cada variable)'),
      h('div', { class: 'estr__pasos' }, VARIABLES_SENSIBILIDAD.map((v) => {
        const u = UNIDADES[v.unidad];
        const id = `${pre}-paso-${v.id}`;
        const inp = h('input', { id, type: 'text', inputmode: 'decimal', class: 'estr__num estr__num--celda', value: es((sc.pasos[v.id] ?? 0) * u.escala, 2) });
        inp.addEventListener('change', () => {
          const x = leerNumero(inp.value.replace(/%/g, ''));
          inp.classList.toggle('estr__num--error', !Number.isFinite(x));
          if (!Number.isFinite(x)) return;
          sc.pasos[v.id] = Math.abs(x) / u.escala; pintarSensibilidad();
        });
        return h('div', { class: 'estr__paso-var' }, h('label', { for: id }, `${v.nombre} ±`), inp, h('span', { class: 'estr__unidad' }, u.texto));
      }), h('small', { class: 'campo__ayuda' }, '0 = la variable no entra en el tornado.')));
    // Tabla de dos variables
    let tabla;
    try { tabla = tablaSensibilidad(cfg, sc.tabla); } catch (e) { tabla = { error: e.message }; }
    const opcionesVar = VARIABLES_SENSIBILIDAD.map((v) => [v.id, v.nombre]);
    const cambiarEje = (eje) => (valor) => {
      const otro = eje === 'filas' ? 'columnas' : 'filas';
      const claveValores = (e) => (e === 'filas' ? 'valoresFilas' : 'valoresColumnas');
      if (sc.tabla[otro] === valor) { // misma variable en los dos ejes: el otro pasa a la primera distinta
        sc.tabla[otro] = VARIABLES_SENSIBILIDAD.find((v) => v.id !== valor).id;
        sc.tabla[claveValores(otro)] = valoresPorDefecto(sc.tabla[otro]);
      }
      sc.tabla[claveValores(eje)] = valoresPorDefecto(valor);
      pintarSensibilidad();
    };
    vaciar(zonaSens).append(...[
      h('h4', {}, '🎯 Análisis de sensibilidad'),
      h('p', { class: 'campo__ayuda' }, 'Cada punto recalcula toda la estructura con un supuesto movido (sobre el escenario elegido). El EBITDA se mueve en los años de la financiación; el del año 0 (último cierre) no cambia.'),
      h('h5', {}, 'Punto de ruptura'), listaRupturas(),
      h('h5', {}, 'Tornado: qué variable mueve más el resultado'),
      selectorMetrica('sensibilidad.metrica', 'Resultado que se mide'), pasos,
      tornado.error ? h('p', { class: 'error' }, tornado.error) : graficaTornado(tornado),
      h('h5', {}, 'Tabla de dos variables'),
      h('div', { class: 'estr__tabla-ejes' },
        selectorMetrica('sensibilidad.tabla.metrica', 'Resultado'),
        seleccion('sensibilidad.tabla.filas', 'Filas', opcionesVar, { alCambiar: cambiarEje('filas') }),
        campoValores('sensibilidad.tabla.valoresFilas', sc.tabla.filas, 'Valores de las filas'),
        seleccion('sensibilidad.tabla.columnas', 'Columnas', opcionesVar, { alCambiar: cambiarEje('columnas') }),
        campoValores('sensibilidad.tabla.valoresColumnas', sc.tabla.columnas, 'Valores de las columnas')),
      tabla.error ? h('p', { class: 'error' }, tabla.error) : tablaDosVariables(tabla),
      soloSens && seccionInforme ? seccionInforme({ op, textos: textosSensibilidadDesdeConfig(cfg), prefijo: pre }, resultadoSensibilidad(cfg)) : null,
      soloSens ? null : h('p', { class: 'estr__acciones' }, botonTransferir(OP_SENSIBILIDAD, '🎯 Abrir solo el análisis de sensibilidad con estos datos →')),
    ].filter(Boolean)); // append() pintaría «null» como texto
  }
  /** Abre la otra operación con la configuración actual (sessionStorage; si no se puede, con el ejemplo). */
  function botonTransferir(destino, texto) {
    return h('button', { type: 'button', class: 'button', onclick: transferirA(destino) }, texto);
  }
  function transferirA(destino) {
    return () => {
      try { sessionStorage.setItem(CLAVE_TRANSFERIR, JSON.stringify(cfg)); } catch { /* sin almacenamiento */ }
      location.hash = `#op=${destino}`;
    };
  }
  function valoresPorDefecto(id) {
    const d = defaults.sensibilidad.tabla;
    if (d.filas === id) return [...d.valoresFilas];
    if (d.columnas === id) return [...d.valoresColumnas];
    const p = defaults.sensibilidad.pasos[id];
    return [-2, -1, 0, 1, 2].map((k) => k * p);
  }
  function programarSensibilidad() {
    clearTimeout(temporizadorSens);
    temporizadorSens = setTimeout(pintarSensibilidad, 150);
  }
  function tablaDosVariables(t) {
    const vf = variable(t.filas); const vc = variable(t.columnas);
    const uf = UNIDADES[vf.unidad]; const uc = UNIDADES[vc.unidad];
    const csv = {
      columnas: [{ id: 'fila', etiqueta: `${vf.nombre} \\ ${vc.nombre}`, formato: 'texto' }, ...t.valoresColumnas.map((d, j) => ({ id: `c${j}`, etiqueta: uc.etiqueta(d), formato: 'texto' }))],
      filas: t.valoresFilas.map((d, i) => ({ fila: uf.etiqueta(d), ...Object.fromEntries(t.celdas[i].map((c, j) => [`c${j}`, `${c.semaforo ? `${TEXTO_SEMAFORO[c.semaforo]}: ` : ''}${fmtMetrica(t.metrica, c.valor)}`])) })),
      nombreCsv: 'sensibilidad-estructura.csv',
    };
    return h('div', {},
      h('div', { class: 'tabla-scroll' }, h('table', { class: 'tabla-num estr__mini estr__sens-tabla' },
        h('caption', { class: 'campo__ayuda' }, `${METRICAS_SENSIBILIDAD[t.metrica].nombre}: filas = ${vf.nombre}, columnas = ${vc.nombre}. Recuadro = sin choques.`),
        h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, `${vf.nombre} ↓ · ${vc.nombre} →`), t.valoresColumnas.map((d) => h('th', { scope: 'col' }, uc.etiqueta(d))))),
        h('tbody', {}, t.valoresFilas.map((df, i) => h('tr', {},
          h('th', { scope: 'row' }, uf.etiqueta(df)),
          t.celdas[i].map((c, j) => h('td', { class: `${Math.abs(df) < 1e-12 && Math.abs(t.valoresColumnas[j]) < 1e-12 ? 'estr__celda-base' : ''} estr__celda--${c.semaforo ?? 'nd'}` },
            `${sem(c.semaforo)}${fmtMetrica(t.metrica, c.valor)}`))))))),
      h('p', { class: 'estr__acciones' }, h('button', { type: 'button', class: 'button button--mini', onclick: () => descargarTexto(tablaACsv(csv), csv.nombreCsv) }, 'Exportar tabla (CSV)')));
  }
  function graficaTornado(t) {
    const filas = t.filas;
    // Nombres a la izquierda (M.l) y un margen para las cifras a cada lado de las barras (P).
    const W = 680; const fila = 28; const P = 78; const M = { t: 26, r: P, b: 8, l: 250 + P };
    const H = M.t + M.b + filas.length * fila;
    const vals = [t.base.valor, ...filas.flatMap((f) => [f.abajo.valor, f.arriba.valor])].filter(Number.isFinite);
    const limites = t.metrica === 'dscrMin' ? res.anios.map((a) => a.limites.dscr) : t.metrica === 'icrMin' ? res.anios.map((a) => a.limites.icr) : t.metrica === 'raroc1' ? [cfg.banco.costeCapital] : [];
    const limite = limites.length && limites.every((l) => Number.isFinite(l) && Math.abs(l - limites[0]) < 1e-12) ? limites[0] : null;
    if (limite !== null) vals.push(limite);
    let min = Math.min(...vals); let max = Math.max(...vals);
    if (!(max > min)) { max += 1e-6; min -= 1e-6; }
    const holgura = (max - min) * 0.05; min -= holgura; max += holgura;
    const X = (v) => M.l + ((v - min) / (max - min)) * (W - M.l - M.r);
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'grafica', role: 'img', 'aria-label': `Tornado de ${METRICAS_SENSIBILIDAD[t.metrica].nombre}: valor base ${fmtMetrica(t.metrica, t.base.valor)}` });
    svg.append(s('text', { x: X(t.base.valor), y: 12, class: 'grafica__eje', 'text-anchor': 'middle' }, `Base ${fmtMetrica(t.metrica, t.base.valor)}`));
    filas.forEach((f, k) => {
      const y = M.t + k * fila; const u = UNIDADES[f.unidad];
      svg.append(s('text', { x: M.l - P - 8, y: y + fila / 2, class: 'grafica__eje estr__tornado-nombre', 'text-anchor': 'end', 'dominant-baseline': 'middle' }, `${f.nombre} ±${u.etiqueta(f.paso).slice(1)}`));
      for (const [lado, m] of [['abajo', f.abajo], ['arriba', f.arriba]]) {
        if (!Number.isFinite(m.valor)) continue;
        const x1 = Math.min(X(t.base.valor), X(m.valor)); const x2 = Math.max(X(t.base.valor), X(m.valor));
        svg.append(s('rect', { x: x1, y: y + 5, width: Math.max(1, x2 - x1), height: fila - 10, class: `estr__tornado--${lado}` },
          s('title', {}, `${f.nombre} ${u.etiqueta(lado === 'abajo' ? -f.paso : f.paso)}: ${fmtMetrica(t.metrica, m.valor)}${m.semaforo ? ` (${TEXTO_SEMAFORO[m.semaforo]})` : ''}`)));
      }
      const extremo = (m, signo) => (Number.isFinite(m.valor) && Math.abs(m.valor - t.base.valor) > 1e-12
        ? s('text', { x: X(m.valor) + (m.valor >= t.base.valor ? 4 : -4), y: y + fila / 2, class: 'grafica__eje', 'text-anchor': m.valor >= t.base.valor ? 'start' : 'end', 'dominant-baseline': 'middle' }, `${signo}${sem(m.semaforo)}${fmtMetrica(t.metrica, m.valor)}`) : null);
      const ea = extremo(f.abajo, ''); const eb = extremo(f.arriba, '');
      if (ea) svg.append(ea); if (eb) svg.append(eb);
      if (f.rango === 0 && Number.isFinite(f.abajo.valor)) svg.append(s('text', { x: X(t.base.valor) + 6, y: y + fila / 2, class: 'grafica__eje', 'dominant-baseline': 'middle' }, 'no afecta'));
    });
    svg.append(s('line', { x1: X(t.base.valor), x2: X(t.base.valor), y1: M.t - 4, y2: H - M.b, class: 'estr__tornado-base' }));
    if (limite !== null) svg.append(s('line', { x1: X(limite), x2: X(limite), y1: M.t - 4, y2: H - M.b, class: 'estr__linea estr__linea--covenant' }, s('title', {}, `Límite ${fmtMetrica(t.metrica, limite)}`)));
    return h('figure', { class: 'grafica-figura' }, svg,
      leyenda([['estr__tornado--abajo', 'Variable bajada (−paso)'], ['estr__tornado--arriba', 'Variable subida (+paso)'], ...(limite !== null ? [['estr__muestra--covenant', `${t.metrica === 'raroc1' ? 'Coste de capital' : 'Covenant'} ${fmtMetrica(t.metrica, limite)}`]] : [])]));
  }

  const figura = (titulo, svg) => h('figure', { class: 'grafica-figura estr__figura' }, h('figcaption', { class: 'estr__figura-titulo' }, titulo), svg);

  function pintarProgreso() {
    vaciar(zonaProgreso);
    PASOS.forEach((nombre, k) => zonaProgreso.append(h('li', { class: k < paso ? 'estr__hecho' : null },
      h('button', { type: 'button', 'aria-current': k === paso ? 'step' : null, onclick: () => { paso = k; pintarTodo(); } },
        h('span', { class: 'estr__num-paso' }, '①②③④'[k]), ` ${nombre}`))));
  }
  function pintarEscenarios() {
    vaciar(zonaEscenario);
    const boton = (id, nombre) => h('button', { type: 'button', class: 'button button--mini', 'aria-pressed': String(cfg.escenario === id),
      onclick: () => { cfg.escenario = id; pintarEscenarios(); cambio(); } }, nombre);
    zonaEscenario.append(
      h('span', { class: 'estr__control-etiqueta' }, 'Escenario:'),
      h('div', { class: 'estr__conmutador', role: 'group', 'aria-label': 'Escenario' },
        boton('base', 'Base'), boton('pesimista', 'Pesimista'), boton('optimista', 'Optimista')),
      h('details', { class: 'estr__ajustes' }, h('summary', {}, 'Ajustes de los escenarios'),
        control('escenarios.pesimista.crecimientoEbitda', { etiqueta: 'Pesimista: crecimiento del EBITDA', tipo: 'pct', min: -0.2, max: 0.2, ayuda: '0 % = EBITDA plano en el nivel del año 0.' }),
        control('escenarios.pesimista.choqueEuribor', { etiqueta: 'Pesimista: Euríbor + (p.p.)', tipo: 'pct', min: -0.03, max: 0.05 }),
        control('escenarios.optimista.crecimientoEbitda', { etiqueta: 'Optimista: crecimiento del EBITDA', tipo: 'pct', min: -0.2, max: 0.3 }),
        control('escenarios.optimista.choqueEuribor', { etiqueta: 'Optimista: Euríbor + (p.p.)', tipo: 'pct', min: -0.03, max: 0.05 })));
  }

  // ---------- Guardar, comparar, JSON ----------
  function pintarGuardar() {
    const abierto = zonaGuardar.open;
    vaciar(zonaGuardar);
    const guardados = leerGuardados();
    const nombres = Object.keys(guardados).sort((a, b) => a.localeCompare(b, 'es'));
    const estado = h('p', { class: 'campo__ayuda', 'aria-live': 'polite' });
    const nombre = h('input', { type: 'text', id: `${pre}-nombre`, placeholder: 'p. ej. A a 8 años', maxlength: '60' });
    const lista = h('select', { id: `${pre}-guardados` }, nombres.length ? nombres.map((n) => h('option', { value: n }, n)) : h('option', { value: '' }, '(ninguno guardado)'));
    const opcionesComparar = () => [['__actual', 'Lo que hay en pantalla'], ...nombres.map((n) => [n, n])];
    const selComp = (k) => {
      const s = h('select', { 'aria-label': `Escenario ${k + 1} a comparar` }, h('option', { value: '' }, '—'),
        opcionesComparar().map(([v, t]) => h('option', { value: v, selected: comparar[k] === v }, t)));
      s.addEventListener('change', () => { comparar[k] = s.value; pintarComparacion(); });
      return s;
    };
    const zonaComparacion = h('div', { class: 'estr__comparacion' });
    const pintarComparacion = () => {
      vaciar(zonaComparacion);
      const elegidos = comparar.filter(Boolean).map((v) => [v === '__actual' ? 'En pantalla' : v, v === '__actual' ? cfg : guardados[v]]).filter(([, c]) => c);
      if (elegidos.length < 2) { zonaComparacion.append(h('p', { class: 'campo__ayuda' }, 'Elige dos escenarios para verlos lado a lado.')); return; }
      const rs = elegidos.map(([n, c]) => { try { return [n, calcularEstructura(c)]; } catch { return [n, null]; } });
      const anios = Math.max(...rs.map(([, r]) => r?.anios.length ?? 0));
      const fila = (et, f) => h('tr', {}, h('th', { scope: 'row' }, et), rs.map(([, r]) => h('td', {}, r ? f(r) : '—')));
      zonaComparacion.append(h('div', { class: 'tabla-scroll' }, h('table', { class: 'tabla-num estr__mini' },
        h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, ''), rs.map(([n]) => h('th', { scope: 'col' }, n)))),
        h('tbody', {},
          fila('💶 Entregado', (r) => meur(r.kpis.entregado)), fila('🔁 Devuelto', (r) => meur(r.kpis.totalDevuelto)),
          fila('📈 TIR del banco', (r) => pct(r.kpis.tirBanco)), fila('🏦 RAROC año 1', (r) => `${sem(r.kpis.semaforoRaroc)}${pct(r.kpis.raroc1, 1)}`),
          Array.from({ length: anios }, (_, t) => fila(`DSCR año ${t + 1}`, (r) => (r.anios[t] ? `${sem(r.anios[t].semaforos.dscr)}${veces(r.anios[t].dscr)}` : '—')))))));
    };
    const archivo = h('input', { type: 'file', accept: '.json,application/json', hidden: true });
    archivo.addEventListener('change', async () => {
      const f = archivo.files?.[0]; archivo.value = '';
      if (!f) return;
      if (f.size > MAX_BYTES_JSON) { estado.textContent = 'El archivo es demasiado grande (máx. 200 KB).'; return; }
      try { cfg = normalizarConfig(JSON.parse(await f.text())); repintar(); estado.textContent = `Importado «${f.name}».`; } catch { estado.textContent = 'No he podido leer el JSON: ¿es una exportación del estructurador?'; }
    });
    zonaGuardar.append(
      h('summary', {}, '💾 Guardar, comparar y compartir'),
      h('div', { class: 'estr__guardar-cuerpo' },
        h('div', { class: 'campo' }, h('label', { for: nombre.id }, 'Guardar la configuración como escenario'),
          h('div', { class: 'estr__control-fila' }, nombre, h('button', { type: 'button', class: 'button', onclick: () => {
            const n = nombre.value.trim();
            if (!n) { estado.textContent = 'Escribe un nombre.'; return; }
            const g = leerGuardados(); g[n] = clonar(cfg);
            estado.textContent = escribirGuardados(g) ? `Guardado «${n}» en este navegador.` : 'Este navegador no permite guardar (modo privado o almacenamiento bloqueado).';
            pintarGuardar();
          } }, 'Guardar'))),
        h('div', { class: 'campo' }, h('label', { for: lista.id }, 'Escenarios guardados'),
          h('div', { class: 'estr__control-fila' }, lista,
            h('button', { type: 'button', class: 'button', disabled: !nombres.length, onclick: () => { const c = guardados[lista.value]; if (c) { cfg = normalizarConfig(c); repintar(); } } }, 'Cargar'),
            h('button', { type: 'button', class: 'button', disabled: !nombres.length, onclick: () => { const g = leerGuardados(); delete g[lista.value]; escribirGuardados(g); pintarGuardar(); } }, 'Borrar'))),
        h('div', { class: 'campo' }, h('span', { class: 'estr__control-etiqueta' }, 'Comparar dos escenarios'), h('div', { class: 'estr__control-fila' }, selComp(0), selComp(1)), zonaComparacion),
        h('p', { class: 'estr__acciones' },
          h('button', { type: 'button', class: 'button', onclick: () => descargarTexto(`${JSON.stringify(cfg, null, 2)}\n`, 'estructura-financiacion.json', 'application/json;charset=utf-8') }, 'Exportar JSON'),
          h('button', { type: 'button', class: 'button', onclick: () => archivo.click() }, 'Importar JSON'), archivo,
          h('button', { type: 'button', class: 'button', onclick: () => { cfg = clonar(defaults); mensajePropuesta = ''; repintar(); } }, 'Restablecer todo al ejemplo')),
        h('p', { class: 'campo__ayuda' }, 'Se guarda solo en este navegador; nada se envía. Usa ejemplos inventados, no datos de clientes.'),
        estado));
    zonaGuardar.open = abierto;
    pintarComparacion();
  }

  // ---------- Pintado ----------
  const PINTA_PASO = [paso1, paso2, paso3, paso4];
  const VIVO_PASO = [vivoPaso1, vivoPaso2, vivoPaso3, vivoPaso4];
  function pintarSalidas() {
    pintarAlerta(); if (!soloSens) pintarKpis(); pintarDetalle(); programarSensibilidad();
    if (vivo) { vaciar(vivo); if (!res.error) vivo.append(...VIVO_PASO[paso]()); }
  }
  function pintarTodo() {
    if (soloSens) { pintarTodoSens(); return; }
    pintarProgreso(); pintarEscenarios(); pintarGuardar();
    vaciar(zonaPaso).append(
      h('h4', { class: 'estr__paso-titulo' }, `${'①②③④'[paso]} ${PASOS[paso]}`),
      ...PINTA_PASO[paso]().filter(Boolean),
      h('p', { class: 'estr__nav' },
        paso > 0 ? h('button', { type: 'button', class: 'button', onclick: () => { paso--; pintarTodo(); } }, `← ${PASOS[paso - 1]}`) : h('span'),
        paso < PASOS.length - 1 ? h('button', { type: 'button', class: 'button button--acento', onclick: () => { paso++; pintarTodo(); } }, `${PASOS[paso + 1]} →`) : null));
    pintarSalidas();
  }

  function pintarTodoSens() {
    pintarEscenarios(); pintarGuardar();
    const bloque = (k, titulo, contenido) => {
      const d = h('details', { class: 'estr__bloque', open: abiertos[k] }, h('summary', {}, titulo), h('div', { class: 'estr__paso' }, ...contenido.filter(Boolean)));
      d.addEventListener('toggle', () => { abiertos[k] = d.open; });
      return d;
    };
    vaciar(zonaPaso).append(
      h('h4', { class: 'estr__paso-titulo' }, 'Datos de la financiación'),
      h('p', { class: 'campo__ayuda' }, 'Mismo modelo que el estructurador. Cambia los datos y el análisis se recalcula solo.'),
      bloque(0, '① Empresa', paso1()), bloque(1, '② Tramos y covenants', paso2()), bloque(2, '③ Precio, coberturas y banco', paso3()));
    vivo = null; // en este modo no hay salidas por paso
    pintarSalidas();
  }

  // ---------- Gráficas (SVG propio; colores solo con tokens) ----------
  const NS = 'http://www.w3.org/2000/svg';
  const s = (tag, attrs = {}, ...hijos) => {
    const el = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) if (v !== null && v !== undefined) el.setAttribute(k, String(v));
    for (const c of hijos.flat()) if (c) el.append(c instanceof Node ? c : document.createTextNode(String(c)));
    return el;
  };
  function marco(valores, { titulo, formato = (v) => numero(v, 1), cero = true }) {
    const W = 560; const H = 240; const M = { t: 12, r: 12, b: 28, l: 48 };
    const n = res.anios.length;
    const finitos = valores.filter(Number.isFinite);
    let max = Math.max(...finitos, 0); let min = cero ? 0 : Math.min(...finitos);
    if (!(max > min)) max = min + 1;
    max += (max - min) * 0.08;
    const iw = W - M.l - M.r; const ih = H - M.t - M.b;
    const X = (k) => M.l + ((k + 0.5) / n) * iw; // centro de la banda del año k
    const Y = (v) => M.t + ih - ((v - min) / (max - min)) * ih;
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'grafica', role: 'img', 'aria-label': titulo });
    for (let j = 0; j <= 4; j++) {
      const v = min + ((max - min) * j) / 4;
      svg.append(s('line', { x1: M.l, x2: W - M.r, y1: Y(v), y2: Y(v), class: 'grafica__rejilla' }),
        s('text', { x: M.l - 6, y: Y(v), class: 'grafica__eje', 'text-anchor': 'end', 'dominant-baseline': 'middle' }, formato(v)));
    }
    res.anios.forEach((a, k) => svg.append(s('text', { x: X(k), y: H - 8, class: 'grafica__eje', 'text-anchor': 'middle' }, `A${a.anio}`)));
    return { svg, X, Y, iw, n, M, W, H };
  }
  const leyenda = (items) => h('ul', { class: 'leyenda estr__leyenda' }, items.map(([clase, t]) => h('li', {}, h('span', { class: `estr__muestra ${clase}`, 'aria-hidden': 'true' }), t)));
  function graficaDeuda() {
    const acumulado = res.anios.map((a) => res.tramos.reduce((s2, t) => s2 + (a.deudaInicio[t.id] ?? 0), 0));
    const g = marco([...acumulado, ...res.anios.map((a) => a.nocional)], { titulo: 'Deuda viva al inicio de cada año por tramo, apilada, y nocional del swap', formato: (v) => numero(v, 0) });
    const base = res.anios.map(() => 0);
    const paso = g.iw / g.n;
    res.tramos.forEach((t, k) => {
      const arriba = res.anios.map((a, j) => base[j] + (a.deudaInicio[t.id] ?? 0));
      const pts = res.anios.flatMap((_, j) => [[g.X(j) - paso / 2, arriba[j]], [g.X(j) + paso / 2, arriba[j]]]);
      const abajo = res.anios.flatMap((_, j) => [[g.X(j) - paso / 2, base[j]], [g.X(j) + paso / 2, base[j]]]).reverse();
      const d = [...pts, ...abajo].map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${g.Y(y).toFixed(1)}`).join('') + 'Z';
      g.svg.append(s('path', { d, class: `estr__area estr__tramo--${k % 3 + 1}` }, s('title', {}, t.nombre)));
      arriba.forEach((v, j) => { base[j] = v; });
    });
    if (cfg.irs.activo && res.anios.some((a) => a.nocional > 0)) {
      const d = res.anios.map((a, j) => `${j ? 'L' : 'M'}${g.X(j).toFixed(1)},${g.Y(a.nocional).toFixed(1)}`).join('');
      g.svg.append(s('path', { d, class: 'estr__linea estr__linea--swap' }, s('title', {}, 'Nocional del swap')));
    }
    return h('div', {}, g.svg, leyenda([...res.tramos.map((t, k) => [`estr__tramo--${k % 3 + 1}`, t.nombre]), ...(cfg.irs.activo ? [['estr__muestra--swap', 'Nocional IRS']] : [])]));
  }
  function graficaDscr() {
    const lim = res.anios.map((a) => a.limites.dscr);
    // El año de un bullet (DSCR sin el bullet) puede salir muy alto: la escala se limita a los
    // demás años y esa barra se corta con su valor escrito encima.
    const normales = res.anios.filter((a) => !a.dscrNota).map((a) => a.dscr).filter(Number.isFinite);
    const tope = normales.length ? Math.max(...normales, ...lim.filter(Number.isFinite)) * 1.15 : Infinity;
    const g = marco([...res.anios.map((a) => Math.min(a.dscr, tope)), ...lim], { titulo: 'DSCR de cada año en barras y covenant mínimo en línea', formato: (v) => `${numero(v, 1)}x` });
    const ancho = (g.iw / g.n) * 0.6;
    res.anios.forEach((a, j) => {
      if (!Number.isFinite(a.dscr)) return;
      const v = Math.min(a.dscr, tope);
      g.svg.append(s('rect', { x: g.X(j) - ancho / 2, y: g.Y(v), width: ancho, height: Math.max(0, g.Y(0) - g.Y(v)), class: `estr__barra-dscr estr__sem--${a.semaforos.dscr ?? 'nd'}` },
        s('title', {}, `Año ${a.anio}: ${veces(a.dscr)}${a.dscrNota ? ' (sin bullet)' : ''}`)));
      if (a.dscr > tope) g.svg.append(s('text', { x: g.X(j), y: g.Y(v) + 12, class: 'grafica__eje', 'text-anchor': 'middle' }, `↑${veces(a.dscr, 1)}`));
    });
    if (lim.some(Number.isFinite)) {
      const paso = g.iw / g.n;
      const d = res.anios.flatMap((a, j) => (Number.isFinite(a.limites.dscr) ? [[g.X(j) - paso / 2, a.limites.dscr], [g.X(j) + paso / 2, a.limites.dscr]] : []))
        .map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${g.Y(y).toFixed(1)}`).join('');
      g.svg.append(s('path', { d, class: 'estr__linea estr__linea--covenant' }, s('title', {}, 'Covenant DSCR mínimo')));
    }
    return h('div', {}, g.svg, leyenda([['estr__sem--ok', 'DSCR 🟢'], ['estr__sem--justo', 'DSCR 🟡'], ['estr__sem--incumple', 'DSCR 🔴'], ['estr__muestra--covenant', 'Covenant mínimo']]));
  }
  function graficaMargen() {
    const tramos = res.tramos.slice(0, 3);
    const todos = res.anios.flatMap((a) => tramos.map((t) => a.margen[t.id]));
    const g = marco(todos, { titulo: 'Margen de cada tramo por año (escalones de la rejilla)', formato: (v) => `${numero(v * 100, 2)}%`, cero: false });
    const paso = g.iw / g.n;
    tramos.forEach((t, k) => {
      const d = res.anios.flatMap((a, j) => [[g.X(j) - paso / 2, a.margen[t.id]], [g.X(j) + paso / 2, a.margen[t.id]]])
        .map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${g.Y(y).toFixed(1)}`).join('');
      g.svg.append(s('path', { d, class: `estr__linea estr__linea--${k + 1}` }, s('title', {}, t.nombre)));
    });
    return h('div', {}, g.svg, leyenda(tramos.map((t, k) => [`estr__tramo--${k + 1}`, t.nombre])));
  }

  // ---------- Importar datos desde un archivo (D-059) ----------
  /**
   * Excel (.xlsx) o CSV con la plantilla de la operación (o una hoja con los nombres de los campos):
   * solo se aplican los campos que trae el archivo; lo demás (tramos extra, series año a año…) se
   * mantiene. Un .json exportado con «Exportar JSON» trae la configuración completa. Todo se lee
   * en el navegador.
   */
  function bloqueImportar() {
    const mensaje = h('div', { class: 'importar__mensaje', 'aria-live': 'polite' });
    const archivo = h('input', { type: 'file', id: `${pre}-importar`, accept: '.xlsx,.csv,.txt,.json,text/csv,application/json,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    archivo.addEventListener('change', async () => {
      const f = archivo.files?.[0];
      archivo.value = '';
      if (!f) return;
      vaciar(mensaje);
      try {
        if (f.size > MAX_BYTES_EXTRACTO) throw new Error('El archivo supera 5 MB.');
        const bytes = new Uint8Array(await f.arrayBuffer());
        const avisos = []; let resumen; let listaCambios = [];
        if (/\.json$/i.test(f.name) || bytes[0] === 0x7b) {
          let datos;
          try { datos = JSON.parse(new TextDecoder('utf-8').decode(bytes)); } catch { throw new Error('El JSON no se puede leer: ¿es una exportación del estructurador?'); }
          cfg = normalizarConfig(datos);
          resumen = `Configuración completa importada de «${f.name}».`;
        } else {
          const d = await importarDatos(op, f.name, bytes);
          const { valores, errores } = leerCampos(op.campos, { ...op.textosDe(cfg), ...d.textos });
          const validos = d.reconocidos.filter((id) => !errores[id]);
          for (const id of d.reconocidos) {
            if (errores[id]) avisos.push(`⚠️ ${op.campos.find((c) => c.id === id).etiqueta}: ${errores[id]}. Se mantiene el valor actual.`);
          }
          if (!validos.length) throw new Error('Ningún campo del archivo tiene un valor válido.');
          const antes = op.textosDe(cfg);
          cfg = op.aplicarCampos(cfg, valores, validos);
          const despues = op.textosDe(cfg);
          const cambiados = validos.filter((id) => String(antes[id] ?? '').trim() !== String(despues[id] ?? '').trim());
          const campo = (id) => op.campos.find((c) => c.id === id);
          const corto = (id, t) => (['serie', 'lineas'].includes(campo(id).tipo) ? String(t).split(/\r?\n|;\s*/).filter(Boolean).join(' · ') : t);
          resumen = cambiados.length
            ? `${cambiados.length} ${cambiados.length === 1 ? 'dato cambiado' : 'datos cambiados'} desde «${f.name}» (${validos.length} campos leídos; lo que no trae el archivo se mantiene):`
            : `«${f.name}» se ha leído (${validos.length} campos), pero trae los mismos valores que ya había: no ha cambiado nada.`;
          if (!cambiados.length) avisos.push('⚠️ Si lo has editado en Excel, guárdalo (Ctrl+S) antes de subirlo y sube ese mismo archivo.');
          listaCambios = cambiados.map((id) => `${campo(id).etiqueta}: ${corto(id, antes[id])} → ${corto(id, despues[id])}`);
          // La lista de campos que no vienen es larga aquí; el resumen ya dice que se mantienen.
          avisos.push(...d.avisos.filter((a) => !/en el archivo: se mantiene su valor actual/.test(a)));
        }
        mensajePropuesta = '';
        repintar();
        mensaje.append(h('p', {}, `${listaCambios.length || /^Config/.test(resumen) ? '✓' : 'ℹ️'} ${resumen}`),
          ...[listaCambios.length ? h('ul', { class: 'importar__cambios' }, listaCambios.map((a) => h('li', {}, a))) : null,
            avisos.length ? h('ul', { class: 'avisos' }, avisos.map((a) => h('li', {}, a))) : null].filter(Boolean));
      } catch (e) {
        mensaje.append(h('p', { class: 'error' }, e.message));
      }
    });
    return h('details', { class: 'estr__bloque estr__importar' },
      h('summary', {}, '📥 Importar datos desde un archivo (Excel, CSV o JSON)'),
      h('div', { class: 'estr__guardar-cuerpo' },
        h('div', { class: 'campo' }, h('label', { for: archivo.id }, 'Archivo .xlsx, .csv o .json'), archivo),
        h('p', { class: 'estr__acciones' },
          h('button', { type: 'button', class: 'button button--mini', onclick: () => descargarTexto(plantillaOperacionXlsx(op, op.textosDe(cfg)), `plantilla-${op.id}.xlsx`, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet') }, 'Descargar plantilla con los datos actuales (Excel)'),
          h('button', { type: 'button', class: 'button button--mini', onclick: () => descargarTexto(plantillaOperacion(op, op.textosDe(cfg)), `plantilla-${op.id}.csv`) }, 'CSV'),
          h('button', { type: 'button', class: 'button button--mini', onclick: () => descargarTexto(`${JSON.stringify(cfg, null, 2)}\n`, 'estructura-financiacion.json', 'application/json;charset=utf-8') }, 'Exportar todo (JSON)')),
        h('small', { class: 'campo__ayuda' },
          'Excel o CSV: descarga la plantilla (cada fila trae el dato a incluir, su explicación y su formato), rellena la columna «Importe / dato» y súbela (también vale una hoja propia con el nombre de cada campo y su valor al lado). Solo se cambian los campos que traiga el archivo. ',
          'La plantilla lleva los datos principales (tramos A y B, supuestos iguales todos los años); para guardar y recuperar todo (tramos extra, series año a año, IRS…) usa el JSON. ',
          'El archivo se lee en tu navegador y no se envía ni se guarda.'),
        mensaje));
  }

  // ---------- Montaje ----------
  vaciar(contenedor).append(
    h('header', { class: 'op__cabecera' },
      chipCategoria(op.categoria, nombreCategoria(op.categoria)),
      h('h3', { class: 'op__titulo' }, op.titulo, op.tituloIngles ? h('span', { class: 'op__en' }, ` (${op.tituloIngles})`) : null),
      h('p', { class: 'op__resumen' }, op.resumen),
      h('p', { class: 'op__acciones' },
        h('a', { href: `#ficha=${encodeURIComponent(op.ficha)}` }, '📘 Ver teoría'), ' · ',
        h('button', { type: 'button', class: 'button button--mini', onclick: () => { cfg = clonar(defaults); mensajePropuesta = ''; paso = 0; repintar(); } }, '↺ Restablecer ejemplo'),
        soloSens ? ' · ' : null, soloSens ? botonTransferir(OP_ESTRUCTURADOR, '📐 Abrir en el estructurador completo') : null)),
    h('p', { class: 'aviso' }, AVISO_ESTUDIO),
    raiz);
  if (soloSens) raiz.classList.add('estr--sens');
  const zonaImportar = bloqueImportar();
  raiz.append(...(soloSens ? [zonaImportar, zonaEscenario, zonaAlerta] : [zonaProgreso, zonaImportar, zonaEscenario, zonaAlerta, zonaKpis]),
    h('div', { class: 'estr__cuerpo' }, zonaPaso, zonaDetalle), zonaGuardar);
  repintar();

  // Euríbor de Históricos (si hay datos): se ofrece en «Actual» sin cambiar el ejemplo.
  cargarHistoricos().then((d) => {
    const series = d?.series ?? [];
    const datos = {};
    for (const plazo of ['1M', '3M', '6M', '12M']) {
      const se = series.find((x) => x.id === `euribor-${plazo.toLowerCase()}`);
      const ult = se?.puntos?.at(-1);
      if (ult && Number.isFinite(ult[1])) datos[plazo] = { fecha: ult[0], valor: ult[1] / 100 };
    }
    if (Object.keys(datos).length) { euriborDatos = datos; if (paso === 2 || soloSens) pintarTodo(); }
  }).catch(() => {});
}
