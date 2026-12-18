import { pibGasto } from '../lib/finanzas.js';
import { noNegativo, RESUMEN_FORMULAS, TEMAS } from './_comun.js';

export default {
  id: 'pib-gasto',
  titulo: 'PIB por el lado del gasto',
  tituloIngles: 'GDP by the expenditure approach',
  categoria: 'macroeconomia',
  ficha: 'conocimiento/macroeconomia/indicadores-macroeconomicos.md',
  resumen: 'PIB como suma de consumo, inversión, gasto público y exportaciones netas; balanza comercial y peso de cada componente.',
  tema: TEMAS.C,
  fichaFormulas: RESUMEN_FORMULAS,
  formula: ['PIB = C + I + G + X − M', 'Balanza comercial = X − M'],
  campos: [
    { id: 'consumo', etiqueta: 'Consumo privado (C)', unidad: 'millones de €', tipo: 'numero', defecto: '800' },
    { id: 'inversion', etiqueta: 'Inversión (I)', unidad: 'millones de €', tipo: 'numero', defecto: '250' },
    { id: 'gasto', etiqueta: 'Gasto público (G)', unidad: 'millones de €', tipo: 'numero', defecto: '300' },
    { id: 'exportaciones', etiqueta: 'Exportaciones (X)', unidad: 'millones de €', tipo: 'numero', defecto: '450' },
    { id: 'importaciones', etiqueta: 'Importaciones (M)', unidad: 'millones de €', tipo: 'numero', defecto: '400' },
  ],
  calcular(v) {
    noNegativo(v.consumo, 'Consumo'); noNegativo(v.gasto, 'Gasto público');
    noNegativo(v.exportaciones, 'Exportaciones'); noNegativo(v.importaciones, 'Importaciones');
    const r = pibGasto(v);
    const avisos = [];
    if (v.inversion < 0) avisos.push('Inversión negativa: posible si las existencias caen mucho (variación de existencias), pero revisa el dato.');
    avisos.push(r.balanza >= 0 ? 'Superávit comercial: el país vende al exterior más de lo que compra.' : 'Déficit comercial: el país compra al exterior más de lo que vende.');
    return {
      resultados: [
        { id: 'pib', etiqueta: 'PIB (millones de €)', valor: r.pib, formato: 'num:2', destacado: true },
        { id: 'balanza', etiqueta: 'Balanza comercial X − M (millones de €)', valor: r.balanza, formato: 'num:2', variacion: true },
        { id: 'demandaInterna', etiqueta: 'Demanda interna C + I + G (millones de €)', valor: r.demandaInterna, formato: 'num:2' },
        { grupo: 'Peso sobre el PIB', id: 'pesoConsumo', etiqueta: 'Consumo', valor: r.pesos.consumo, formato: 'pct:2' },
        { grupo: 'Peso sobre el PIB', id: 'pesoInversion', etiqueta: 'Inversión', valor: r.pesos.inversion, formato: 'pct:2' },
        { grupo: 'Peso sobre el PIB', id: 'pesoGasto', etiqueta: 'Gasto público', valor: r.pesos.gasto, formato: 'pct:2' },
        { grupo: 'Peso sobre el PIB', id: 'pesoBalanza', etiqueta: 'Exportaciones netas', valor: r.pesos.balanza, formato: 'pct:2' },
      ],
      convenciones: {
        base: 'Precios corrientes (PIB nominal)', periodicidad: 'La de los datos (trimestre o año)',
        nominalEfectivo: 'Nominal: para el real, deflacta con el deflactor del PIB', comisiones: 'No aplica',
      },
      avisos,
    };
  },
};
