// P-034 · Geometría de los dibujos de un gráfico (análisis técnico): recta entre dos puntos,
// canal paralelo, niveles de Fibonacci y medición entre dos puntos. Funciones puras, sin DOM.
// El tiempo va en días (fechas ISO aaaa-mm-dd); los valores, en la unidad de la serie.
//
// Son herramientas de LECTURA del gráfico: no predicen nada. Una línea prolongada hacia el
// futuro es un escenario («si la tendencia siguiera igual…»), nunca una predicción.

const DIA = 86400000;

/** Días entre dos fechas ISO (b − a), con decimales si llevan hora. */
export function diasEntre(a, b) {
  return (Date.parse(`${String(b).length === 10 ? `${b}T00:00:00Z` : b}`) - Date.parse(`${String(a).length === 10 ? `${a}T00:00:00Z` : a}`)) / DIA;
}

/** Fecha ISO (aaaa-mm-dd) a `dias` días de `fecha`. */
export function sumarDias(fecha, dias) {
  return new Date(Date.parse(`${String(fecha).slice(0, 10)}T00:00:00Z`) + Math.round(dias) * DIA).toISOString().slice(0, 10);
}

/**
 * Valor de la recta que pasa por p1 y p2 en la fecha `fecha` (interpolación o prolongación lineal).
 * p = { fecha, valor }. Si las dos fechas coinciden (línea vertical), devuelve null.
 */
export function valorEnRecta(p1, p2, fecha) {
  const d = diasEntre(p1.fecha, p2.fecha);
  if (Math.abs(d) < 1e-12) return null;
  return p1.valor + (p2.valor - p1.valor) * (diasEntre(p1.fecha, fecha) / d);
}

/** Pendiente de la recta en unidades por día (null si es vertical). */
export function pendientePorDia(p1, p2) {
  const d = diasEntre(p1.fecha, p2.fecha);
  return Math.abs(d) < 1e-12 ? null : (p2.valor - p1.valor) / d;
}

/**
 * Canal paralelo: la recta p1–p2 y una paralela que pasa por p3.
 * Devuelve el desplazamiento vertical de la paralela (p3 − recta en la fecha de p3) y su anchura.
 */
export function canalParalelo(p1, p2, p3) {
  const base = valorEnRecta(p1, p2, p3.fecha);
  if (base === null) return null;
  const desplazamiento = p3.valor - base;
  return { desplazamiento, anchura: Math.abs(desplazamiento) };
}

/** Niveles habituales de un retroceso de Fibonacci (0 % = final del movimiento; 100 % = inicio). */
export const RATIOS_FIBONACCI = Object.freeze([0, 0.236, 0.382, 0.5, 0.618, 0.786, 1]);

/**
 * Retroceso de Fibonacci del movimiento que va de `inicio` a `fin` (valores):
 * nivel(r) = fin − (fin − inicio) × r. Sirve igual para subidas (inicio < fin) que para bajadas.
 */
export function nivelesFibonacci(inicio, fin, ratios = RATIOS_FIBONACCI) {
  return ratios.map((ratio) => ({ ratio, valor: fin - (fin - inicio) * ratio }));
}

/**
 * Medición entre dos puntos: cambio absoluto, cambio en % sobre el primero (null si es 0),
 * días naturales y, si se pasan las fechas de la serie, número de observaciones (barras) entre ellos.
 */
export function medir(p1, p2, fechasSerie = null) {
  const cambio = p2.valor - p1.valor;
  const pct = p1.valor !== 0 ? cambio / Math.abs(p1.valor) : null;
  const dias = diasEntre(p1.fecha, p2.fecha);
  let barras = null;
  if (Array.isArray(fechasSerie)) {
    const [a, b] = [p1.fecha, p2.fecha].sort();
    barras = fechasSerie.filter((f) => f > a && f <= b).length;
  }
  return { cambio, pct, dias, barras };
}

/** Punto de la serie más cercano a una fecha (para el «imán»). puntos = [[fecha, valor], …] ordenados. */
export function puntoMasCercano(puntos, fecha) {
  if (!puntos?.length) return null;
  let mejor = puntos[0]; let dist = Math.abs(diasEntre(fecha, puntos[0][0]));
  for (const p of puntos) {
    const d = Math.abs(diasEntre(fecha, p[0]));
    if (d < dist) { mejor = p; dist = d; }
  }
  return { fecha: mejor[0], valor: mejor[1] };
}
