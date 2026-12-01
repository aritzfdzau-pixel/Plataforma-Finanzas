// Tipos de cambio y volatilidades para la operación de coberturas por tramo (D-052). Puro.
// Tipo: referencia BCE del día (datos/tipos-bce.json) o, si falta, el último de la serie histórica.
// Volatilidad: anualizada de los rendimientos logarítmicos diarios del último año (P-006, 252 días).
import { rentabilidadesLog, volatilidadAnualizada } from '../../../operativa/lib/finanzas.js';
import { tipoBce } from './divisas.js';

export const DIVISAS_COBERTURA = Object.freeze(['USD', 'GBP', 'JPY']);
const numeroTexto = (x, dec) => x.toFixed(dec).replace('.', ',');

/** Líneas «divisa; tipo; volatilidad %» y la fecha de los datos, o null si no hay ninguna. */
export function lineasCambios(historicos, bce, divisas = DIVISAS_COBERTURA) {
  const porId = new Map((historicos?.series ?? []).map((s) => [s.id, s]));
  const lineas = []; let fecha = null;
  for (const d of divisas) {
    const puntos = porId.get(`eur${d.toLowerCase()}`)?.puntos ?? [];
    if (puntos.length < 60) continue; // sin un histórico mínimo no se estima la volatilidad
    const precios = puntos.slice(-253).map((p) => p[1]);
    const sigma = volatilidadAnualizada(rentabilidadesLog(precios), 252);
    const t = tipoBce(bce, d);
    const tipo = t?.tipo ?? precios.at(-1);
    fecha = bce?.fecha && t ? bce.fecha : puntos.at(-1)[0];
    lineas.push(`${d}; ${numeroTexto(tipo, d === 'JPY' ? 2 : 4)}; ${numeroTexto(sigma * 100, 2)}`);
  }
  return lineas.length ? { texto: lineas.join('\n'), fecha } : null;
}
