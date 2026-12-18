import { rentabilidadEfectiva, tasaGeometrica } from '../lib/finanzas.js';
import { positivo, exigir, RESUMEN_FORMULAS, TEMAS } from './_comun.js';

export default {
  id: 'rentabilidad-efectiva',
  titulo: 'Rentabilidad efectiva anual y tasa geométrica (TGR)',
  tituloIngles: 'Effective annual return and geometric mean return',
  categoria: 'tipos-interes',
  ficha: 'conocimiento/tipos-interes/capitalizacion-y-depositos.md',
  resumen: 'Rentabilidad anual equivalente entre un capital inicial y uno final, o tasa geométrica de una serie de rentabilidades anuales.',
  tema: TEMAS.A,
  fichaFormulas: RESUMEN_FORMULAS,
  formula: ['RE = (Cn / C0)^(1/n) − 1', 'TGR = [(1 + R1) · (1 + R2) · … · (1 + Rn)]^(1/n) − 1'],
  campos: [
    { id: 'modo', etiqueta: 'Qué quieres calcular', tipo: 'seleccion', defecto: 're',
      opciones: [
        { valor: 're', etiqueta: 'Rentabilidad efectiva anual (de C0 a Cn en n años)' },
        { valor: 'tgr', etiqueta: 'Tasa geométrica de una serie de rentabilidades (TGR)' },
      ] },
    { id: 'inicial', etiqueta: 'Capital inicial (C0)', unidad: 'EUR', tipo: 'numero', defecto: '1.000', visibleSi: { campo: 'modo', valor: 're' } },
    { id: 'final', etiqueta: 'Capital final (Cn)', unidad: 'EUR', tipo: 'numero', defecto: '1.500', visibleSi: { campo: 'modo', valor: 're' } },
    { id: 'anios', etiqueta: 'Plazo (n)', unidad: 'años', tipo: 'numero', defecto: '5', visibleSi: { campo: 'modo', valor: 're' } },
    { id: 'rentabilidades', etiqueta: 'Rentabilidades de cada periodo', unidad: '%', tipo: 'serie', defecto: '10\n-5\n8',
      ayuda: 'Una por línea o separadas por «;», en % (p. ej. 10; −5; 8).', visibleSi: { campo: 'modo', valor: 'tgr' } },
  ],
  calcular(v) {
    if (v.modo === 'tgr') {
      exigir(Array.isArray(v.rentabilidades) && v.rentabilidades.length >= 1, 'Introduce al menos una rentabilidad');
      const r = v.rentabilidades.map((x) => x / 100);
      const g = tasaGeometrica(r);
      return {
        resultados: [
          { id: 'tgr', etiqueta: 'Tasa geométrica de rentabilidad (TGR)', valor: g.tgr, formato: 'pct:4', destacado: true },
          { id: 'acumulada', etiqueta: 'Rentabilidad acumulada Π(1 + Rt) − 1', valor: g.acumulada, formato: 'pct:4' },
          { id: 'aritmetica', etiqueta: 'Media aritmética (para comparar)', valor: g.aritmetica, formato: 'pct:4',
            nota: 'La media aritmética sobrestima lo que de verdad se gana cuando las rentabilidades varían.' },
          { id: 'periodos', etiqueta: 'Periodos', valor: r.length, formato: 'entero' },
        ],
        convenciones: {
          base: 'Periodos iguales (normalmente años)', periodicidad: 'Capitalización compuesta: cada periodo se reinvierte',
          nominalEfectivo: 'Rentabilidades efectivas por periodo', comisiones: 'Las que ya incluyan las rentabilidades',
        },
        avisos: [],
        tabla: {
          nombreCsv: 'tgr.csv',
          columnas: [{ id: 't', etiqueta: 'Periodo', formato: 'entero' }, { id: 'r', etiqueta: 'Rentabilidad', formato: 'pct:2' }, { id: 'valor', etiqueta: 'Valor de 100', formato: 'num:4' }],
          filas: r.map((x, k) => ({ t: k + 1, r: x, valor: 100 * r.slice(0, k + 1).reduce((p, y) => p * (1 + y), 1) })),
        },
      };
    }
    const C0 = positivo(v.inicial, 'Capital inicial');
    exigir(Number.isFinite(v.final) && v.final >= 0, 'Capital final: debe ser mayor o igual que 0');
    exigir(Number.isFinite(v.anios) && v.anios > 0 && v.anios <= 100, 'Plazo: entre 0 y 100 años');
    const re = rentabilidadEfectiva(C0, v.final, v.anios);
    return {
      resultados: [
        { id: 're', etiqueta: 'Rentabilidad efectiva anual (RE)', valor: re, formato: 'pct:4', destacado: true },
        { id: 'total', etiqueta: 'Rentabilidad total del periodo (Cn / C0 − 1)', valor: v.final / C0 - 1, formato: 'pct:4' },
        { id: 'ganancia', etiqueta: 'Ganancia (Cn − C0)', valor: v.final - C0, formato: 'eur', variacion: true },
      ],
      convenciones: {
        base: 'Años (admite decimales)', periodicidad: 'Capitalización compuesta anual',
        nominalEfectivo: 'Tipo efectivo anual', comisiones: 'Sin comisiones ni impuestos',
      },
      avisos: [],
    };
  },
};
