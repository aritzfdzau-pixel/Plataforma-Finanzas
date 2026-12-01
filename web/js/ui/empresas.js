// Buscador de empresas (D-043): prepara enlaces a eInforma, Axesor, BORME, CNMV y Registradores.
// No descarga ni guarda nada; lo escrito solo sale del navegador al pulsar un enlace.
import { h, vaciar } from './dom.js';
import { enlacesEmpresa, esCifValido, FUENTES_EMPRESAS } from '../lib/empresas.js';
import { SECCIONES_CNAE, PROVINCIAS, SEGMENTOS, MAX_LISTADO, filtrarEmpresas, segmentoDe, empresasDesdeFilas } from '../lib/sectores.js';
import { leerFilasCsv, leerFilasXlsx, MAX_BYTES_EXTRACTO } from '../lib/extracto.js';
import { leerNumero, eur, numero } from '../lib/formato.js';
import { fechaEs } from '../lib/divisas.js';

/** Copia al portapapeles (si el navegador lo permite) y devuelve si lo ha conseguido. */
async function copiar(texto) {
  try { await navigator.clipboard.writeText(texto); return true; } catch { return false; }
}

export function pintarBuscadorEmpresas(contenedor, inicial = '') {
  vaciar(contenedor);
  const resultados = h('div', { class: 'empresas__resultados', 'aria-live': 'polite' });
  const estado = h('p', { class: 'campo__lectura', 'aria-live': 'polite' });
  const input = h('input', { id: 'empresa-termino', type: 'search', autocomplete: 'off', spellcheck: 'false', placeholder: 'Nombre de la empresa o NIF (p. ej. B12345674)', value: inicial });

  const pintar = () => {
    vaciar(resultados);
    const t = input.value.trim();
    estado.textContent = !t ? '' : esCifValido(t) ? 'NIF de sociedad válido: se añade el enlace directo a la ficha.' : 'Se buscará por nombre.';
    const enlaces = enlacesEmpresa(t);
    if (!enlaces.length) { resultados.append(h('p', { class: 'vacio' }, 'Escribe al menos 2 caracteres.')); return; }
    resultados.append(h('ul', { class: 'empresas__lista' }, enlaces.map((e) => {
      const abrir = async (ev) => {
        if (e.modo !== 'copiar') return; // el enlace directo se abre tal cual
        ev.preventDefault();
        const ok = await copiar(e.termino);
        window.open(e.url, '_blank', 'noopener,noreferrer');
        estado.textContent = ok ? `«${e.termino}» copiado: pégalo en el buscador de ${e.nombre} (Ctrl+V).` : `Copia «${e.termino}» y pégalo en el buscador de ${e.nombre}.`;
      };
      return h('li', { class: 'empresas__fuente' },
        h('div', {},
          h('strong', {}, e.nombre), ' ', h('span', { class: 'chip' }, e.tipo),
          h('small', { class: 'campo__ayuda' }, ` ${e.acceso}`),
          h('p', { class: 'empresas__desc' }, e.nota ? `${e.nota}. ` : '', e.descripcion)),
        h('a', { class: 'button', href: e.url, target: '_blank', rel: 'noopener noreferrer', onclick: abrir },
          e.modo === 'copiar' ? `Abrir ${e.nombre} y copiar` : `Abrir ficha en ${e.nombre}`));
    })));
  };

  input.addEventListener('input', () => {
    pintar();
    history.replaceState(null, '', input.value.trim() ? `#empresa=${encodeURIComponent(input.value.trim())}` : '#empresa');
  });

  contenedor.append(
    h('header', { class: 'op__cabecera' },
      h('span', { class: 'chip cat cat--empresas' }, 'Empresas'),
      h('h3', { class: 'op__titulo', tabindex: '-1' }, 'Buscador de empresas', h('span', { class: 'op__en' }, ' (company lookup)')),
      h('p', { class: 'op__resumen' }, `Abre la búsqueda en ${FUENTES_EMPRESAS.map((f) => f.nombre).join(', ')}. La web no descarga ni guarda datos de estas fuentes.`)),
    h('p', { class: 'aviso' }, 'Lo que escribas sale de tu navegador solo cuando pulsas un enlace, y llega a la web elegida. No busques aquí empresas clientes de tu entidad: usa los accesos corporativos que os da el banco.'),
    h('div', { class: 'campo' }, h('label', { for: 'empresa-termino' }, 'Empresa (nombre o NIF)'), input, estado),
    resultados,
    h('p', { class: 'campo__ayuda' }, 'Con las cuentas anuales que encuentres puedes rellenar el ',
      h('a', { href: '#op=analisis-estados-financieros' }, 'Análisis de estados financieros'), ' y el ',
      h('a', { href: '#op=circulante-nof' }, 'Circulante y NOF'), '.'));
  contenedor.append(pintarExplorador());
  pintar();
  input.focus();
}

// ------------------------------------------------------------------------------------
// Explorador por sector (CNAE), provincia y segmento (D-053)
// ------------------------------------------------------------------------------------
const promesas = {};
/** Listados publicados cada día: Wikidata (datos/empresas.json) y BORME (datos/borme.json); null si no están. */
const ARCHIVOS = {
  diario: () => fetch('../datos/empresas.json'),
  borme: () => fetch('../datos/borme.json'),
};
function cargarListado(fuente) {
  promesas[fuente] ??= ARCHIVOS[fuente]().then((r) => (r.ok ? r.json() : null)).catch(() => null);
  return promesas[fuente];
}

const seleccion = (id, etiqueta, opciones) => h('div', { class: 'campo' },
  h('label', { for: id }, etiqueta),
  h('select', { id }, opciones.map(([v, t]) => h('option', { value: v }, t))));

function pintarExplorador() {
  const estado = { fuente: 'diario', propias: null, nombrePropio: '' };
  const resultado = h('div', { class: 'explorador__resultado', 'aria-live': 'polite' });
  const avisoArchivo = h('div', { class: 'importar__mensaje', 'aria-live': 'polite' });
  const archivo = h('input', { type: 'file', id: 'explorador-archivo', accept: '.xlsx,.csv,.txt,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const bloqueArchivo = h('div', { class: 'campo', hidden: true },
    h('label', { for: archivo.id }, 'Tu archivo (.xlsx o .csv)'), archivo,
    h('small', { class: 'campo__ayuda' }, 'Columnas reconocidas: «Nombre» (o «Razón social»), «CNAE», «Provincia», «Facturación» (o «Importe neto de la cifra de negocios»; si dice «miles», se multiplica), «Empleados» y «Web». Se lee y se filtra en tu navegador: no se envía ni se guarda.'),
    avisoArchivo);
  const fuente = seleccion('explorador-fuente', 'Fuente', [['diario', 'Listado diario (Wikidata, abierto)'], ['borme', 'Altas y cambios en el BORME (3 semanas)'], ['propio', 'Mi archivo (Excel o CSV)']]);
  const soloNuevas = h('input', { type: 'checkbox', id: 'explorador-nuevas' });
  const bloqueNuevas = h('div', { class: 'campo campo--casilla', hidden: true },
    h('label', { for: soloNuevas.id }, soloNuevas, ' Solo sociedades nuevas (constituciones)'));
  const seccion = seleccion('explorador-seccion', 'Sector (sección CNAE)', [['', 'Todos los sectores'], ...SECCIONES_CNAE.map((x) => [x.letra, `${x.letra} · ${x.nombre}`])]);
  const division = seleccion('explorador-division', 'División CNAE (2 dígitos)', [['', 'Todas']]);
  const provincia = seleccion('explorador-provincia', 'Provincia', [['', 'Todas las provincias'], ...PROVINCIAS.map((x) => [x.codigo, x.nombre])]);
  const segmento = seleccion('explorador-segmento', 'Segmento', [['', 'Todos los segmentos'], ...SEGMENTOS.map((x) => [x.id, `${x.nombre} (${rango(x)})`])]);
  const sel = (bloque) => bloque.querySelector('select');

  const repintarDivisiones = () => {
    const s = SECCIONES_CNAE.find((x) => x.letra === sel(seccion).value);
    const opciones = [['', 'Todas']];
    if (s) for (let d = s.desde; d <= s.hasta; d++) opciones.push([String(d).padStart(2, '0'), String(d).padStart(2, '0')]);
    vaciar(sel(division)).append(...opciones.map(([v, t]) => h('option', { value: v }, t)));
    division.hidden = !s;
  };

  const pintarListado = async () => {
    vaciar(resultado);
    let empresas; let origen;
    if (estado.fuente === 'propio') {
      if (!estado.propias) { resultado.append(h('p', { class: 'vacio' }, 'Elige tu archivo para ver el listado.')); return; }
      empresas = estado.propias; origen = h('span', { class: 'chip' }, `tu archivo: ${estado.nombrePropio}`);
    } else {
      resultado.append(h('p', { class: 'vacio' }, 'Cargando el listado diario…'));
      const datos = await cargarListado(estado.fuente);
      vaciar(resultado);
      if (!datos) { resultado.append(h('p', { class: 'vacio' }, 'Listado diario no disponible todavía (se publica cada día a partir de las 08:00).')); return; }
      empresas = datos.empresas;
      const dia = fechaEs(String(datos.generado ?? '').slice(0, 10));
      origen = h('span', { class: 'chip' }, estado.fuente === 'borme'
        ? `datos abiertos (BOE – BORME) · del ${fechaEs(datos.desde)} al ${dia}`
        : `datos abiertos (Wikidata, CC0) · ${dia}`);
    }
    const borme = estado.fuente === 'borme';
    const filtro = {
      seccion: sel(seccion).value, division: sel(division).value, provincia: sel(provincia).value,
      segmento: borme ? '' : sel(segmento).value, acto: borme && soloNuevas.checked ? 'constitucion' : '',
    };
    const { total, empresas: lista } = filtrarEmpresas(empresas, filtro);
    const criterio = borme ? 'las más recientes' : 'de mayor facturación';
    resultado.append(h('p', { class: 'explorador__total' }, origen, ` ${total ? `${numero(lista.length, 0)} de ${numero(total, 0)} empresas` : 'Ninguna empresa con estos filtros.'}${total > MAX_LISTADO ? ` (las ${MAX_LISTADO} ${criterio})` : ''}`));
    if (estado.fuente === 'diario' && total < MAX_LISTADO) {
      resultado.append(h('p', { class: 'campo__ayuda' }, 'Wikidata recoge sobre todo empresas medianas y grandes conocidas; para completar el sector, prueba el BORME, usa tu archivo o busca en eInforma o Axesor (arriba).'));
    }
    if (borme) {
      resultado.append(h('p', { class: 'campo__ayuda' }, 'Sociedades con algún acto inscrito en el Registro Mercantil en las últimas tres semanas (provincia del registro). El BORME no publica la facturación: aquí no se filtra por segmento. El sector solo aparece si el propio anuncio cita el CNAE; filtrar por sector deja fuera a las que no lo citan. ⚠️ Pendiente de verificar: cobertura del CNAE en los anuncios.'));
    }
    if (!lista.length) return;
    resultado.append(h('ol', { class: 'explorador__lista' }, lista.map((e) => filaEmpresa(e))));
  };

  for (const b of [seccion, division, provincia, segmento]) sel(b).addEventListener('change', () => { if (b === seccion) repintarDivisiones(); pintarListado(); });
  soloNuevas.addEventListener('change', () => pintarListado());
  sel(fuente).addEventListener('change', () => {
    estado.fuente = sel(fuente).value;
    bloqueArchivo.hidden = estado.fuente !== 'propio';
    bloqueNuevas.hidden = estado.fuente !== 'borme';
    sel(segmento).disabled = estado.fuente === 'borme';
    pintarListado();
  });
  archivo.addEventListener('change', async () => {
    const f = archivo.files?.[0]; archivo.value = '';
    if (!f) return;
    vaciar(avisoArchivo);
    try {
      if (f.size > MAX_BYTES_EXTRACTO) throw new Error('El archivo supera 5 MB.');
      const bytes = new Uint8Array(await f.arrayBuffer());
      const ext = f.name.toLowerCase().split('.').pop();
      if (ext === 'xls') throw new Error('Los .xls antiguos no se pueden leer sin librerías: guárdalo como .xlsx o .csv.');
      let filas;
      if (ext === 'xlsx' || (bytes[0] === 0x50 && bytes[1] === 0x4b)) filas = await leerFilasXlsx(bytes);
      else {
        let texto;
        try { texto = new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { texto = new TextDecoder('windows-1252').decode(bytes); }
        ({ filas } = leerFilasCsv(texto));
      }
      const r = empresasDesdeFilas(filas, leerNumero);
      estado.propias = r.empresas; estado.nombrePropio = f.name;
      avisoArchivo.append(h('p', {}, `✓ ${numero(r.empresas.length, 0)} empresas leídas de «${f.name}».`), r.avisos.length ? h('ul', { class: 'avisos' }, r.avisos.map((a) => h('li', {}, a))) : '');
      pintarListado();
    } catch (e) {
      avisoArchivo.append(h('p', { class: 'error' }, e.message));
    }
  });
  repintarDivisiones();
  pintarListado();
  return h('section', { class: 'explorador' },
    h('h4', { class: 'explorador__titulo' }, 'Explorar empresas por sector, provincia y segmento'),
    h('div', { class: 'explorador__filtros' }, fuente, seccion, division, provincia, segmento),
    bloqueNuevas, bloqueArchivo,
    h('p', { class: 'campo__ayuda' }, 'Segmentos por facturación anual según la Recomendación 2003/361/CE de la UE (y gran corporación a partir de 250 M€); sin facturación, por empleados con los mismos umbrales. Criterio público, no el de ninguna entidad.'),
    resultado);
}

const rango = (s) => (s.facturacion[1] === Infinity ? `> ${numero(s.facturacion[0] / 1e6, 0)} M€` : `${numero(s.facturacion[0] / 1e6, 0)}–${numero(s.facturacion[1] / 1e6, 0)} M€`);

const ACTOS_BORME = {
  extincion: 'extinción', concurso: 'situación concursal', disolucion: 'disolución', constitucion: 'constitución',
  fusion: 'fusión o escisión', capital: 'cambio de capital', domicilio: 'cambio de domicilio', objeto: 'cambio de objeto social', cargos: 'cambio de cargos',
};
/** Enlace al boletín de la provincia en el BOE a partir de su identificador («BORME-A-2026-229-02»). */
const enlaceBorme = (id) => (/^BORME-A-\d{4}-\d+-\d+$/.test(id ?? '')
  ? h('a', { class: 'explorador__fuente', href: `https://www.boe.es/diario_borme/txt.php?id=${id}`, target: '_blank', rel: 'noopener noreferrer' }, 'Anuncio en el BORME')
  : '');

/** Una empresa del listado: el nombre despliega dos acciones (web y contacto). */
function filaEmpresa(e) {
  const seg = segmentoDe(e);
  const prov = PROVINCIAS.find((p) => p.codigo === e.provincia)?.nombre;
  const contacto = enlacesEmpresa(e.nombre)[0]; // eInforma: ficha con domicilio y datos de contacto
  const copiarYAbrir = async (ev) => {
    if (contacto.modo !== 'copiar') return;
    ev.preventDefault();
    try { await navigator.clipboard.writeText(contacto.termino); } catch { /* sin portapapeles */ }
    window.open(contacto.url, '_blank', 'noopener,noreferrer');
  };
  const datos = [
    e.seccion ? `CNAE ${e.division ?? e.seccion}` : null, prov,
    Number.isFinite(e.facturacion) ? `${eur(e.facturacion, 0)}${e.anio ? ` (${e.anio})` : ''}` : null,
    Number.isFinite(e.empleados) ? `${numero(e.empleados, 0)} empleados` : null,
    e.fecha ? `BORME ${fechaEs(e.fecha)}: ${(e.actos ?? []).map((a) => ACTOS_BORME[a] ?? a).join(', ') || 'otros actos'}` : null,
    seg ? `${seg.nombre}${seg.por === 'empleados' ? ' (por empleados)' : ''}` : (e.fecha ? null : 'segmento sin datos'),
  ].filter(Boolean).join(' · ');
  return h('li', { class: 'explorador__empresa' },
    h('details', {},
      h('summary', {}, h('span', { class: 'explorador__nombre' }, e.nombre), h('small', { class: 'explorador__datos' }, datos)),
      h('div', { class: 'explorador__acciones' },
        e.web
          ? h('a', { class: 'button button--mini', href: e.web, target: '_blank', rel: 'noopener noreferrer' }, 'Ir a su página web')
          : h('span', { class: 'campo__ayuda' }, 'Sin web registrada'),
        h('a', { class: 'button button--mini', href: contacto.url, target: '_blank', rel: 'noopener noreferrer', onclick: copiarYAbrir },
          `Datos de contacto (${contacto.nombre})`),
        e.wikidata ? h('a', { class: 'explorador__fuente', href: e.wikidata, target: '_blank', rel: 'noopener noreferrer' }, 'Ficha en Wikidata') : '',
        enlaceBorme(e.borme))));
}
