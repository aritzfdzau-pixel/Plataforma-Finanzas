// Registro de módulos de operación (id → ruta). El listado visible se genera desde las
// fichas (conocimiento/indice.json); este registro solo dice dónde está el código.
export const OPERACIONES = [
  'fx-forward',
  'fx-conversion-bce',
  'prestamo-amortizacion',
  'descuento-comercial',
  'tin-tae',
  'rentabilidad-volatilidad',
  'van-tir',
  'hipoteca-variable',
  'escenario-tipo-cambio',
  'escenario-euribor',
  'analisis-estados-financieros',
  'circulante-nof',
  'poliza-credito',
  'factoring',
  'confirming',
  'avales',
  'bono-precio-rentabilidad',
  'rentabilidad-indice',
  'saldos-medios',
  'deposito-plazo',
  'capitalizacion',
  'equivalencia-tipos',
  'forward-tipos',
  'intereses-demora',
  'tipo-real',
  'coberturas-tramos',
  'estructurador-financiacion',
  'sensibilidad-financiacion',
  'raroc-operacion',
  'rentabilidad-efectiva',
  'estadistica-descriptiva',
  'esperanza-escenarios',
  'distribucion-normal',
  'pib-gasto',
  'fx-fixing-diferenciales',
  'ratios-bursatiles',
  'cupon-corrido',
  'letra-tesoro',
  'fondo-rentabilidad',
  'cartera-dos-activos',
  'evaluador-fondos',
];

/**
 * `version` (opcional) es la versión publicada: la interfaz la pasa para que cada publicación nueva
 * pida archivos nuevos y no sirva la caché del navegador (D-046). Sin versión en local y en tests.
 */
export function sufijoVersion(version) {
  return version && version !== 'dev' ? `?v=${encodeURIComponent(version)}` : '';
}

export async function cargarOperacion(id, version = '') {
  if (!OPERACIONES.includes(id)) throw new Error(`Operación desconocida: ${id}`);
  return (await import(`./${id}.js${sufijoVersion(version)}`)).default;
}
