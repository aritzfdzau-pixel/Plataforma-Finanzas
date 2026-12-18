import { fixingDivisa } from '../lib/finanzas.js';
import { positivo, RESUMEN_FORMULAS, TEMAS } from './_comun.js';

export default {
  id: 'fx-fixing-diferenciales',
  titulo: 'Cambio fixing y diferenciales comprador y vendedor',
  tituloIngles: 'FX fixing and bid/offer spreads',
  categoria: 'fx',
  ficha: 'conocimiento/fx/mercado-de-divisas.md',
  resumen: 'Cambio medio (fixing) entre el comprador y el vendedor y el diferencial de cada uno sobre el fixing, en %.',
  tema: TEMAS.D,
  fichaFormulas: RESUMEN_FORMULAS,
  formula: ['FIX = (C + V) / 2', 'Diferencial comprador = (C − FIX) / FIX;  diferencial vendedor = (FIX − V) / FIX'],
  campos: [
    { id: 'comprador', etiqueta: 'Cambio comprador (C)', unidad: 'divisa por 1 EUR', tipo: 'numero', defecto: '1,0950',
      ayuda: 'Con la cotización en unidades de divisa por euro (EUR/USD 1,09…), el comprador es el número mayor.' },
    { id: 'vendedor', etiqueta: 'Cambio vendedor (V)', unidad: 'divisa por 1 EUR', tipo: 'numero', defecto: '1,0850' },
  ],
  calcular(v) {
    positivo(v.comprador, 'Cambio comprador'); positivo(v.vendedor, 'Cambio vendedor');
    const r = fixingDivisa(v.comprador, v.vendedor);
    const avisos = [];
    if (v.comprador < v.vendedor) avisos.push('El comprador es menor que el vendedor: es lo habitual con cotización directa (euros por unidad de divisa). Con esta fórmula los diferenciales salen negativos; comprueba la convención.');
    return {
      resultados: [
        { id: 'fixing', etiqueta: 'Cambio fixing (FIX)', valor: r.fixing, formato: 'num:4', destacado: true },
        { id: 'difComprador', etiqueta: 'Diferencial comprador (C − FIX) / FIX', valor: r.difComprador, formato: 'pct:4', destacado: true },
        { id: 'difVendedor', etiqueta: 'Diferencial vendedor (FIX − V) / FIX', valor: r.difVendedor, formato: 'pct:4', destacado: true },
        { id: 'horquilla', etiqueta: 'Horquilla C − V', valor: r.horquilla, formato: 'num:4', nota: `${(r.horquilla * 10000).toLocaleString('es-ES', { maximumFractionDigits: 1 })} pips (puntos básicos del cambio).` },
      ],
      convenciones: {
        base: 'Cotización indirecta: unidades de divisa por 1 euro', periodicidad: 'Al contado',
        nominalEfectivo: 'Diferenciales en % sobre el fixing', comisiones: 'El diferencial es el margen de la entidad; no incluye otras comisiones',
      },
      avisos,
    };
  },
};
