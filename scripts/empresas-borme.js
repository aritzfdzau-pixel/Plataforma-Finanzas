// Empresas con actos inscritos en el BORME (Sección Primera), desde la API de datos abiertos del
// BOE (D-054). Funciones puras: las usa scripts/descargar-borme.js y las prueban los tests.
//
// Cada día hábil el BORME publica, por provincia del Registro Mercantil, los actos inscritos
// (constituciones, nombramientos, cambios de domicilio, disoluciones…). De cada anuncio solo se
// guarda el nombre de la sociedad, la provincia, la fecha, el tipo de acto y el CNAE si el propio
// anuncio lo escribe. NUNCA se guardan nombres de personas (administradores, socios): están en el
// texto del anuncio, pero no se copian. Sin facturación: el BORME no la publica.

export const API_SUMARIO = 'https://www.boe.es/datosabiertos/api/borme/sumario/';
export const DIAS_VENTANA = 21; // tres semanas (unos 15 boletines): el archivo crece ~0,4 MB por boletín

/** Tipos de acto reconocidos (por orden de importancia para el listado). */
export const ACTOS = Object.freeze([
  { id: 'extincion', nombre: 'Extinción', re: /\bExtinci[oó]n\b/ },
  { id: 'concurso', nombre: 'Situación concursal', re: /\bSituaci[oó]n concursal\b|\bConcurso\b/ },
  { id: 'disolucion', nombre: 'Disolución', re: /\bDisoluci[oó]n\b/ },
  { id: 'constitucion', nombre: 'Constitución', re: /\bConstituci[oó]n\b/ },
  { id: 'fusion', nombre: 'Fusión o escisión', re: /\bFusi[oó]n\b|\bEscisi[oó]n\b/ },
  { id: 'capital', nombre: 'Cambio de capital', re: /\b(?:Ampliaci[oó]n|Reducci[oó]n) de capital\b/ },
  { id: 'domicilio', nombre: 'Cambio de domicilio', re: /\bCambio de domicilio social\b/ },
  { id: 'objeto', nombre: 'Cambio de objeto social', re: /\b(?:Ampliaci[oó]n|Cambio) del? objeto social\b/ },
  { id: 'cargos', nombre: 'Cambio de cargos', re: /\bNombramientos\b|\bCeses\/Dimisiones\b|\bRevocaciones\b|\bReelecciones\b/ },
]);
const PRIORIDAD = new Map(ACTOS.map((a, k) => [a.id, k]));

/** Formas jurídicas de sociedad al final del nombre (solo se guardan sociedades). */
const FORMA = /\b(?:S\.?\s?L\.?\s?(?:U|L|N\.?E|P)?\.?|S\.?\s?A\.?\s?(?:U|L)?\.?|SOCIEDAD (?:LIMITADA|AN[OÓ]NIMA)(?: (?:UNIPERSONAL|LABORAL|PROFESIONAL|NUEVA EMPRESA))?|S\.?\s?COOP\.?(?:\s?\w+)?|SOCIEDAD COOPERATIVA(?: \w+)*|S\.?\s?C\.?\s?R\.?\s?L\.?|S\.?\s?A\.?\s?T\.?|SOCIEDAD AGRARIA DE TRANSFORMACI[OÓ]N|A\.?\s?I\.?\s?E\.?|AGRUPACI[OÓ]N DE INTER[EÉ]S ECON[OÓ]MICO|S\.?\s?COM\.?(?:\s?P\.?)?|SOCIEDAD COLECTIVA|SOCIEDAD COMANDITARIA(?: \w+)*|S\.?\s?E\.?|SOCIEDAD ANONIMA EUROPEA|EN LIQUIDACI[OÓ]N)\s*\.?\s*$/i;

const ENTIDADES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const desescapar = (t) => String(t ?? '')
  .replace(/&#x([0-9a-f]+);/gi, (_, x) => String.fromCodePoint(parseInt(x, 16)))
  .replace(/&#(\d+);/g, (_, x) => String.fromCodePoint(Number(x)))
  .replace(/&(\w+);/g, (m, x) => ENTIDADES[x] ?? m);
// Primero se quitan las etiquetas y después se desescapa; los «<» y «>» que queden se eliminan
// (un nombre de sociedad no los lleva), así no puede quedar marcado HTML en el texto.
const limpio = (t) => desescapar(String(t ?? '').replace(/<[^>]*>/g, ' ')).replace(/[<>]/g, '').replace(/\s+/g, ' ').trim();

/** Clave para unir anuncios de la misma sociedad (mayúsculas, sin acentos ni puntuación). */
export const claveNombre = (n) => String(n ?? '').toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Z0-9Ñ]+/g, ' ').trim();

/** ¿El nombre es de una sociedad (termina en una forma jurídica)? */
export const esSociedad = (nombre) => FORMA.test(String(nombre ?? '').trim());

/** Sumario JSON del día → items de la Sección Primera (A): { id, provincia, html, xml }. */
export function itemsSeccionA(sumario) {
  const diarios = [].concat(sumario?.data?.sumario?.diario ?? []);
  const items = [];
  for (const d of diarios) {
    for (const s of [].concat(d?.seccion ?? [])) {
      if (s?.codigo !== 'A') continue;
      for (const i of [].concat(s.item ?? [])) {
        if (!/^BORME-A-/.test(i?.identificador ?? '') || !/^https:\/\/www\.boe\.es\//.test(i?.url_xml ?? '')) continue;
        items.push({ id: i.identificador, provincia: String(i.titulo ?? ''), html: i.url_html ?? null, xml: i.url_xml });
      }
    }
  }
  return items;
}

/** Código CNAE escrito en el anuncio («CNAE 4321», «C.N.A.E.: 43.21») → { seccion, division } o null. */
export function cnaeDelTexto(texto, seccionDeDivision) {
  const m = /\bC\.?\s?N\.?\s?A\.?\s?E\.?(?:[\s-]?2009)?\b[^0-9]{0,25}(\d{2})(?:[.,]?\d{1,2})?\b/i.exec(String(texto ?? ''));
  if (!m) return null;
  const seccion = seccionDeDivision(m[1]);
  return seccion ? { seccion, division: m[1] } : null;
}

/** Tipos de acto del texto de un anuncio (ids de ACTOS). */
export const actosDe = (texto) => ACTOS.filter((a) => a.re.test(String(texto ?? ''))).map((a) => a.id);

/**
 * XML de un item de la Sección A → anuncios { nombre, actos, seccion, division }.
 * Solo sociedades; del texto solo se leen el tipo de acto y el CNAE (nunca nombres de personas).
 */
export function anunciosDeXml(xml, seccionDeDivision) {
  const anuncios = [];
  const re = /<p class="articulo">([\s\S]*?)<\/p>\s*((?:<p class="parrafo">[\s\S]*?<\/p>\s*)*)/g;
  for (const m of String(xml ?? '').matchAll(re)) {
    const cabecera = limpio(m[1]);
    const nombre = cabecera.replace(/^\d+\s*-\s*/, '').replace(/\.$/, '').trim();
    if (!nombre || !esSociedad(nombre)) continue;
    const texto = limpio(m[2]);
    const cnae = cnaeDelTexto(texto, seccionDeDivision);
    anuncios.push({ nombre, actos: actosDe(texto), seccion: cnae?.seccion ?? null, division: cnae?.division ?? null });
  }
  return anuncios;
}

/** Título de provincia del sumario («PALMAS (LAS)», «CORUÑA (A)») → forma corriente («LAS PALMAS»). */
export const provinciaDelTitulo = (t) => String(t ?? '').trim().replace(/^(.+?)\s*\(([^)]+)\)$/, '$2 $1');

/** Registro compacto para publicar: sin campos vacíos. */
export const compactar = (e) => Object.fromEntries(Object.entries(e).filter(([, v]) => v !== null && v !== undefined && !(Array.isArray(v) && !v.length)));

/** Fecha AAAAMMDD → AAAA-MM-DD. */
export const fechaIso = (f) => `${f.slice(0, 4)}-${f.slice(4, 6)}-${f.slice(6, 8)}`;

/**
 * Une lo publicado antes con los anuncios nuevos y deja solo la ventana de días.
 * @param {Array} anteriores  empresas ya publicadas
 * @param {Array} nuevos      { nombre, provincia, fecha (ISO), actos, seccion, division, borme }
 * @param {string} desde      fecha ISO más antigua que se conserva
 */
export function fusionarBorme(anteriores, nuevos, desde) {
  const mapa = new Map();
  const meter = (e) => {
    if (!e?.nombre || !e.fecha || e.fecha < desde) return;
    const k = claveNombre(e.nombre);
    const previo = mapa.get(k);
    if (!previo) { mapa.set(k, { ...e, actos: [...new Set(e.actos ?? [])] }); return; }
    const reciente = e.fecha >= previo.fecha ? e : previo;
    mapa.set(k, {
      ...reciente,
      actos: [...new Set([...(previo.actos ?? []), ...(e.actos ?? [])])],
      seccion: reciente.seccion ?? previo.seccion ?? e.seccion ?? null,
      division: reciente.seccion ? reciente.division : (previo.division ?? e.division ?? null),
    });
  };
  for (const e of anteriores ?? []) meter(e);
  for (const e of nuevos ?? []) meter(e);
  const empresas = [];
  let extinguidas = 0;
  for (const e of mapa.values()) {
    if (e.actos.includes('extincion')) { extinguidas++; continue; }
    e.actos.sort((a, b) => PRIORIDAD.get(a) - PRIORIDAD.get(b));
    empresas.push(e);
  }
  empresas.sort((a, b) => b.fecha.localeCompare(a.fecha) || a.nombre.localeCompare(b.nombre, 'es'));
  return { empresas, extinguidas };
}
