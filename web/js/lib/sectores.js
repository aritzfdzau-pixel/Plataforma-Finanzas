// Explorador de empresas por sector, provincia y segmento (D-053). Puro (sin DOM ni red).
// CNAE-2009 (INE): secciones y divisiones; equivale a la NACE Rev. 2 de la UE a ese nivel.
// Provincias: códigos INE. Segmentos: umbrales de la Recomendación 2003/361/CE de la Comisión
// (más «gran corporación» > 250 M€), criterio público; no es el de ninguna entidad.

export const SECCIONES_CNAE = Object.freeze([
  { letra: 'A', nombre: 'Agricultura, ganadería, silvicultura y pesca', desde: 1, hasta: 3 },
  { letra: 'B', nombre: 'Industrias extractivas', desde: 5, hasta: 9 },
  { letra: 'C', nombre: 'Industria manufacturera', desde: 10, hasta: 33 },
  { letra: 'D', nombre: 'Suministro de energía eléctrica, gas, vapor y aire acondicionado', desde: 35, hasta: 35 },
  { letra: 'E', nombre: 'Suministro de agua, saneamiento, gestión de residuos', desde: 36, hasta: 39 },
  { letra: 'F', nombre: 'Construcción', desde: 41, hasta: 43 },
  { letra: 'G', nombre: 'Comercio; reparación de vehículos', desde: 45, hasta: 47 },
  { letra: 'H', nombre: 'Transporte y almacenamiento', desde: 49, hasta: 53 },
  { letra: 'I', nombre: 'Hostelería', desde: 55, hasta: 56 },
  { letra: 'J', nombre: 'Información y comunicaciones', desde: 58, hasta: 63 },
  { letra: 'K', nombre: 'Actividades financieras y de seguros', desde: 64, hasta: 66 },
  { letra: 'L', nombre: 'Actividades inmobiliarias', desde: 68, hasta: 68 },
  { letra: 'M', nombre: 'Actividades profesionales, científicas y técnicas', desde: 69, hasta: 75 },
  { letra: 'N', nombre: 'Actividades administrativas y servicios auxiliares', desde: 77, hasta: 82 },
  { letra: 'O', nombre: 'Administración pública y defensa', desde: 84, hasta: 84 },
  { letra: 'P', nombre: 'Educación', desde: 85, hasta: 85 },
  { letra: 'Q', nombre: 'Actividades sanitarias y de servicios sociales', desde: 86, hasta: 88 },
  { letra: 'R', nombre: 'Actividades artísticas, recreativas y de entretenimiento', desde: 90, hasta: 93 },
  { letra: 'S', nombre: 'Otros servicios', desde: 94, hasta: 96 },
  { letra: 'T', nombre: 'Hogares como empleadores', desde: 97, hasta: 98 },
  { letra: 'U', nombre: 'Organismos extraterritoriales', desde: 99, hasta: 99 },
]);

export const PROVINCIAS = Object.freeze([
  ['01', 'Araba/Álava'], ['02', 'Albacete'], ['03', 'Alicante/Alacant'], ['04', 'Almería'], ['05', 'Ávila'],
  ['06', 'Badajoz'], ['07', 'Illes Balears'], ['08', 'Barcelona'], ['09', 'Burgos'], ['10', 'Cáceres'],
  ['11', 'Cádiz'], ['12', 'Castellón/Castelló'], ['13', 'Ciudad Real'], ['14', 'Córdoba'], ['15', 'A Coruña'],
  ['16', 'Cuenca'], ['17', 'Girona'], ['18', 'Granada'], ['19', 'Guadalajara'], ['20', 'Gipuzkoa'],
  ['21', 'Huelva'], ['22', 'Huesca'], ['23', 'Jaén'], ['24', 'León'], ['25', 'Lleida'],
  ['26', 'La Rioja'], ['27', 'Lugo'], ['28', 'Madrid'], ['29', 'Málaga'], ['30', 'Murcia'],
  ['31', 'Navarra'], ['32', 'Ourense'], ['33', 'Asturias'], ['34', 'Palencia'], ['35', 'Las Palmas'],
  ['36', 'Pontevedra'], ['37', 'Salamanca'], ['38', 'Santa Cruz de Tenerife'], ['39', 'Cantabria'], ['40', 'Segovia'],
  ['41', 'Sevilla'], ['42', 'Soria'], ['43', 'Tarragona'], ['44', 'Teruel'], ['45', 'Toledo'],
  ['46', 'Valencia/València'], ['47', 'Valladolid'], ['48', 'Bizkaia'], ['49', 'Zamora'], ['50', 'Zaragoza'],
  ['51', 'Ceuta'], ['52', 'Melilla'],
].map(([codigo, nombre]) => Object.freeze({ codigo, nombre })));

/** Segmentos por facturación anual (EUR). Sin facturación, por empleados (mismos umbrales UE). */
export const SEGMENTOS = Object.freeze([
  { id: 'micro', nombre: 'Microempresa', facturacion: [0, 2e6], empleados: [0, 10] },
  { id: 'pequena', nombre: 'Pequeña empresa', facturacion: [2e6, 10e6], empleados: [10, 50] },
  { id: 'mediana', nombre: 'Mediana empresa', facturacion: [10e6, 50e6], empleados: [50, 250] },
  { id: 'grande', nombre: 'Gran empresa', facturacion: [50e6, 250e6], empleados: [250, 1000] },
  { id: 'corporacion', nombre: 'Gran corporación', facturacion: [250e6, Infinity], empleados: [1000, Infinity] },
]);
export const MAX_LISTADO = 100;

const normalizar = (t) => String(t ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

/** Sección CNAE de una división (2 dígitos), o null. */
export function seccionDeDivision(division) {
  const d = Number(division);
  return SECCIONES_CNAE.find((s) => d >= s.desde && d <= s.hasta)?.letra ?? null;
}

/** Lee un código de actividad: «4711», «47.11», «47», «G» o «G47» → { seccion, division }. */
export function leerCnae(texto) {
  const t = String(texto ?? '').trim().toUpperCase().replace(/\s+/g, '');
  let m = /^([A-U])(\d{2})?$/.exec(t);
  if (m) {
    const division = m[2] ?? null;
    if (division && seccionDeDivision(division) !== m[1]) return null;
    return { seccion: m[1], division };
  }
  m = /^(\d{1,2})(?:[.,]?\d{0,2})?$/.exec(t);
  if (!m) return null;
  const division = m[1].padStart(2, '0');
  const seccion = seccionDeDivision(division);
  return seccion ? { seccion, division } : null;
}

/** Provincia a partir de un código INE («28») o un nombre («Madrid», «Alicante», «València»). */
export function leerProvincia(texto) {
  const t = String(texto ?? '').trim();
  if (/^\d{1,2}$/.test(t)) return PROVINCIAS.find((p) => p.codigo === t.padStart(2, '0')) ?? null;
  const n = normalizar(t);
  if (!n) return null;
  return PROVINCIAS.find((p) => p.nombre.split('/').some((x) => normalizar(x) === n) || normalizar(p.nombre) === n)
    ?? PROVINCIAS.find((p) => p.nombre.split('/').some((x) => normalizar(x).startsWith(n) || n.startsWith(normalizar(x)))) ?? null;
}

/** Segmento por facturación (preferente) o por empleados; null si no hay ninguno de los dos. */
export function segmentoDe({ facturacion = null, empleados = null } = {}) {
  if (Number.isFinite(facturacion) && facturacion >= 0) {
    return { ...SEGMENTOS.find((s) => facturacion >= s.facturacion[0] && facturacion < s.facturacion[1]), por: 'facturación' };
  }
  if (Number.isFinite(empleados) && empleados >= 0) {
    return { ...SEGMENTOS.find((s) => empleados >= s.empleados[0] && empleados < s.empleados[1]), por: 'empleados' };
  }
  return null;
}

/**
 * Filtra empresas [{ nombre, seccion, division, provincia, facturacion, empleados, web, … }] por
 * sección o división CNAE, provincia y segmento, y devuelve como máximo 100, de mayor a menor
 * facturación (luego empleados y nombre). Los filtros vacíos no filtran.
 */
export function filtrarEmpresas(empresas, { seccion = '', division = '', provincia = '', segmento = '', acto = '' } = {}, max = MAX_LISTADO) {
  const coinciden = (empresas ?? []).filter((e) => {
    if (acto && !(e.actos ?? []).includes(acto)) return false;
    if (seccion && e.seccion !== seccion) return false;
    if (division && e.division !== division) return false;
    if (provincia && e.provincia !== provincia) return false;
    if (segmento && segmentoDe(e)?.id !== segmento) return false;
    return true;
  });
  const orden = (a, b) => (b.facturacion ?? -1) - (a.facturacion ?? -1) || (b.empleados ?? -1) - (a.empleados ?? -1)
    || String(b.fecha ?? '').localeCompare(String(a.fecha ?? '')) || String(a.nombre).localeCompare(String(b.nombre), 'es');
  return { total: coinciden.length, empresas: coinciden.sort(orden).slice(0, max) };
}

// ------------------------------------------------------------------------------------
// Archivo propio (Excel o CSV): se lee y filtra en el navegador; no se envía ni se guarda.
// ------------------------------------------------------------------------------------
const COLUMNAS_EMPRESA = {
  nombre: ['nombre', 'razon social', 'empresa', 'denominacion', 'denominacion social', 'nombre de la empresa', 'company', 'name'],
  cnae: ['cnae', 'codigo cnae', 'cnae 2009', 'actividad', 'codigo de actividad', 'nace', 'sector cnae'],
  provincia: ['provincia', 'province', 'provincia del domicilio', 'domicilio provincia'],
  facturacion: ['facturacion', 'importe neto de la cifra de negocios', 'importe neto cifra de negocios', 'cifra de negocios', 'ingresos de explotacion', 'ingresos', 'ventas', 'revenue', 'turnover'],
  empleados: ['empleados', 'numero de empleados', 'plantilla', 'trabajadores', 'employees'],
  web: ['web', 'pagina web', 'sitio web', 'url', 'website', 'direccion web'],
};
const columnaDe = (cab, nombres) => {
  for (const n of nombres) { const k = cab.findIndex((c) => c === n || c.startsWith(`${n} `)); if (k >= 0) return k; }
  return -1;
};
const numeroCelda = (x, leerNumero) => {
  if (typeof x === 'number') return x;
  const t = String(x ?? '').replace(/[€\s]|EUR/gi, '');
  if (!t || t === '-' || /^n\.?\s?d\.?$/i.test(t)) return null;
  const n = leerNumero(t);
  return Number.isFinite(n) ? n : null;
};
/** Web con esquema (https:// si falta) o null; solo http/https. */
export function normalizarWeb(texto) {
  const t = String(texto ?? '').trim();
  if (!t || (/^[a-z][a-z0-9+.-]*:/i.test(t) && !/^https?:\/\//i.test(t))) return null; // mailto:, javascript:…
  try {
    const u = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`);
    return /^https?:$/.test(u.protocol) && u.hostname.includes('.') ? u.href : null;
  } catch { return null; }
}

/**
 * Empresas de una hoja propia. Se buscan las columnas por su nombre (Nombre, CNAE, Provincia,
 * Facturación, Empleados, Web); si la cabecera dice «miles», la facturación se multiplica por 1.000.
 * @returns {{ empresas, avisos, ignoradas }}
 */
export function empresasDesdeFilas(filas, leerNumero) {
  const cabIdx = filas.findIndex((f) => f.some((c) => COLUMNAS_EMPRESA.nombre.includes(normalizar(c))));
  if (cabIdx < 0) throw new Error('No se encuentra la columna con el nombre de la empresa («Nombre», «Razón social» o «Empresa»).');
  const cab = filas[cabIdx].map(normalizar);
  const col = Object.fromEntries(Object.entries(COLUMNAS_EMPRESA).map(([k, v]) => [k, columnaDe(cab, v)]));
  const enMiles = col.facturacion >= 0 && /\bmil(es)?\b/.test(cab[col.facturacion]);
  const empresas = []; let ignoradas = 0;
  for (const f of filas.slice(cabIdx + 1)) {
    const nombre = String(f[col.nombre] ?? '').trim();
    if (!nombre) { if (f.some((x) => String(x ?? '').trim())) ignoradas++; continue; }
    const cnae = col.cnae >= 0 ? leerCnae(String(f[col.cnae] ?? '').split(/\s|-/)[0]) : null;
    const prov = col.provincia >= 0 ? leerProvincia(f[col.provincia]) : null;
    let facturacion = col.facturacion >= 0 ? numeroCelda(f[col.facturacion], leerNumero) : null;
    if (facturacion !== null && enMiles) facturacion *= 1000;
    empresas.push({
      nombre, seccion: cnae?.seccion ?? null, division: cnae?.division ?? null, provincia: prov?.codigo ?? null,
      facturacion, empleados: col.empleados >= 0 ? numeroCelda(f[col.empleados], leerNumero) : null,
      web: col.web >= 0 ? normalizarWeb(f[col.web]) : null,
    });
  }
  const avisos = [];
  for (const [k, nombreCol] of [['cnae', 'CNAE'], ['provincia', 'Provincia'], ['facturacion', 'Facturación']]) {
    if (col[k] < 0) avisos.push(`No hay columna «${nombreCol}»: no se podrá filtrar por ella.`);
  }
  if (enMiles) avisos.push('La facturación venía en miles: se ha multiplicado por 1.000.');
  if (ignoradas) avisos.push(`${ignoradas} filas sin nombre de empresa se han ignorado.`);
  return { empresas, avisos, ignoradas };
}
