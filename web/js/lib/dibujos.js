// «Mis líneas» (D-061): modelo de los dibujos que el usuario guarda en su navegador.
// Puro (sin DOM ni almacenamiento): la interfaz (web/js/ui/lineas.js) guarda y lee con try/catch.
// Ningún dato sale del navegador: ni las líneas ni los CSV subidos.
//
// Un dibujo: { id, tipo, puntos: [{ fecha: 'aaaa-mm-dd', valor }], color, grosor, estilo,
//              extender: 'no'|'derecha'|'ambos', etiquetas: bool, texto, oculto: bool }
// Las coordenadas van en fecha y valor (no en píxeles): la línea se queda en su sitio al hacer
// zoom, al cambiar el tamaño de la ventana o al volver otro día.

export const CLAVE_ALMACEN = 'mis-lineas:v1';
export const VERSION = 1;
export const MAX_DIBUJOS_SERIE = 200;
export const MAX_PUNTOS_CSV = 20000;

/** Herramientas de «Mis líneas», con su explicación sencilla. `puntos`: clics necesarios. */
export const HERRAMIENTAS = Object.freeze([
  { id: 'tendencia', nombre: 'Línea de tendencia', icono: '╱', puntos: 2, lineal: true,
    ayuda: 'Una recta entre dos puntos. Clic en un mínimo y clic en otro mínimo más a la derecha (o en dos máximos). Si sube, la tendencia es alcista; si baja, bajista.' },
  { id: 'horizontal', nombre: 'Línea horizontal', icono: '―', puntos: 1,
    ayuda: 'Una raya plana a un precio. Un clic a la altura del precio. Sirve para marcar un soporte (donde dejó de bajar) o una resistencia (donde dejó de subir).' },
  { id: 'vertical', nombre: 'Línea vertical', icono: '│', puntos: 1,
    ayuda: 'Una raya de arriba abajo en una fecha. Un clic en el día. Sirve para marcar una noticia o un dato importante.' },
  { id: 'canal', nombre: 'Canal paralelo', icono: '▱', puntos: 3, lineal: true,
    ayuda: 'Dos rectas paralelas, como los bordes de una carretera. Clic, clic (la primera recta) y un tercer clic donde va la paralela. Si el precio se sale del canal, algo ha cambiado.' },
  { id: 'fibonacci', nombre: 'Retroceso de Fibonacci', icono: '☰', puntos: 2,
    ayuda: 'Líneas al 0 %, 23,6 %, 38,2 %, 50 %, 61,8 %, 78,6 % y 100 % de un movimiento. Clic en el inicio del movimiento y clic en el final. Dice cuánto de una subida (o bajada) se ha «devuelto».' },
  { id: 'rectangulo', nombre: 'Rectángulo', icono: '▭', puntos: 2,
    ayuda: 'Una caja entre dos esquinas. Clic en una esquina y clic en la opuesta. Sirve para marcar una zona de precios durante un tiempo.' },
  { id: 'medir', nombre: 'Medir', icono: '↔', puntos: 2,
    ayuda: 'Una flecha entre dos puntos con la diferencia, el % y los días. Clic en el primer punto y clic en el segundo.' },
  { id: 'texto', nombre: 'Texto', icono: 'T', puntos: 1,
    ayuda: 'Una nota escrita en el gráfico. Un clic donde quieras el texto; luego escríbelo en la lista de abajo.' },
]);

export const herramienta = (id) => HERRAMIENTAS.find((x) => x.id === id) ?? null;

/** Opciones de cada línea, con su explicación sencilla. */
export const COLORES = Object.freeze([
  { valor: 'azul', nombre: 'Azul' }, { valor: 'verde', nombre: 'Verde (p. ej. soportes)' },
  { valor: 'rojo', nombre: 'Rojo (p. ej. resistencias)' }, { valor: 'naranja', nombre: 'Naranja' },
  { valor: 'morado', nombre: 'Morado' }, { valor: 'gris', nombre: 'Gris' },
]);
export const ESTILOS = Object.freeze([
  { valor: 'continua', nombre: 'Continua', ayuda: 'Raya entera: por costumbre, un nivel firme.' },
  { valor: 'discontinua', nombre: 'Discontinua', ayuda: 'Raya a trozos: un nivel dudoso o un escenario.' },
  { valor: 'puntos', nombre: 'De puntos', ayuda: 'Puntitos: algo secundario o provisional.' },
]);
export const EXTENSIONES = Object.freeze([
  { valor: 'no', nombre: 'No', ayuda: 'La línea va solo entre tus dos puntos.' },
  { valor: 'derecha', nombre: 'A la derecha (rayo)', ayuda: 'Sigue hacia el futuro: por dónde pasaría si la tendencia siguiera igual (escenario, no predicción).' },
  { valor: 'ambos', nombre: 'A los dos lados', ayuda: 'Sigue hacia el pasado y hacia el futuro: para ver si ya funcionó antes.' },
]);
export const OPCIONES_AYUDA = Object.freeze({
  color: 'El color de la línea: sirve para distinguirlas (por ejemplo, verde para soportes y rojo para resistencias).',
  grosor: 'Lo gruesa que se ve (1 a 4). Por costumbre, más gruesa = más importante.',
  estilo: 'Cómo se pinta la raya: continua, discontinua o de puntos.',
  extender: 'Alargar la línea más allá de tus puntos, hacia la derecha (futuro) o hacia los dos lados.',
  etiquetas: 'Escribe en el gráfico el valor de la línea (o de cada nivel en Fibonacci).',
  texto: 'Un nombre o una nota para la línea: «soporte 2025», «máximo del año»…',
  oculto: 'Esconde la línea sin borrarla.',
});

const COLOR_OK = new Set(COLORES.map((c) => c.valor));
const ESTILO_OK = new Set(ESTILOS.map((c) => c.valor));
const EXT_OK = new Set(EXTENSIONES.map((c) => c.valor));
const FECHA = /^\d{4}-\d{2}-\d{2}$/;

/** Valores por defecto de un dibujo nuevo. */
export function nuevoDibujo(tipo, puntos, id) {
  const h = herramienta(tipo);
  if (!h) throw new Error(`Herramienta desconocida: ${tipo}`);
  return {
    id, tipo, puntos: puntos.map((p) => ({ fecha: p.fecha, valor: p.valor })),
    color: tipo === 'horizontal' ? 'verde' : tipo === 'fibonacci' ? 'naranja' : tipo === 'medir' ? 'morado' : 'azul',
    grosor: 2, estilo: tipo === 'medir' ? 'discontinua' : 'continua', extender: 'no', etiquetas: true, texto: '', oculto: false,
  };
}

/** Normaliza un dibujo leído (del almacén o de un archivo): null si no vale. */
export function normalizarDibujo(d) {
  const h = herramienta(d?.tipo);
  if (!h || !Array.isArray(d.puntos) || d.puntos.length !== h.puntos) return null;
  const puntos = d.puntos.map((p) => ({ fecha: String(p?.fecha ?? '').slice(0, 10), valor: Number(p?.valor) }));
  if (puntos.some((p) => !FECHA.test(p.fecha) || !Number.isFinite(p.valor))) return null;
  return {
    id: String(d.id ?? '').slice(0, 40) || `d${Math.random().toString(36).slice(2, 10)}`,
    tipo: h.id, puntos,
    color: COLOR_OK.has(d.color) ? d.color : 'azul',
    grosor: Math.min(4, Math.max(1, Math.round(Number(d.grosor) || 2))),
    estilo: ESTILO_OK.has(d.estilo) ? d.estilo : 'continua',
    extender: EXT_OK.has(d.extender) ? d.extender : 'no',
    etiquetas: d.etiquetas !== false,
    texto: String(d.texto ?? '').slice(0, 120),
    oculto: d.oculto === true,
  };
}

/** Normaliza una serie subida por el usuario: { nombre, puntos: [[fecha, valor]] } o null. */
export function normalizarSerie(s) {
  if (!Array.isArray(s?.puntos)) return null;
  const puntos = s.puntos.filter((p) => Array.isArray(p) && FECHA.test(String(p[0])) && Number.isFinite(Number(p[1])))
    .map((p) => [String(p[0]), Number(p[1])]).sort((a, b) => (a[0] < b[0] ? -1 : 1)).slice(-MAX_PUNTOS_CSV);
  if (puntos.length < 2) return null;
  return { nombre: String(s.nombre ?? 'Serie subida').slice(0, 120), puntos };
}

/**
 * Normaliza todo el almacén: { version, dibujos: { claveSerie: [dibujo] }, subidas: { clave: serie } }.
 * Lo que no valga se descarta (y se cuenta en `descartados`).
 */
export function normalizarAlmacen(entrada) {
  const salida = { version: VERSION, dibujos: {}, subidas: {}, descartados: 0 };
  if (!entrada || typeof entrada !== 'object') return salida;
  for (const [clave, lista] of Object.entries(entrada.dibujos ?? {})) {
    if (!Array.isArray(lista)) continue;
    const buenos = [];
    for (const d of lista.slice(0, MAX_DIBUJOS_SERIE)) {
      const n = normalizarDibujo(d);
      if (n) buenos.push(n); else salida.descartados++;
    }
    if (buenos.length) salida.dibujos[String(clave).slice(0, 80)] = buenos;
  }
  for (const [clave, s] of Object.entries(entrada.subidas ?? {})) {
    const n = normalizarSerie(s);
    if (n) salida.subidas[String(clave).slice(0, 80)] = n; else salida.descartados++;
  }
  return salida;
}

/** Texto JSON para exportar (copia de seguridad) sin el contador interno. */
export function exportarAlmacen(almacen) {
  const { descartados, ...limpio } = normalizarAlmacen(almacen);
  return `${JSON.stringify({ ...limpio, exportado: 'Mis líneas · Plataforma Finanzas' }, null, 2)}\n`;
}

/**
 * Une un archivo importado con lo que ya hay: las series del archivo se añaden; si una serie ya
 * tenía líneas, se añaden las del archivo que no estén (mismo id).
 */
export function fusionarAlmacen(actual, importado) {
  const a = normalizarAlmacen(actual); const b = normalizarAlmacen(importado);
  for (const [clave, lista] of Object.entries(b.dibujos)) {
    const ids = new Set((a.dibujos[clave] ?? []).map((d) => d.id));
    a.dibujos[clave] = [...(a.dibujos[clave] ?? []), ...lista.filter((d) => !ids.has(d.id))].slice(0, MAX_DIBUJOS_SERIE);
  }
  Object.assign(a.subidas, b.subidas);
  a.descartados = b.descartados;
  return a;
}

/** Clave de una serie subida a partir de su nombre (estable entre visitas). */
export const claveSubida = (nombre) => `csv:${String(nombre).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'serie'}`;
