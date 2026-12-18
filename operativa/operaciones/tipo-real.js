import { fisher, capitalFinal } from '../lib/finanzas.js';
import { exigir, RESUMEN_FORMULAS, TEMAS } from './_comun.js';

const NOMBRES = { real: 'Tipo real', nominal: 'Tipo nominal', inflacion: 'Inflación' };

export default {
  id: 'tipo-real',
  titulo: 'Tipo de interés real (Fisher)',
  tituloIngles: 'Real interest rate (Fisher)',
  categoria: 'tipos-interes',
  ficha: 'conocimiento/tipos-interes/equivalencia-de-tipos.md',
  resumen: 'Ecuación de Fisher: despeja el tipo real, el nominal o la inflación; exacto y aproximado, y poder adquisitivo de un capital.',
  tema: TEMAS.A,
  fichaFormulas: RESUMEN_FORMULAS,
  formula: ['(1 + RFF) = (1 + RR) · (1 + π)', 'RR = (1 + RFF) / (1 + π) − 1;  RFF = (1 + RR)(1 + π) − 1;  π = (1 + RFF) / (1 + RR) − 1'],
  campos: [
    { id: 'incognita', etiqueta: 'Qué quieres calcular', tipo: 'seleccion', defecto: 'real',
      opciones: [
        { valor: 'real', etiqueta: 'Tipo real (RR), con el nominal y la inflación' },
        { valor: 'nominal', etiqueta: 'Tipo nominal (RFF), con el real y la inflación' },
        { valor: 'inflacion', etiqueta: 'Inflación (π), con el nominal y el real' },
      ] },
    { id: 'nominal', etiqueta: 'Tipo nominal anual (efectivo, RFF)', unidad: '%', tipo: 'porcentaje', defecto: '3,00', visibleSi: { campo: 'incognita', valor: ['real', 'inflacion'] } },
    { id: 'real', etiqueta: 'Tipo real anual (RR)', unidad: '%', tipo: 'porcentaje', defecto: '0,78', visibleSi: { campo: 'incognita', valor: ['nominal', 'inflacion'] } },
    { id: 'inflacion', etiqueta: 'Inflación anual (π)', unidad: '%', tipo: 'porcentaje', defecto: '2,20', ayuda: 'Dato o escenario (IPC o IPCA interanual).', visibleSi: { campo: 'incognita', valor: ['real', 'nominal'] } },
    { id: 'capital', etiqueta: 'Capital (opcional)', unidad: 'EUR', tipo: 'numero', opcional: true, defecto: '10.000' },
    { id: 'anios', etiqueta: 'Plazo (opcional)', unidad: 'años', tipo: 'numero', opcional: true, defecto: '5' },
  ],
  calcular(v) {
    const f = fisher({ incognita: v.incognita, nominal: v.nominal, real: v.real, inflacion: v.inflacion });
    const aprox = { real: f.nominal - f.inflacion, nominal: f.real + f.inflacion, inflacion: f.nominal - f.real }[v.incognita];
    const exacto = f[v.incognita];
    const formulaExacta = { real: '(1 + RFF) / (1 + π) − 1', nominal: '(1 + RR) · (1 + π) − 1', inflacion: '(1 + RFF) / (1 + RR) − 1' }[v.incognita];
    const formulaAprox = { real: 'RFF − π', nominal: 'RR + π', inflacion: 'RFF − RR' }[v.incognita];
    const r = { exacto: f.real };
    const resultados = [
      { id: v.incognita, etiqueta: `${NOMBRES[v.incognita]} exacto: ${formulaExacta}`, valor: exacto, formato: 'pct:4', destacado: true },
      { id: 'aproximado', etiqueta: `Aproximación ${formulaAprox}`, valor: aprox, formato: 'pct:4' },
      { id: 'error', etiqueta: 'Error de la aproximación', valor: aprox - exacto, formato: 'pp:4' },
    ];
    if (v.capital !== null && v.anios !== null) {
      exigir(v.capital > 0 && v.anios > 0, 'Capital y plazo deben ser mayores que 0');
      const nominalFinal = capitalFinal({ capital: v.capital, tipo: f.nominal, anios: v.anios });
      resultados.push(
        { id: 'nominalFinal', etiqueta: 'Capital final nominal', valor: nominalFinal, formato: 'eur', grupo: 'Poder adquisitivo' },
        { id: 'realFinal', etiqueta: 'Capital final en euros de hoy', valor: capitalFinal({ capital: v.capital, tipo: r.exacto, anios: v.anios }), formato: 'eur', grupo: 'Poder adquisitivo' },
      );
    }
    return {
      resultados,
      convenciones: {
        base: 'Tipos anuales efectivos', periodicidad: 'Anual, capitalización compuesta',
        nominalEfectivo: 'Nominal (en euros corrientes) → real (en euros constantes)', comisiones: 'Sin comisiones ni impuestos',
      },
      avisos: r.exacto < 0 ? ['Tipo real negativo: el capital pierde poder adquisitivo aunque genere intereses.'] : [],
    };
  },
};
