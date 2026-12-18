import { intervalosNormal } from '../lib/finanzas.js';
import { exigir, RESUMEN_FORMULAS, TEMAS } from './_comun.js';

export default {
  id: 'distribucion-normal',
  titulo: 'Distribución normal (campana de Gauss)',
  tituloIngles: 'Normal distribution (bell curve)',
  categoria: 'bolsa-inversion',
  ficha: 'conocimiento/bolsa-inversion/estadistica-y-riesgo.md',
  resumen: 'Con la rentabilidad media (μ) y la volatilidad (σ), los intervalos μ ± σ, μ ± 2σ y μ ± 3σ y su probabilidad, con la campana dibujada.',
  tema: TEMAS.B,
  fichaFormulas: RESUMEN_FORMULAS,
  formula: ['μ ± σ → 68 %;  μ ± 2σ → 95 %;  μ ± 3σ → 99 % (exacto: 99,73 %)'],
  campos: [
    { id: 'media', etiqueta: 'Media o rentabilidad esperada (μ)', unidad: '%', tipo: 'porcentaje', defecto: '8,00' },
    { id: 'sigma', etiqueta: 'Desviación típica o volatilidad (σ)', unidad: '%', tipo: 'porcentaje', defecto: '15,00' },
  ],
  calcular(v) {
    exigir(Number.isFinite(v.sigma) && v.sigma > 0, 'La desviación típica debe ser mayor que 0');
    const iv = intervalosNormal(v.media, v.sigma);
    const resultados = iv.flatMap((x) => [
      { grupo: x.k === 1 ? null : `μ ± ${x.k}σ`, id: `inf${x.k}`, etiqueta: `μ − ${x.k}σ (límite inferior)`, valor: x.inferior, formato: 'pct:2', destacado: x.k === 1 },
      { grupo: x.k === 1 ? null : `μ ± ${x.k}σ`, id: `sup${x.k}`, etiqueta: `μ + ${x.k}σ (límite superior)`, valor: x.superior, formato: 'pct:2', destacado: x.k === 1,
        nota: `Probabilidad dentro: ${Math.round(x.apuntes * 100)} % según los apuntes (exacta ${(x.exacta * 100).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} %).` },
    ]).map((r) => (r.grupo === null ? (({ grupo, ...resto }) => resto)(r) : r));
    return {
      resultados,
      convenciones: {
        base: 'Distribución normal con media μ y desviación σ', periodicidad: 'El horizonte de μ y σ (normalmente un año)',
        nominalEfectivo: 'Rentabilidades en %', comisiones: 'No aplica',
      },
      avisos: [
        'Los apuntes redondean μ ± 3σ a un 99 %; el valor exacto es 99,73 % (99 % exacto sería μ ± 2,576σ).',
        'Las rentabilidades reales tienen colas más gruesas que la normal: los extremos ocurren más a menudo de lo que dice la campana.',
      ],
      grafico: { tipo: 'normal', mu: v.media, sigma: v.sigma, formato: 'pct:1', titulo: 'Campana de Gauss de la rentabilidad' },
      tabla: {
        nombreCsv: 'intervalos-normal.csv',
        columnas: [{ id: 'nombre', etiqueta: 'Intervalo', formato: 'texto' }, { id: 'inferior', etiqueta: 'Desde', formato: 'pct:2' }, { id: 'superior', etiqueta: 'Hasta', formato: 'pct:2' },
          { id: 'apuntes', etiqueta: 'Probabilidad (apuntes)', formato: 'pct:0' }, { id: 'exacta', etiqueta: 'Probabilidad exacta', formato: 'pct:2' }],
        filas: iv.map((x) => ({ nombre: `μ ± ${x.k}σ`, ...x })),
      },
    };
  },
};
