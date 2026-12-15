// «Preguntar a Claude» (D-072): compone el mensaje que el usuario copia y pega en su propia
// cuenta de claude.ai. Funciones puras (sin DOM) para poder probarlas con node --test.
// Nada se envía desde la plataforma: el texto solo sale si el usuario pulsa el botón, y va
// al portapapeles y a una pestaña nueva de claude.ai, nunca a un servidor propio.

/** Dirección de claude.ai para un chat nuevo. */
export const URL_CLAUDE = 'https://claude.ai/new';

/** Tamaño máximo del contexto que se copia (caracteres). */
export const MAX_CONTEXTO = 12000;

/** Tamaño máximo de la dirección con el mensaje precargado; por encima solo se copia. */
export const MAX_URL = 7000;

/** Apartados de la plataforma de los que se puede incluir lo que hay en pantalla. */
export const APARTADOS = [
  { id: 'divisas', nombre: 'Divisas (FX)' },
  { id: 'mercados', nombre: 'Renta variable y renta fija' },
  { id: 'tipos', nombre: 'Tipos de interés' },
  { id: 'operativa', nombre: 'Operativa' },
  { id: 'historicos', nombre: 'Históricos' },
  { id: 'proyecciones', nombre: 'Proyecciones y escenarios' },
  { id: 'conocimiento', nombre: 'Conocimiento' },
];

/** Nombre legible de un apartado (o null si no existe). */
export function nombreApartado(id) {
  return APARTADOS.find((a) => a.id === id)?.nombre ?? null;
}

/**
 * Limpia el texto extraído de la pantalla: espacios repetidos, líneas vacías seguidas y
 * líneas repetidas consecutivas.
 */
export function limpiarTexto(texto) {
  const lineas = String(texto ?? '')
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((l) => l.replace(/[ \t ]+/g, ' ').trim());
  const salida = [];
  for (const l of lineas) {
    if (l === '' && (salida.length === 0 || salida.at(-1) === '')) continue;
    if (l !== '' && l === salida.at(-1)) continue;
    salida.push(l);
  }
  while (salida.at(-1) === '') salida.pop();
  return salida.join('\n');
}

/** Recorta el texto a `max` caracteres sin partir una línea y avisa del recorte. */
export function recortar(texto, max = MAX_CONTEXTO) {
  if (texto.length <= max) return texto;
  const corte = texto.lastIndexOf('\n', max);
  return `${texto.slice(0, corte > 0 ? corte : max)}\n[… texto recortado: había más datos en pantalla]`;
}

/**
 * Mensaje completo para Claude.
 * @param {{ pregunta?: string, apartado?: string|null, contexto?: string, fecha?: Date }} p
 */
export function componerMensaje({ pregunta = '', apartado = null, contexto = '', fecha = new Date() } = {}) {
  const nombre = apartado ? nombreApartado(apartado) : null;
  const datos = recortar(limpiarTexto(contexto));
  const dia = fecha.toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Madrid' });
  const partes = [
    'Te escribo desde mi Terminal financiero personal (herramienta de estudio con ejemplos y datos públicos).',
    '',
    'Pregunta:',
    pregunta.trim() || '(escribe aquí tu pregunta)',
  ];
  if (nombre && datos) {
    partes.push(
      '',
      `Lo que veo en pantalla en el apartado «${nombre}» (${dia}, hora de Madrid):`,
      '---',
      datos,
      '---',
      'Los importes los ha calculado la plataforma; explícame el razonamiento y avísame si algo no cuadra.',
    );
  }
  return partes.join('\n');
}

/** Dirección de claude.ai con el mensaje precargado, o sin él si es demasiado largo. */
export function urlClaude(mensaje) {
  const url = `${URL_CLAUDE}?q=${encodeURIComponent(mensaje)}`;
  return url.length <= MAX_URL ? url : URL_CLAUDE;
}
