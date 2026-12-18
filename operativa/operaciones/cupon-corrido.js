import { cuponCorrido } from '../lib/finanzas.js';
import { noNegativo, exigir, RESUMEN_FORMULAS, TEMAS } from './_comun.js';

export default {
  id: 'cupon-corrido',
  titulo: 'Cupón corrido y precio sucio de un bono',
  tituloIngles: 'Accrued interest and dirty price',
  categoria: 'bolsa-inversion',
  ficha: 'conocimiento/bolsa-inversion/curva-de-tipos-y-prima-de-riesgo.md',
  resumen: 'Parte del próximo cupón que corresponde al vendedor por los días transcurridos desde el último pago; con un precio, pasa de precio limpio (ex-cupón) a sucio o al revés.',
  tema: TEMAS.F,
  fichaFormulas: RESUMEN_FORMULAS,
  formula: ['CC = Cupón × días desde el último cupón / días entre cupones', 'Precio sucio = Precio ex-cupón (limpio) + CC'],
  campos: [
    { id: 'cupon', etiqueta: 'Cupón del periodo', unidad: 'EUR', tipo: 'numero', defecto: '5' },
    { id: 'diasTranscurridos', etiqueta: 'Días desde el último cupón', unidad: 'días', tipo: 'entero', defecto: '73' },
    { id: 'diasPeriodo', etiqueta: 'Días entre cupones', unidad: 'días', tipo: 'entero', defecto: '365' },
    { id: 'precio', etiqueta: 'Precio de cotización (opcional)', unidad: 'EUR', tipo: 'numero', defecto: '', opcional: true },
    { id: 'tipoPrecio', etiqueta: 'El precio escrito es', tipo: 'seleccion', defecto: 'limpio',
      opciones: [{ valor: 'limpio', etiqueta: 'Ex-cupón o limpio (como cotiza en pantalla)' }, { valor: 'sucio', etiqueta: 'Sucio o con cupón (el que se paga)' }] },
  ],
  calcular(v) {
    noNegativo(v.cupon, 'Cupón');
    exigir(Number.isFinite(v.diasTranscurridos), 'Días desde el último cupón: no válido');
    exigir(Number.isFinite(v.diasPeriodo) && v.diasPeriodo > 0, 'Días entre cupones: debe ser mayor que 0');
    const cc = cuponCorrido(v); // P-045
    const res = [
      { id: 'cuponCorrido', etiqueta: 'Cupón corrido (CC)', valor: cc, formato: 'num:4', destacado: true },
      { id: 'fraccion', etiqueta: 'Fracción del periodo transcurrida', valor: v.diasTranscurridos / v.diasPeriodo, formato: 'pct:2' },
    ];
    if (v.precio !== null) {
      exigir(Number.isFinite(v.precio) && v.precio > 0, 'Precio: debe ser mayor que 0');
      const limpio = v.tipoPrecio === 'sucio' ? v.precio - cc : v.precio;
      exigir(limpio > 0, 'El precio sucio debe ser mayor que el cupón corrido');
      res.push(
        { grupo: 'Precios', id: 'precioLimpio', etiqueta: 'Precio ex-cupón (limpio)', valor: limpio, formato: 'num:4', destacado: v.tipoPrecio === 'sucio' },
        { grupo: 'Precios', id: 'precioSucio', etiqueta: 'Precio sucio (limpio + CC)', valor: limpio + cc, formato: 'num:4', destacado: v.tipoPrecio !== 'sucio' },
      );
    }
    return {
      resultados: res,
      convenciones: {
        base: `Días reales: ${v.diasTranscurridos} / ${v.diasPeriodo} (Act/Act del periodo de cupón)`, periodicidad: 'Un periodo de cupón',
        nominalEfectivo: 'Cupón y precios en las mismas unidades (euros o % del nominal)', comisiones: 'Sin comisiones ni retenciones',
      },
      avisos: ['El comprador paga el precio sucio y cobra después el cupón entero; el cupón corrido compensa al vendedor por los días que ha tenido el bono.'],
    };
  },
};
