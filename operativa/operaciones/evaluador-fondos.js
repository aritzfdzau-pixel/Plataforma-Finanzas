import { evaluacionFondo } from '../lib/finanzas.js';
import { exigir, RESUMEN_FORMULAS, TEMAS } from './_comun.js';

const f2 = (x) => x.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default {
  id: 'evaluador-fondos',
  titulo: 'Evaluador de fondos: Sharpe, Treynor y ratio de información',
  tituloIngles: 'Fund evaluator: Sharpe, Treynor and information ratio',
  categoria: 'bolsa-inversion',
  ficha: 'conocimiento/bolsa-inversion/fondos-de-inversion.md',
  resumen: 'Calcula a la vez los ratios de Sharpe, Treynor e información de un fondo y explica qué indica cada uno.',
  tema: TEMAS.G,
  fichaFormulas: RESUMEN_FORMULAS,
  formula: ['Sharpe = (RF − RLR) / σF', 'Treynor = (RF − RLR) / βF', 'Ratio de información = (RF − βF · RIM) / Tracking error'],
  campos: [
    { id: 'rentabilidad', etiqueta: 'Rentabilidad del fondo (RF)', unidad: '%', tipo: 'porcentaje', defecto: '9' },
    { id: 'libreRiesgo', etiqueta: 'Rentabilidad del activo libre de riesgo (RLR)', unidad: '%', tipo: 'porcentaje', defecto: '3' },
    { id: 'sigma', etiqueta: 'Volatilidad del fondo (σF)', unidad: '%', tipo: 'porcentaje', defecto: '12' },
    { id: 'beta', etiqueta: 'Beta del fondo (βF)', unidad: 'veces', tipo: 'numero', defecto: '1,2' },
    { id: 'mercado', etiqueta: 'Rentabilidad del índice de referencia (RIM)', unidad: '%', tipo: 'porcentaje', defecto: '7', opcional: true },
    { id: 'trackingError', etiqueta: 'Tracking error (TE)', unidad: '%', tipo: 'porcentaje', defecto: '4', opcional: true },
  ],
  calcular(v) {
    exigir(Number.isFinite(v.rentabilidad) && Number.isFinite(v.libreRiesgo), 'Rentabilidades: no válidas');
    exigir(Number.isFinite(v.sigma) && v.sigma > 0, 'Volatilidad: debe ser mayor que 0');
    exigir(Number.isFinite(v.beta) && v.beta !== 0, 'Beta: no puede ser 0');
    if (v.trackingError !== null) exigir(v.trackingError > 0, 'Tracking error: debe ser mayor que 0');
    const e = evaluacionFondo(v); // P-047
    const res = [
      { id: 'sharpe', etiqueta: 'Ratio de Sharpe', valor: e.sharpe, formato: 'num:2', destacado: true,
        nota: `Rentabilidad extra por cada unidad de riesgo total: ${f2(e.sharpe)} puntos de exceso por cada punto de volatilidad. Cuanto mayor, mejor; por debajo de 0, el fondo no ha batido al activo sin riesgo.` },
      { id: 'treynor', etiqueta: 'Ratio de Treynor', valor: e.treynor, formato: 'num:4', destacado: true,
        nota: 'Exceso de rentabilidad por unidad de riesgo de mercado (beta). Útil para fondos dentro de una cartera ya diversificada; cuanto mayor, mejor.' },
      { id: 'exceso', etiqueta: 'Exceso sobre el activo libre de riesgo (RF − RLR)', valor: e.exceso, formato: 'pp:2' },
    ];
    if (e.alfa !== null) res.push({ id: 'alfa', etiqueta: 'Diferencia frente al índice ajustado por beta (RF − β·RIM)', valor: e.alfa, formato: 'pp:2' });
    if (e.ratioInformacion !== null) {
      res.splice(2, 0, { id: 'ratioInformacion', etiqueta: 'Ratio de información', valor: e.ratioInformacion, formato: 'num:2', destacado: true,
        nota: 'Rentabilidad que el gestor añade sobre su índice (ajustado por beta) por cada punto de tracking error. Positivo: la gestión activa aporta; cuanto mayor y más estable, mejor.' });
    }
    const avisos = [];
    if (v.mercado === null || v.trackingError === null) avisos.push('Sin el índice de referencia y el tracking error no se calcula el ratio de información.');
    if (e.sharpe < 0) avisos.push('Sharpe negativo: el fondo ha rentado menos que el activo libre de riesgo.');
    return {
      resultados: res,
      convenciones: {
        base: 'Rentabilidades, volatilidad y tracking error del mismo plazo (normalmente anual)', periodicidad: 'La de los datos',
        nominalEfectivo: 'Rentabilidades netas de comisiones del fondo', comisiones: 'Las del valor liquidativo; sin impuestos',
      },
      avisos,
    };
  },
};
