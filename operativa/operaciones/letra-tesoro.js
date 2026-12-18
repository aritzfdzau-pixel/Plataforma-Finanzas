import { precioLetra, rentabilidadLetra } from '../lib/finanzas.js';
import { exigir, positivo, RESUMEN_FORMULAS, TEMAS } from './_comun.js';

const BASES = [
  { valor: '365', etiqueta: '365 días (convención del resumen de fórmulas)' },
  { valor: '360', etiqueta: '360 días (convención del Tesoro para Letras)' },
];

export default {
  id: 'letra-tesoro',
  titulo: 'Letras del Tesoro: precio y rentabilidad',
  tituloIngles: 'Treasury bills: price and yield',
  categoria: 'bolsa-inversion',
  ficha: 'conocimiento/bolsa-inversion/deuda-publica-espanola.md',
  resumen: 'Precio de una letra (o activo a corto plazo al descuento) a partir de su tipo, o rentabilidad obtenida entre el precio de compra y el de venta o amortización.',
  tema: TEMAS.F,
  fichaFormulas: RESUMEN_FORMULAS,
  formula: ['Precio: P0 = Vn / (1 + i × t / base)', 'Rentabilidad: i = (Pv − Pa) / Pa × base / t'],
  campos: [
    { id: 'modo', etiqueta: 'Cálculo', tipo: 'seleccion', defecto: 'precio',
      opciones: [{ valor: 'precio', etiqueta: 'Precio a partir del tipo' }, { valor: 'rentabilidad', etiqueta: 'Rentabilidad a partir de los precios' }] },
    { id: 'nominal', etiqueta: 'Valor nominal (Vn)', unidad: 'EUR', tipo: 'numero', defecto: '1.000', visibleSi: { campo: 'modo', valor: 'precio' } },
    { id: 'tipo', etiqueta: 'Tipo de interés anual (i)', unidad: '%', tipo: 'porcentaje', defecto: '3,00', visibleSi: { campo: 'modo', valor: 'precio' } },
    { id: 'compra', etiqueta: 'Precio de adquisición (Pa)', unidad: 'EUR', tipo: 'numero', defecto: '985,42', visibleSi: { campo: 'modo', valor: 'rentabilidad' } },
    { id: 'venta', etiqueta: 'Precio de venta o amortización (Pv)', unidad: 'EUR', tipo: 'numero', defecto: '1.000', visibleSi: { campo: 'modo', valor: 'rentabilidad' } },
    { id: 'dias', etiqueta: 'Días hasta el vencimiento o la venta (t)', unidad: 'días', tipo: 'entero', defecto: '180' },
    { id: 'base', etiqueta: 'Base de cálculo', tipo: 'seleccion', defecto: '365', opciones: BASES },
  ],
  calcular(v) {
    positivo(v.dias, 'Días');
    const base = Number(v.base);
    const avisos = [];
    if (v.dias > 366) avisos.push('A más de un año el Tesoro usa interés compuesto: P = Vn / (1 + i)^(t / base). Aquí se aplica interés simple.');
    let res;
    if (v.modo === 'rentabilidad') {
      const i = rentabilidadLetra({ compra: v.compra, venta: v.venta, dias: v.dias, base }); // P-046
      if (v.venta < v.compra) avisos.push('Precio de venta inferior al de compra: la rentabilidad es negativa.');
      res = [
        { id: 'rentabilidad', etiqueta: 'Rentabilidad anual (interés simple)', valor: i, formato: 'pct:4', destacado: true },
        { id: 'rendimiento', etiqueta: 'Rendimiento en euros (Pv − Pa)', valor: v.venta - v.compra, formato: 'eur' },
        { id: 'rentabilidadPeriodo', etiqueta: 'Rentabilidad del periodo (sin anualizar)', valor: (v.venta - v.compra) / v.compra, formato: 'pct:4' },
      ];
    } else {
      exigir(Number.isFinite(v.tipo), 'Tipo: no válido');
      const p = precioLetra({ nominal: v.nominal, tipo: v.tipo, dias: v.dias, base }); // P-046
      res = [
        { id: 'precio', etiqueta: 'Precio de adquisición (P0)', valor: p, formato: 'eur', destacado: true },
        { id: 'precioPor100', etiqueta: 'Precio por 100 de nominal', valor: p / v.nominal * 100, formato: 'num:4' },
        { id: 'descuento', etiqueta: 'Rendimiento implícito (Vn − P0)', valor: v.nominal - p, formato: 'eur' },
      ];
    }
    return {
      resultados: res,
      convenciones: {
        base: `Días reales / ${base}`, periodicidad: 'Un solo periodo (interés simple, descuento racional)',
        nominalEfectivo: 'Tipo anual simple; la letra se compra al descuento y se amortiza por el nominal', comisiones: 'Sin comisiones ni retenciones',
      },
      avisos,
    };
  },
};
