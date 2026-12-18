import { esperanzaMatematica } from '../lib/finanzas.js';
import { leerNumero } from '../../web/js/lib/formato.js';
import { exigir, RESUMEN_FORMULAS, TEMAS } from './_comun.js';

/** Lee «valor; probabilidad» por línea (también con tabulador). Ignora vacías y las que empiezan por «#». */
export function leerEscenarios(texto, enPorcentaje = true) {
  const escenarios = [];
  String(texto ?? '').split(/\r?\n/).forEach((bruta, k) => {
    const linea = bruta.trim();
    if (!linea || linea.startsWith('#')) return;
    const partes = linea.split(/\s*[;\t]\s*/);
    exigir(partes.length >= 2, `Línea ${k + 1}: escribe «valor; probabilidad»`);
    const valor = leerNumero(partes[0]);
    const p = leerNumero(partes[1].replace('%', ''));
    exigir(Number.isFinite(valor), `Línea ${k + 1}: valor no válido «${partes[0]}»`);
    exigir(Number.isFinite(p), `Línea ${k + 1}: probabilidad no válida «${partes[1]}»`);
    escenarios.push({ valor, probabilidad: enPorcentaje ? p / 100 : p, nombre: partes.slice(2).join(' ').trim() || `Escenario ${escenarios.length + 1}` });
  });
  return escenarios;
}

export default {
  id: 'esperanza-escenarios',
  titulo: 'Esperanza matemática de escenarios',
  tituloIngles: 'Expected value of scenarios',
  categoria: 'bolsa-inversion',
  ficha: 'conocimiento/bolsa-inversion/estadistica-y-riesgo.md',
  resumen: 'Valor esperado de una inversión con varios escenarios, cada uno con su resultado y su probabilidad; también su varianza y desviación típica.',
  tema: TEMAS.B,
  fichaFormulas: RESUMEN_FORMULAS,
  formula: ['E(x) = Σ xi · P(xi)', 'σ² = Σ P(xi) · (xi − E(x))²;  ΣP(xi) = 1'],
  campos: [
    { id: 'escenarios', etiqueta: 'Escenarios (valor; probabilidad)', tipo: 'lineas', defecto: '10; 60\n-5; 40',
      ayuda: 'Uno por línea: «valor; probabilidad[; nombre]». Ejemplo: 10; 60 (un 10 con probabilidad 60 %). Las probabilidades deben sumar 100 %.' },
    { id: 'formatoProbabilidad', etiqueta: 'Probabilidades escritas en', tipo: 'seleccion', defecto: 'porcentaje',
      opciones: [{ valor: 'porcentaje', etiqueta: '% (60 = 60 %)' }, { valor: 'decimal', etiqueta: 'Tanto por uno (0,6 = 60 %)' }] },
  ],
  calcular(v) {
    const esc = leerEscenarios(v.escenarios, v.formatoProbabilidad === 'porcentaje');
    exigir(esc.length >= 1, 'Introduce al menos un escenario');
    const r = esperanzaMatematica(esc);
    return {
      resultados: [
        { id: 'esperanza', etiqueta: 'Esperanza matemática E(x)', valor: r.esperanza, formato: 'num:4', destacado: true },
        { id: 'desviacion', etiqueta: 'Desviación típica de los escenarios (σ)', valor: r.desviacion, formato: 'num:4' },
        { id: 'varianza', etiqueta: 'Varianza (σ²)', valor: r.varianza, formato: 'num:4' },
        { id: 'escenarios', etiqueta: 'Escenarios', valor: esc.length, formato: 'entero' },
      ],
      convenciones: {
        base: 'Probabilidades que suman 100 %', periodicidad: 'Un único horizonte',
        nominalEfectivo: 'Mismas unidades que los valores (si son rentabilidades en %, el resultado en %)', comisiones: 'No aplica',
      },
      avisos: ['La esperanza es una media ponderada: no tiene por qué coincidir con ningún escenario posible.'],
      tabla: {
        nombreCsv: 'escenarios.csv',
        columnas: [{ id: 'nombre', etiqueta: 'Escenario', formato: 'texto' }, { id: 'valor', etiqueta: 'Valor (xi)', formato: 'num:4' },
          { id: 'probabilidad', etiqueta: 'P(xi)', formato: 'pct:2' }, { id: 'producto', etiqueta: 'xi · P(xi)', formato: 'num:4' }],
        filas: esc.map((e) => ({ ...e, producto: e.valor * e.probabilidad })),
      },
    };
  },
};
