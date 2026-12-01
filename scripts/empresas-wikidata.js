// Listado diario de empresas españolas desde Wikidata (D-053). Funciones puras: las usa
// scripts/descargar-empresas.js y las prueban los tests. Wikidata es una base abierta (CC0).
//
// Se toman las empresas con sede en España (P17 = España) que tienen al menos un dato útil para
// filtrar: sector con código NACE (P452 → P4496), facturación en euros (P2139) o empleados (P1128).
// La provincia sale del código INE del municipio de la sede (P159 → P772: 2 primeras cifras).
// NACE Rev. 2 = CNAE-2009 a nivel de sección y división.

export const ENDPOINT_WIKIDATA = 'https://query.wikidata.org/sparql';
export const EUR = 'http://www.wikidata.org/entity/Q4916';

const EMPRESA_ES = '?e wdt:P17 wd:Q29.';
/** Consultas SPARQL (separadas para no agotar el tiempo del servicio). */
export const CONSULTAS = Object.freeze({
  // Sin comprobar «es una empresa» (P31/P279*): agota el tiempo del servicio; tener sector ya lo indica.
  sectores: `SELECT ?e ?nace WHERE { ${EMPRESA_ES} ?e wdt:P452 ?ind. ?ind wdt:P279?/wdt:P4496 ?nace. }`,
  facturacion: `SELECT ?e ?v ?u ?t WHERE { ${EMPRESA_ES} ?e p:P2139 ?st. ?st psv:P2139 ?q. ?q wikibase:quantityAmount ?v; wikibase:quantityUnit ?u. OPTIONAL { ?st pq:P585 ?t } }`,
  empleados: `SELECT ?e ?v ?t WHERE { ${EMPRESA_ES} ?e p:P1128 ?st. ?st ps:P1128 ?v. OPTIONAL { ?st pq:P585 ?t } }`,
});

/** Consulta de detalles (nombre, web, municipio de la sede, disolución) para un lote de QID. */
export function consultaDetalles(qids) {
  const valores = qids.map((q) => `wd:${q}`).join(' ');
  return `SELECT ?e ?es ?en ?web ?ine ?fin WHERE { VALUES ?e { ${valores} }
    OPTIONAL { ?e rdfs:label ?es. FILTER(LANG(?es) = "es") } OPTIONAL { ?e rdfs:label ?en. FILTER(LANG(?en) = "en") }
    OPTIONAL { ?e wdt:P856 ?web } OPTIONAL { ?e wdt:P159/wdt:P131?/wdt:P772 ?ine } OPTIONAL { ?e wdt:P576 ?fin } }`;
}

const qid = (uri) => /Q\d+$/.exec(String(uri ?? ''))?.[0] ?? null;
const valor = (b, k) => b[k]?.value ?? null;

/** Código NACE de Wikidata («C», «29», «35.1», «79.11») → { seccion, division }. */
export function naceACnae(codigo, seccionDeDivision) {
  const t = String(codigo ?? '').trim().toUpperCase();
  if (/^[A-U]$/.test(t)) return { seccion: t, division: null };
  const m = /^(\d{2})(?:\.\d{1,2})?$/.exec(t);
  if (!m) return null;
  const seccion = seccionDeDivision(m[1]);
  return seccion ? { seccion, division: m[1] } : null;
}

/** El dato más reciente (por fecha de referencia; sin fecha, el último) de cada empresa. */
function ultimoPorEmpresa(filas, extraer) {
  const mapa = new Map();
  for (const b of filas) {
    const id = qid(valor(b, 'e')); const dato = extraer(b);
    if (!id || !dato) continue;
    const previo = mapa.get(id);
    if (!previo || (dato.fecha ?? '') >= (previo.fecha ?? '')) mapa.set(id, dato);
  }
  return mapa;
}

/**
 * Une los resultados de las consultas en el listado publicado.
 * @param {{ sectores, facturacion, empleados, detalles }} r  bindings de SPARQL de cada consulta
 * @returns {{ empresas: Array, resumen: object }}
 */
export function construirEmpresas(r, seccionDeDivision) {
  // Sector: el código más específico (división antes que sección).
  const sectores = new Map();
  for (const b of r.sectores ?? []) {
    const id = qid(valor(b, 'e')); const c = naceACnae(valor(b, 'nace'), seccionDeDivision);
    if (!id || !c) continue;
    const previo = sectores.get(id);
    if (!previo || (!previo.division && c.division)) sectores.set(id, c);
  }
  let otrasDivisas = 0;
  const facturacion = ultimoPorEmpresa(r.facturacion ?? [], (b) => {
    const v = Number(valor(b, 'v'));
    if (valor(b, 'u') !== EUR) { otrasDivisas++; return null; }
    return Number.isFinite(v) && v >= 0 ? { valor: v, fecha: valor(b, 't')?.slice(0, 10) ?? null } : null;
  });
  const empleados = ultimoPorEmpresa(r.empleados ?? [], (b) => {
    const v = Number(valor(b, 'v'));
    return Number.isFinite(v) && v >= 0 ? { valor: Math.round(v), fecha: valor(b, 't')?.slice(0, 10) ?? null } : null;
  });
  const detalles = new Map();
  for (const b of r.detalles ?? []) {
    const id = qid(valor(b, 'e'));
    if (!id) continue;
    const d = detalles.get(id) ?? { nombre: null, web: null, provincia: null, disuelta: false };
    d.nombre ??= valor(b, 'es') ?? valor(b, 'en');
    const web = valor(b, 'web');
    if (!d.web && web && /^https?:\/\//i.test(web)) d.web = web;
    const ine = valor(b, 'ine');
    if (!d.provincia && /^\d{5}$/.test(ine ?? '')) d.provincia = ine.slice(0, 2);
    if (valor(b, 'fin')) d.disuelta = true;
    detalles.set(id, d);
  }
  const ids = new Set([...sectores.keys(), ...facturacion.keys(), ...empleados.keys()]);
  const empresas = [];
  let disueltas = 0; let sinNombre = 0;
  for (const id of ids) {
    const d = detalles.get(id);
    if (!d?.nombre || /^Q\d+$/.test(d.nombre)) { sinNombre++; continue; }
    if (d.disuelta) { disueltas++; continue; }
    const s = sectores.get(id); const f = facturacion.get(id); const m = empleados.get(id);
    empresas.push({
      id, nombre: d.nombre, seccion: s?.seccion ?? null, division: s?.division ?? null, provincia: d.provincia,
      facturacion: f?.valor ?? null, anio: f?.fecha ? Number(f.fecha.slice(0, 4)) : null, empleados: m?.valor ?? null,
      web: d.web, wikidata: `https://www.wikidata.org/wiki/${id}`,
    });
  }
  empresas.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  return {
    empresas,
    resumen: {
      total: empresas.length, conSector: empresas.filter((e) => e.seccion).length, conProvincia: empresas.filter((e) => e.provincia).length,
      conFacturacion: empresas.filter((e) => e.facturacion !== null).length, conEmpleados: empresas.filter((e) => e.empleados !== null).length,
      conWeb: empresas.filter((e) => e.web).length, disueltas, sinNombre, facturacionOtrasDivisas: otrasDivisas,
    },
  };
}
