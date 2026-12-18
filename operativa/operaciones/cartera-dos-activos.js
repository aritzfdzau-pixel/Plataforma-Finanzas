import { carteraDosActivos } from '../lib/finanzas.js';
import { exigir, RESUMEN_FORMULAS, TEMAS } from './_comun.js';

export default {
  id: 'cartera-dos-activos',
  titulo: 'Riesgo de una cartera de dos activos',
  tituloIngles: 'Two-asset portfolio risk',
  categoria: 'bolsa-inversion',
  ficha: 'conocimiento/bolsa-inversion/fondos-de-inversion.md',
  resumen: 'Volatilidad de una cartera con dos activos según sus pesos, sus volatilidades y la correlación (o covarianza) entre ellos; muestra el efecto de la diversificación.',
  tema: TEMAS.G,
  fichaFormulas: RESUMEN_FORMULAS,
  formula: ['σc = √(w1²·σ1² + w2²·σ2² + 2·w1·w2·Cov12)', 'Cov12 = ρ12 · σ1 · σ2;  Rc = w1·R1 + w2·R2'],
  campos: [
    { id: 'w1', etiqueta: 'Peso del activo 1 (w1)', unidad: '%', tipo: 'porcentaje', defecto: '60' },
    { id: 'w2', etiqueta: 'Peso del activo 2 (w2)', unidad: '%', tipo: 'porcentaje', defecto: '40' },
    { id: 'sigma1', etiqueta: 'Volatilidad del activo 1 (σ1)', unidad: '%', tipo: 'porcentaje', defecto: '20' },
    { id: 'sigma2', etiqueta: 'Volatilidad del activo 2 (σ2)', unidad: '%', tipo: 'porcentaje', defecto: '10' },
    { id: 'relacion', etiqueta: 'Relación entre los activos', tipo: 'seleccion', defecto: 'correlacion',
      opciones: [{ valor: 'correlacion', etiqueta: 'Correlación (ρ, entre −1 y 1)' }, { valor: 'covarianza', etiqueta: 'Covarianza (en decimal, p. ej. 0,006)' }] },
    { id: 'correlacion', etiqueta: 'Correlación (ρ12)', unidad: 'entre −1 y 1', tipo: 'numero', defecto: '0,3', visibleSi: { campo: 'relacion', valor: 'correlacion' } },
    { id: 'covarianza', etiqueta: 'Covarianza (Cov12)', unidad: 'decimal', tipo: 'numero', defecto: '0,006', visibleSi: { campo: 'relacion', valor: 'covarianza' } },
    { id: 'r1', etiqueta: 'Rentabilidad esperada del activo 1 (opcional)', unidad: '%', tipo: 'porcentaje', defecto: '', opcional: true },
    { id: 'r2', etiqueta: 'Rentabilidad esperada del activo 2 (opcional)', unidad: '%', tipo: 'porcentaje', defecto: '', opcional: true },
  ],
  calcular(v) {
    exigir(v.w1 >= 0 && v.w2 >= 0, 'Pesos: no pueden ser negativos (sin posiciones cortas)');
    const usarCov = v.relacion === 'covarianza';
    exigir(Number.isFinite(usarCov ? v.covarianza : v.correlacion), usarCov ? 'Covarianza: no válida' : 'Correlación: no válida');
    const c = carteraDosActivos({
      w1: v.w1, w2: v.w2, sigma1: v.sigma1, sigma2: v.sigma2,
      correlacion: usarCov ? null : v.correlacion, covarianza: usarCov ? v.covarianza : null, r1: v.r1, r2: v.r2,
    }); // P-047
    const res = [
      { id: 'sigma', etiqueta: 'Volatilidad de la cartera (σc)', valor: c.sigma, formato: 'pct:2', destacado: true },
      { id: 'varianza', etiqueta: 'Varianza de la cartera (σc²)', valor: c.varianza, formato: 'num:6' },
      { id: usarCov ? 'correlacionImplicita' : 'covarianza', etiqueta: usarCov ? 'Correlación implícita (ρ12)' : 'Covarianza (Cov12)', valor: usarCov ? c.correlacion : c.covarianza, formato: usarCov ? 'num:4' : 'num:6' },
      { grupo: 'Diversificación', id: 'sigmaSinDiversificar', etiqueta: 'Volatilidad media ponderada (sin diversificar, ρ = 1)', valor: c.sigmaSinDiversificar, formato: 'pct:2' },
      { grupo: 'Diversificación', id: 'ahorro', etiqueta: 'Reducción de riesgo por diversificar', valor: c.sigma - c.sigmaSinDiversificar, formato: 'pp:2' },
    ];
    if (c.rentabilidad !== null) res.splice(1, 0, { id: 'rentabilidad', etiqueta: 'Rentabilidad esperada de la cartera (Rc)', valor: c.rentabilidad, formato: 'pct:2', destacado: true });
    const avisos = [];
    if ((v.r1 === null) !== (v.r2 === null)) avisos.push('Para la rentabilidad esperada de la cartera hacen falta R1 y R2.');
    return {
      resultados: res,
      convenciones: {
        base: 'Volatilidades y rentabilidades del mismo plazo (normalmente anual)', periodicidad: 'La de los datos',
        nominalEfectivo: 'Pesos en % del valor de la cartera; suman 100 %', comisiones: 'No aplica',
      },
      avisos,
    };
  },
};
