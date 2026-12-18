import { precioBono, tirBono, diferencialPb, flujosBono } from '../lib/finanzas.js';
import { noNegativo, entero, exigir, RESUMEN_FORMULAS, TEMAS } from './_comun.js';

export default {
  id: 'bono-precio-rentabilidad',
  titulo: 'Bono: precio ↔ rentabilidad (TIR)',
  tituloIngles: 'Bond price ↔ yield',
  categoria: 'bolsa-inversion',
  ficha: 'conocimiento/bolsa-inversion/curva-de-tipos-y-prima-de-riesgo.md',
  resumen: 'Precio de un bono a partir de su rentabilidad única (TIR) o de una curva de tipos por plazo, o la TIR a partir del precio; con la tabla de flujos descontados y cuánto cambia el precio si los tipos suben.',
  tema: TEMAS.F,
  fichaFormulas: RESUMEN_FORMULAS,
  formula: ['TIR única: P = Σ C / (1 + TIR)^t + N / (1 + TIR)^n', 'Curva de tipos: P = Σ C / (1 + r_t)^t + N / (1 + r_n)^n'],
  campos: [
    { id: 'sentido', etiqueta: 'Cálculo', tipo: 'seleccion', defecto: 'tir->precio',
      opciones: [{ valor: 'tir->precio', etiqueta: 'De rentabilidad (yield) a precio' }, { valor: 'precio->tir', etiqueta: 'De precio a rentabilidad (yield)' },
        { valor: 'curva->precio', etiqueta: 'De curva de tipos por plazo (r1…rN) a precio' }] },
    { id: 'nominal', etiqueta: 'Nominal del bono', unidad: 'EUR', tipo: 'numero', defecto: '100' },
    { id: 'cupon', etiqueta: 'Cupón anual (coupon)', unidad: '%', tipo: 'porcentaje', defecto: '3,00' },
    { id: 'frecuencia', etiqueta: 'Pago del cupón', tipo: 'seleccion', defecto: '1',
      opciones: [{ valor: '1', etiqueta: 'Anual (bonos del Estado español y alemán)' }, { valor: '2', etiqueta: 'Semestral (Treasury, Gilt)' }] },
    { id: 'anios', etiqueta: 'Años hasta el vencimiento', unidad: 'años', tipo: 'entero', defecto: '10',
      visibleSi: { campo: 'sentido', valor: ['tir->precio', 'precio->tir'] } },
    { id: 'curva', etiqueta: 'Curva: un tipo anual por cada fecha de pago (r1; r2; …; rN)', unidad: '%', tipo: 'serie', defecto: '2,50; 2,80; 3,00; 3,20; 3,40',
      visibleSi: { campo: 'sentido', valor: 'curva->precio' } },
    { id: 'tir', etiqueta: 'Rentabilidad a vencimiento (TIR, yield)', unidad: '%', tipo: 'porcentaje', defecto: '3,50',
      visibleSi: { campo: 'sentido', valor: 'tir->precio' } },
    { id: 'precio', etiqueta: 'Precio (por 100 de nominal)', unidad: '% del nominal', tipo: 'numero', defecto: '95,84',
      visibleSi: { campo: 'sentido', valor: 'precio->tir' } },
    { id: 'choque', etiqueta: 'Escenario: subida de la rentabilidad', unidad: 'pb', tipo: 'entero', defecto: '100' },
  ],
  calcular(v) {
    noNegativo(v.cupon, 'Cupón');
    exigir(Number.isFinite(v.nominal) && v.nominal > 0, 'Nominal: debe ser mayor que 0');
    const f = Number(v.frecuencia);
    const choque = entero(v.choque, 'Escenario (pb)', 0);
    const curva = v.sentido === 'curva->precio';
    let precio; let y; let tipos; let anios;
    if (curva) {
      exigir(Array.isArray(v.curva) && v.curva.length > 0, 'Curva: escribe al menos un tipo (separados por punto y coma)');
      exigir(v.curva.length <= 120, 'Curva: como máximo 120 fechas de pago');
      tipos = v.curva.map((r) => r / 100 / f); // la serie se escribe en %
      precio = flujosBono({ cupon: v.cupon, frecuencia: f, tiposPeriodo: tipos }).precio; // P-044
      anios = v.curva.length / f;
      y = Number.isInteger(anios) ? tirBono({ precio, cupon: v.cupon, anios, frecuencia: f }) : null;
    } else {
      anios = entero(v.anios, 'Años');
      if (v.sentido === 'precio->tir') {
        exigir(Number.isFinite(v.precio) && v.precio > 0, 'Precio: debe ser mayor que 0');
        precio = v.precio;
        y = tirBono({ precio, cupon: v.cupon, anios, frecuencia: f }); // P-024 (con P-004)
      } else {
        exigir(Number.isFinite(v.tir) && v.tir > -0.5, 'Rentabilidad no válida');
        y = v.tir;
        precio = precioBono({ cupon: v.cupon, tir: y, anios, frecuencia: f }); // P-024
      }
      tipos = Array(anios * f).fill(y / f);
    }
    const tabla = flujosBono({ nominal: v.nominal, cupon: v.cupon, frecuencia: f, tiposPeriodo: tipos }); // P-044
    const precioEsc = curva
      ? flujosBono({ cupon: v.cupon, frecuencia: f, tiposPeriodo: tipos.map((r) => r + choque / 10000 / f) }).precio
      : precioBono({ cupon: v.cupon, tir: y + choque / 10000, anios, frecuencia: f });
    const avisos = [
      'Precio y rentabilidad se mueven en sentido contrario: si la rentabilidad sube, el precio baja (y más cuanto más largo es el bono).',
      'ℹ️ Supuesto: entre dos fechas de cupón el mercado añade el cupón corrido y usa la base Act/Act; aquí se calcula solo en fecha de cupón (ver la operación Cupón corrido).',
    ];
    if (curva && y === null) avisos.push('La TIR equivalente solo se muestra si el número de tipos corresponde a años completos.');
    return {
      resultados: [
        { id: 'precio', etiqueta: 'Precio (clean price, % del nominal)', valor: precio, formato: 'num:4', destacado: v.sentido !== 'precio->tir' },
        { id: 'tir', etiqueta: curva ? 'TIR equivalente de la curva (yield)' : 'Rentabilidad a vencimiento (yield)', valor: y, formato: 'pct:4', destacado: v.sentido === 'precio->tir' },
        { id: 'diferencialCupon', etiqueta: 'Rentabilidad − cupón (spread vs coupon)', valor: y === null ? null : diferencialPb(y * 100, v.cupon * 100), formato: 'num:1', nota: 'En pb. Positivo: el bono cotiza bajo la par.' },
        { id: 'importe', etiqueta: 'Importe del bono (precio × nominal / 100)', valor: precio * v.nominal / 100, formato: 'eur' },
        { grupo: 'Escenario', id: 'precioEscenario', etiqueta: curva ? `Precio si toda la curva sube ${choque} pb` : `Precio si la rentabilidad sube ${choque} pb`, valor: precioEsc, formato: 'num:4' },
        { grupo: 'Escenario', id: 'variacionPrecio', etiqueta: 'Variación del precio', valor: precioEsc / precio - 1, formato: 'pct:3', variacion: 'normal' },
      ],
      convenciones: {
        base: 'En fecha de pago de cupón: sin cupón corrido (precio limpio = sucio); periodos enteros',
        periodicidad: `Cupón ${f === 1 ? 'anual' : 'semestral'}; ${curva ? 'cada tipo de la curva se divide entre la frecuencia y se compone por periodos' : 'la rentabilidad se compone con la misma frecuencia'}`,
        nominalEfectivo: 'Precio por 100 de nominal; importe en euros sobre el nominal indicado; rentabilidad anual',
        comisiones: 'Sin comisiones ni impuestos',
      },
      avisos,
      tabla: {
        nombreCsv: 'flujos-bono.csv',
        columnas: [
          { id: 't', etiqueta: 'Periodo', formato: 'entero' },
          { id: 'tipoAnual', etiqueta: 'Tipo de descuento (anual)', formato: 'pct:4' },
          { id: 'cupon', etiqueta: 'Cupón', formato: 'eur' },
          { id: 'principal', etiqueta: 'Principal', formato: 'eur' },
          { id: 'flujo', etiqueta: 'Flujo', formato: 'eur' },
          { id: 'factor', etiqueta: 'Factor de descuento', formato: 'num:6' },
          { id: 'valorActual', etiqueta: 'Valor actual', formato: 'eur' },
        ],
        filas: tabla.filas.map((x) => ({ ...x, tipoAnual: x.tipo * f })),
      },
    };
  },
};
