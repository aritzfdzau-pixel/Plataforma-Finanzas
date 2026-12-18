import { anualizarRentabilidad } from '../lib/finanzas.js';
import { exigir, positivo, RESUMEN_FORMULAS, TEMAS } from './_comun.js';

export default {
  id: 'fondo-rentabilidad',
  titulo: 'Fondo de inversión: rentabilidad acumulada y anualizada',
  tituloIngles: 'Investment fund: cumulative and annualised return',
  categoria: 'bolsa-inversion',
  ficha: 'conocimiento/bolsa-inversion/fondos-de-inversion.md',
  resumen: 'Rentabilidad acumulada entre el valor liquidativo de suscripción y el de reembolso, y su equivalente anual compuesto según los días de inversión.',
  tema: TEMAS.G,
  fichaFormulas: RESUMEN_FORMULAS,
  formula: ['Acumulada: R = (VL reembolso − VL suscripción) / VL suscripción', 'Anualizada: Ra = (1 + R)^(365 / días) − 1'],
  campos: [
    { id: 'modo', etiqueta: 'Dato de partida', tipo: 'seleccion', defecto: 'vl',
      opciones: [{ valor: 'vl', etiqueta: 'Valores liquidativos (suscripción y reembolso)' }, { valor: 'directa', etiqueta: 'Rentabilidad acumulada ya conocida' }] },
    { id: 'vlSuscripcion', etiqueta: 'Valor liquidativo de suscripción', unidad: 'EUR', tipo: 'numero', defecto: '10', visibleSi: { campo: 'modo', valor: 'vl' } },
    { id: 'vlReembolso', etiqueta: 'Valor liquidativo de reembolso', unidad: 'EUR', tipo: 'numero', defecto: '12', visibleSi: { campo: 'modo', valor: 'vl' } },
    { id: 'rentabilidad', etiqueta: 'Rentabilidad acumulada del periodo', unidad: '%', tipo: 'porcentaje', defecto: '5', visibleSi: { campo: 'modo', valor: 'directa' } },
    { id: 'dias', etiqueta: 'Días de inversión', unidad: 'días', tipo: 'entero', defecto: '730' },
    { id: 'participaciones', etiqueta: 'Participaciones (opcional)', unidad: 'participaciones', tipo: 'numero', defecto: '', opcional: true, visibleSi: { campo: 'modo', valor: 'vl' } },
  ],
  calcular(v) {
    positivo(v.dias, 'Días');
    let r;
    const res = [];
    if (v.modo === 'directa') {
      exigir(Number.isFinite(v.rentabilidad), 'Rentabilidad: no válida');
      r = v.rentabilidad;
    } else {
      positivo(v.vlSuscripcion, 'Valor liquidativo de suscripción');
      positivo(v.vlReembolso, 'Valor liquidativo de reembolso');
      r = (v.vlReembolso - v.vlSuscripcion) / v.vlSuscripcion;
    }
    const ra = anualizarRentabilidad(r, v.dias); // P-047
    res.push(
      { id: 'acumulada', etiqueta: 'Rentabilidad acumulada', valor: r, formato: 'pct:2', destacado: v.modo === 'vl' },
      { id: 'anualizada', etiqueta: 'Rentabilidad anualizada (compuesta, base 365)', valor: ra, formato: 'pct:2', destacado: true },
      { id: 'anios', etiqueta: 'Plazo en años', valor: v.dias / 365, formato: 'num:4' },
    );
    if (v.modo === 'vl' && v.participaciones !== null) {
      positivo(v.participaciones, 'Participaciones');
      res.push(
        { grupo: 'Importes', id: 'inversion', etiqueta: 'Importe invertido', valor: v.participaciones * v.vlSuscripcion, formato: 'eur' },
        { grupo: 'Importes', id: 'plusvalia', etiqueta: 'Plusvalía o minusvalía (antes de impuestos)', valor: v.participaciones * (v.vlReembolso - v.vlSuscripcion), formato: 'eur', variacion: 'normal' },
      );
    }
    const avisos = [];
    if (v.dias < 365) avisos.push('Plazo inferior a un año: la anualizada extrapola la rentabilidad como si se repitiera durante todo el año, y puede exagerarla.');
    return {
      resultados: res,
      convenciones: {
        base: 'Días naturales / 365', periodicidad: 'Anualización compuesta',
        nominalEfectivo: 'Rentabilidad de la participación, neta de las comisiones ya descontadas en el valor liquidativo',
        comisiones: 'Las de gestión y depósito ya están en el valor liquidativo; sin comisiones de suscripción o reembolso ni impuestos',
      },
      avisos,
    };
  },
};
