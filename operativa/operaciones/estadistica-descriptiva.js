import { estadisticaDescriptiva } from '../lib/finanzas.js';
import { exigir, RESUMEN_FORMULAS, TEMAS } from './_comun.js';

export default {
  id: 'estadistica-descriptiva',
  titulo: 'Varianza y desviación típica',
  tituloIngles: 'Variance and standard deviation',
  categoria: 'bolsa-inversion',
  ficha: 'conocimiento/bolsa-inversion/estadistica-y-riesgo.md',
  resumen: 'Media, varianza y desviación típica de una lista de datos (p. ej. rentabilidades): poblacional con n, como en el resumen, y muestral con n − 1.',
  tema: TEMAS.B,
  fichaFormulas: RESUMEN_FORMULAS,
  formula: ['X̄ = Σ Xi / n', 'S² = Σ (Xi − X̄)² / n;  S = √S²', 'Muestral: s² = Σ (Xi − X̄)² / (n − 1)'],
  campos: [
    { id: 'datos', etiqueta: 'Datos', tipo: 'serie', defecto: '2\n4\n6',
      ayuda: 'Uno por línea o separados por «;». Si son rentabilidades, escríbelas en % (p. ej. 8; −3; 12): los resultados salen en las mismas unidades.' },
  ],
  calcular(v) {
    exigir(Array.isArray(v.datos) && v.datos.length >= 2, 'Introduce al menos 2 datos');
    const e = estadisticaDescriptiva(v.datos);
    return {
      resultados: [
        { id: 'media', etiqueta: 'Media (X̄)', valor: e.media, formato: 'num:4' },
        { id: 'varianza', etiqueta: 'Varianza S² (poblacional, ÷ n)', valor: e.varianza, formato: 'num:4', destacado: true },
        { id: 'desviacion', etiqueta: 'Desviación típica S (poblacional, ÷ n)', valor: e.desviacion, formato: 'num:4', destacado: true },
        { id: 'n', etiqueta: 'Número de datos (n)', valor: e.n, formato: 'entero' },
        { grupo: 'Muestral (÷ n − 1), dato secundario', id: 'varianzaMuestral', etiqueta: 'Varianza muestral s²', valor: e.varianzaMuestral, formato: 'num:4',
          nota: 'Como VAR.S de Excel o VAR de LibreOffice: se usa cuando los datos son una muestra de algo mayor.' },
        { grupo: 'Muestral (÷ n − 1), dato secundario', id: 'desviacionMuestral', etiqueta: 'Desviación típica muestral s', valor: e.desviacionMuestral, formato: 'num:4' },
        { grupo: 'Rango', id: 'minimo', etiqueta: 'Mínimo', valor: e.minimo, formato: 'num:4' },
        { grupo: 'Rango', id: 'maximo', etiqueta: 'Máximo', valor: e.maximo, formato: 'num:4' },
      ],
      convenciones: {
        base: 'Poblacional: divisor n (el del resumen de fórmulas); muestral: n − 1', periodicidad: 'La de los datos (sin anualizar)',
        nominalEfectivo: 'Mismas unidades que los datos (la varianza, en unidades al cuadrado)', comisiones: 'No aplica',
      },
      avisos: ['S² y S usan n, como en los apuntes (VAR.P / DESVEST.P). La muestral (n − 1) es la de VAR.S / DESVEST.M y siempre sale algo mayor.'],
      tabla: {
        nombreCsv: 'desviaciones.csv',
        columnas: [{ id: 'i', etiqueta: 'i', formato: 'entero' }, { id: 'x', etiqueta: 'Xi', formato: 'num:4' }, { id: 'd', etiqueta: 'Xi − X̄', formato: 'num:4' }, { id: 'd2', etiqueta: '(Xi − X̄)²', formato: 'num:4' }],
        filas: v.datos.map((x, k) => ({ i: k + 1, x, d: x - e.media, d2: (x - e.media) ** 2 })),
      },
    };
  },
};
