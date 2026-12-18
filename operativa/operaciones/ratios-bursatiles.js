import { ratiosBursatiles } from '../lib/finanzas.js';
import { positivo, exigir, RESUMEN_FORMULAS, TEMAS } from './_comun.js';

export default {
  id: 'ratios-bursatiles',
  titulo: 'Ratios bursátiles: BPA, pay-out, PER y earnings yield',
  tituloIngles: 'Stock ratios: EPS, payout, P/E and earnings yield',
  categoria: 'bolsa-inversion',
  ficha: 'conocimiento/bolsa-inversion/ratios-bursatiles.md',
  resumen: 'Con el beneficio, el número de acciones, el precio y el dividendo: beneficio por acción, pay-out, PER, earnings yield y rentabilidad por dividendo.',
  tema: TEMAS.E,
  fichaFormulas: RESUMEN_FORMULAS,
  formula: ['BPA = Beneficio neto / Nº de acciones', 'Pay-out = Dividendo por acción / BPA', 'PER = Precio / BPA', 'Earnings yield = 1 / PER = BPA / Precio'],
  campos: [
    { id: 'beneficio', etiqueta: 'Beneficio neto', unidad: 'EUR', tipo: 'numero', defecto: '10.000.000' },
    { id: 'acciones', etiqueta: 'Número de acciones', unidad: 'acciones', tipo: 'numero', defecto: '2.000.000' },
    { id: 'precio', etiqueta: 'Precio de la acción', unidad: 'EUR', tipo: 'numero', defecto: '60' },
    { id: 'dividendo', etiqueta: 'Dividendo por acción (opcional)', unidad: 'EUR', tipo: 'numero', defecto: '2', opcional: true },
  ],
  calcular(v) {
    positivo(v.acciones, 'Número de acciones'); positivo(v.precio, 'Precio');
    exigir(Number.isFinite(v.beneficio), 'Beneficio neto: no válido');
    const r = ratiosBursatiles(v);
    const avisos = [];
    if (r.bpa < 0) avisos.push('Con pérdidas el BPA es negativo: el PER y el pay-out no tienen sentido económico.');
    else if (r.bpa === 0) avisos.push('BPA = 0: el PER y el pay-out no se pueden calcular (división entre 0).');
    if (r.payout !== null && r.payout > 1) avisos.push('Pay-out superior al 100 %: reparte más de lo que gana (con reservas o deuda).');
    const res = [
      { id: 'bpa', etiqueta: 'Beneficio por acción (BPA)', valor: r.bpa, formato: 'num:4', destacado: true },
      { id: 'per', etiqueta: 'PER (veces el beneficio)', valor: r.per, formato: 'veces:2', destacado: true },
      { id: 'earningsYield', etiqueta: 'Earnings yield (1 / PER)', valor: r.earningsYield, formato: 'pct:3' },
    ];
    if (r.payout !== null || v.dividendo !== null) {
      res.push(
        { id: 'payout', etiqueta: 'Pay-out (dividendo / BPA)', valor: r.payout, formato: 'pct:2' },
        { id: 'rentabilidadDividendo', etiqueta: 'Rentabilidad por dividendo (dividendo / precio)', valor: r.rentabilidadDividendo, formato: 'pct:3' },
      );
    }
    res.push({ grupo: 'Tamaño', id: 'capitalizacion', etiqueta: 'Capitalización bursátil (precio × acciones)', valor: r.capitalizacion, formato: 'eur' });
    return {
      resultados: res,
      convenciones: {
        base: 'Beneficio neto del último ejercicio (o estimado)', periodicidad: 'Anual',
        nominalEfectivo: 'Importes por acción en euros', comisiones: 'No aplica',
      },
      avisos,
    };
  },
};
