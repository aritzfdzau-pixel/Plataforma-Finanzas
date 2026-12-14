import { rarocOperacion } from '../lib/finanzas.js';
import { positivo, noNegativo, exigir } from './_comun.js';

const PRODUCTOS = { prestamo: 'Préstamo', credito: 'Póliza o línea de crédito', aval: 'Aval o garantía' };
const CON_INTERES = ['prestamo', 'credito'];

export default {
  id: 'raroc-operacion',
  titulo: 'RAROC de un préstamo, crédito o aval',
  tituloIngles: 'Risk-adjusted return on capital (RAROC)',
  categoria: 'empresas',
  ficha: 'conocimiento/empresas/raroc.md',
  resumen: 'Rentabilidad ajustada al riesgo de una operación: margen, pérdida esperada, capital consumido, RAROC frente al coste de capital y tipo mínimo.',
  campos: [
    { id: 'producto', etiqueta: 'Producto', tipo: 'seleccion', defecto: 'prestamo', grupo: 'Operación',
      opciones: Object.entries(PRODUCTOS).map(([valor, etiqueta]) => ({ valor, etiqueta })) },
    { id: 'importe', etiqueta: 'Importe (préstamo, límite de la póliza o importe avalado)', unidad: 'EUR', tipo: 'numero', defecto: '1.000.000', grupo: 'Operación' },
    { id: 'dispuesto', etiqueta: 'Saldo medio dispuesto', unidad: 'EUR', tipo: 'numero', defecto: '300.000', grupo: 'Operación', visibleSi: { campo: 'producto', valor: 'credito' } },
    { id: 'ccf', etiqueta: 'Factor de conversión (CCF) del no dispuesto o del aval', unidad: '%', tipo: 'porcentaje', defecto: '50', grupo: 'Operación',
      visibleSi: { campo: 'producto', valor: ['credito', 'aval'] } },
    { id: 'plazo', etiqueta: 'Plazo de la operación', unidad: 'años', tipo: 'numero', defecto: '5', grupo: 'Operación' },

    { id: 'tipoCliente', etiqueta: 'Tipo de interés al cliente (TIN)', unidad: '%', tipo: 'porcentaje', defecto: '5,50', grupo: 'Ingresos',
      visibleSi: { campo: 'producto', valor: CON_INTERES } },
    { id: 'costeFondos', etiqueta: 'Coste de fondos (tipo de transferencia)', unidad: '%', tipo: 'porcentaje', defecto: '3,00', grupo: 'Ingresos',
      visibleSi: { campo: 'producto', valor: CON_INTERES } },
    { id: 'comisionRiesgo', etiqueta: 'Comisión de riesgo anual del aval', unidad: '%', tipo: 'porcentaje', defecto: '1,00', grupo: 'Ingresos',
      visibleSi: { campo: 'producto', valor: 'aval' } },
    { id: 'apertura', etiqueta: 'Comisión de apertura o formalización (sobre el importe)', unidad: '%', tipo: 'porcentaje', defecto: '0,50', grupo: 'Ingresos' },
    { id: 'noDisponibilidad', etiqueta: 'Comisión de no disponibilidad (anual, sobre el no dispuesto)', unidad: '%', tipo: 'porcentaje', defecto: '0,15', grupo: 'Ingresos',
      visibleSi: { campo: 'producto', valor: 'credito' } },
    { id: 'otrosIngresos', etiqueta: 'Otros ingresos anuales de la operación (opcional)', unidad: 'EUR', tipo: 'numero', defecto: '0', grupo: 'Ingresos' },

    { id: 'opex', etiqueta: 'Costes operativos (anual, sobre el importe)', unidad: '%', tipo: 'porcentaje', defecto: '0,40', grupo: 'Riesgo y costes' },
    { id: 'pd', etiqueta: 'Probabilidad de impago a un año (PD)', unidad: '%', tipo: 'porcentaje', defecto: '1,00', grupo: 'Riesgo y costes' },
    { id: 'lgd', etiqueta: 'Severidad (LGD)', unidad: '%', tipo: 'porcentaje', defecto: '45', grupo: 'Riesgo y costes' },

    { id: 'ponderacion', etiqueta: 'Ponderación por riesgo (RW)', unidad: '%', tipo: 'porcentaje', defecto: '100', grupo: 'Capital' },
    { id: 'ratioCapital', etiqueta: 'Ratio de capital exigido', unidad: '%', tipo: 'porcentaje', defecto: '11,00', grupo: 'Capital' },
    { id: 'tipoSinRiesgo', etiqueta: 'Remuneración del capital (tipo sin riesgo, opcional)', unidad: '%', tipo: 'porcentaje', defecto: '0', grupo: 'Capital' },
    { id: 'impuesto', etiqueta: 'Impuesto sobre beneficios', unidad: '%', tipo: 'porcentaje', defecto: '25', grupo: 'Capital' },
    { id: 'costeCapital', etiqueta: 'Coste de capital objetivo (hurdle rate)', unidad: '%', tipo: 'porcentaje', defecto: '11,00', grupo: 'Capital' },
  ],
  calcular(v) {
    const producto = v.producto;
    const importe = positivo(v.importe, 'Importe');
    const plazo = positivo(v.plazo, 'Plazo');
    for (const [k, n] of [['apertura', 'Comisión de apertura'], ['otrosIngresos', 'Otros ingresos'], ['opex', 'Costes operativos'], ['pd', 'PD'], ['lgd', 'LGD'],
      ['ponderacion', 'Ponderación'], ['ratioCapital', 'Ratio de capital'], ['tipoSinRiesgo', 'Remuneración del capital'], ['impuesto', 'Impuesto'], ['costeCapital', 'Coste de capital']]) noNegativo(v[k], n);
    exigir(v.ponderacion > 0 && v.ratioCapital > 0, 'Ponderación y ratio de capital: deben ser mayores que 0 (sin capital no hay RAROC)');
    if (producto === 'credito') {
      noNegativo(v.dispuesto, 'Saldo medio dispuesto');
      exigir(v.dispuesto <= importe, 'Saldo medio dispuesto: no puede superar el límite de la póliza');
    }
    if (producto !== 'prestamo') exigir(v.ccf > 0 && v.ccf <= 1, 'CCF: debe estar entre 0 % (sin incluir) y 100 %');
    const r = rarocOperacion({ // P-035
      producto, importe, plazoAnios: plazo, dispuesto: v.dispuesto ?? 0, ccf: v.ccf ?? 0,
      tipoCliente: v.tipoCliente ?? 0, costeFondos: v.costeFondos ?? 0, comisionRiesgo: v.comisionRiesgo ?? 0,
      apertura: v.apertura, noDisponibilidad: v.noDisponibilidad ?? 0, otrosIngresos: v.otrosIngresos ?? 0,
      opex: v.opex, pd: v.pd, lgd: v.lgd, ponderacion: v.ponderacion, ratioCapital: v.ratioCapital,
      tipoSinRiesgo: v.tipoSinRiesgo ?? 0, impuesto: v.impuesto, costeCapital: v.costeCapital,
    });

    const estado = r.raroc >= v.costeCapital
      ? { nivel: 'ok', texto: 'cubre el coste de capital' }
      : r.raroc >= 0 ? { nivel: 'vigilancia', texto: 'por debajo del coste de capital' } : { nivel: 'alto', texto: 'destruye valor (beneficio negativo)' };
    const minimo = producto === 'aval'
      ? { id: 'comisionMinima', etiqueta: 'Comisión de riesgo mínima para llegar al coste de capital', valor: r.comisionMinima, formato: 'pct:3', destacado: true }
      : r.tipoMinimo === null
        ? { id: 'tipoMinimo', etiqueta: 'Tipo mínimo al cliente para llegar al coste de capital', valor: 'no calculable (sin saldo dispuesto)', formato: 'texto', destacado: true }
        : { id: 'tipoMinimo', etiqueta: 'Tipo mínimo al cliente para llegar al coste de capital', valor: r.tipoMinimo, formato: 'pct:3', destacado: true };
    const resultados = [
      { id: 'raroc', etiqueta: 'RAROC (rentabilidad ajustada al riesgo)', valor: r.raroc, formato: 'pct:2', destacado: true, estado },
      { id: 'valorAnadido', etiqueta: 'Valor añadido anual (beneficio − coste de capital)', valor: r.valorAnadido, formato: 'eur', destacado: true },
      minimo,
      ...(r.tipoMinimo !== null ? [{ id: 'margenMinimo', etiqueta: 'Margen mínimo sobre el coste de fondos', valor: r.tipoMinimo - (v.costeFondos ?? 0), formato: 'pct:3' }] : []),
      { grupo: 'Cuenta de resultados de un año tipo', id: 'intereses', etiqueta: 'Intereses cobrados', valor: r.intereses, formato: 'eur' },
      { grupo: 'Cuenta de resultados de un año tipo', id: 'costeFondos', etiqueta: '− Coste de fondos', valor: r.costeFondos, formato: 'eur' },
      { grupo: 'Cuenta de resultados de un año tipo', id: 'margenFinanciero', etiqueta: '= Margen financiero', valor: r.margenFinanciero, formato: 'eur' },
      { grupo: 'Cuenta de resultados de un año tipo', id: 'comisiones', etiqueta: '+ Comisiones (apertura repartida, no disponibilidad, riesgo y otros)', valor: r.comisiones, formato: 'eur' },
      { grupo: 'Cuenta de resultados de un año tipo', id: 'margenOrdinario', etiqueta: '= Margen ordinario', valor: r.margenOrdinario, formato: 'eur' },
      { grupo: 'Cuenta de resultados de un año tipo', id: 'costesOperativos', etiqueta: '− Costes operativos', valor: r.costesOperativos, formato: 'eur' },
      { grupo: 'Cuenta de resultados de un año tipo', id: 'perdidaEsperada', etiqueta: '− Pérdida esperada (PD × LGD × EAD)', valor: r.perdidaEsperada, formato: 'eur' },
      { grupo: 'Cuenta de resultados de un año tipo', id: 'rendimientoCapital', etiqueta: '+ Remuneración del capital', valor: r.rendimientoCapital, formato: 'eur' },
      { grupo: 'Cuenta de resultados de un año tipo', id: 'bai', etiqueta: '= Beneficio antes de impuestos', valor: r.bai, formato: 'eur' },
      { grupo: 'Cuenta de resultados de un año tipo', id: 'beneficio', etiqueta: '= Beneficio después de impuestos', valor: r.beneficio, formato: 'eur' },
      { grupo: 'Exposición y capital', id: 'dispuesto', etiqueta: 'Saldo dispuesto (genera intereses)', valor: r.dispuesto, formato: 'eur' },
      { grupo: 'Exposición y capital', id: 'ead', etiqueta: 'Exposición en caso de impago (EAD)', valor: r.ead, formato: 'eur' },
      { grupo: 'Exposición y capital', id: 'apr', etiqueta: 'Activos ponderados por riesgo (EAD × RW)', valor: r.ead * v.ponderacion, formato: 'eur' },
      { grupo: 'Exposición y capital', id: 'capital', etiqueta: 'Capital consumido', valor: r.capital, formato: 'eur' },
      { grupo: 'Exposición y capital', id: 'perdidaEsperadaPct', etiqueta: 'Pérdida esperada (% de la EAD)', valor: v.pd * v.lgd, formato: 'pct:3' },
    ];
    const avisos = [
      'Año tipo: los importes son anuales y estables (saldo medio, comisión de apertura repartida entre los años del plazo); no es un calendario año a año. Para una financiación con tramos y amortización, usa el Estructurador.',
      'ℹ️ Supuesto: capital = EAD × ponderación × ratio de capital (método estándar simplificado). PD, LGD, CCF, costes y coste de capital son supuestos de estudio que decides tú; no son los parámetros de ninguna entidad.',
      'El RAROC compara el beneficio con el capital que consume la operación; si es menor que el coste de capital, la operación no crea valor aunque tenga beneficio.',
    ];
    if (r.bai < 0) avisos.unshift('El beneficio antes de impuestos es negativo: el impuesto se aplica igual (como si compensara otros beneficios).');
    if (producto === 'credito' && r.dispuesto === 0) avisos.unshift('Sin saldo dispuesto no hay intereses: no se calcula el tipo mínimo.');
    return {
      resultados,
      convenciones: {
        base: 'Año tipo (importes anuales; intereses sobre el saldo medio)',
        periodicidad: 'Anual; la comisión de apertura se reparte a partes iguales entre los años del plazo',
        nominalEfectivo: 'Tipos nominales anuales; RAROC = beneficio después de impuestos / capital',
        comisiones: 'Incluidas: apertura, no disponibilidad, riesgo del aval y otros ingresos',
      },
      avisos,
    };
  },
};
