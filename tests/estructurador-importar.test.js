// Importar datos desde un archivo en el estructurador y en el análisis de sensibilidad (D-059).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import op from '../operativa/operaciones/estructurador-financiacion.js';
import opSens from '../operativa/operaciones/sensibilidad-financiacion.js';
import { defaults, calcularEstructura, clonar, valoresSerie } from '../operativa/lib/estructuracion.js';
import { datosDesdeFilas, plantillaOperacion, separarCeldasUnicas } from '../web/js/lib/importar-datos.js';
import { leerFilasCsv } from '../web/js/lib/extracto.js';
import { leerCampos } from '../web/js/lib/campos.js';

/** Lo mismo que hace la interfaz con un CSV: leer, mezclar con lo actual y aplicar solo lo reconocido. */
function importarCsv(o, cfg, csv) { return importarFilas(o, cfg, leerFilasCsv(csv).filas); }
function importarFilas(o, cfg, filas) {
  const d = datosDesdeFilas(o, filas);
  const { valores, errores } = leerCampos(o.campos, { ...o.textosDe(cfg), ...d.textos });
  return o.aplicarCampos(cfg, valores, d.reconocidos.filter((id) => !errores[id]));
}

test('importar: la plantilla con los datos actuales vuelve a dar la misma estructura', () => {
  const cfg = clonar(defaults);
  const csv = plantillaOperacion(op, op.textosDe(cfg));
  const k0 = calcularEstructura(cfg).kpis; const k1 = calcularEstructura(importarCsv(op, cfg, csv)).kpis;
  for (const clave of ['tirBanco', 'raroc1', 'intereses', 'deudaMaxima']) assert.ok(Math.abs(k0[clave] - k1[clave]) < 1e-9, clave);
});

test('importar: solo cambian los campos del archivo y se conservan tramos extra y series año a año', () => {
  const cfg = clonar(defaults);
  cfg.tramos.push({ ...clonar(defaults.tramos[0]), id: 'C', nombre: 'Tramo C', importe: 3 });
  cfg.empresa.capex = { modo: 'anual', valor: 2, valores: [1, 2, 3, 4, 5, 6, 7] };
  const nuevo = importarCsv(op, cfg, 'Campo;Descripción;Valor\nimporteA;Tramo A;25\nCovenant DSCR mínimo;;1,3\n');
  assert.equal(nuevo.tramos[0].importe, 25);
  assert.equal(nuevo.covenants.dscr.valor, 1.3);
  assert.equal(nuevo.tramos.length, 3);
  assert.equal(nuevo.tramos[2].importe, 3);
  assert.deepEqual(valoresSerie(nuevo.empresa.capex, 7), [1, 2, 3, 4, 5, 6, 7]);
  assert.equal(nuevo.tramos[1].importe, cfg.tramos[1].importe);
});

test('importar: en sensibilidad, los pasos y la tabla se leen en la unidad de cada variable', () => {
  const cfg = clonar(defaults);
  const nuevo = importarCsv(opSens, cfg, 'paso_euribor;;50\nfilasTabla;;capex\nvaloresFilas;;-10\nvaloresFilas;;0\nvaloresFilas;;10\nimporteA;;22\n');
  assert.ok(Math.abs(nuevo.sensibilidad.pasos.euribor - 0.005) < 1e-12);
  assert.equal(nuevo.sensibilidad.tabla.filas, 'capex');
  assert.deepEqual(nuevo.sensibilidad.tabla.valoresFilas.map((x) => Math.round(x * 100) / 100), [-0.1, 0, 0.1]);
  assert.equal(nuevo.tramos[0].importe, 22);
});

test('importar: la interfaz ofrece el bloque y lee el archivo en el navegador', () => {
  const src = readFileSync(new URL('../web/js/ui/estructurador.js', import.meta.url), 'utf8');
  assert.match(src, /bloqueImportar\(\)/);
  assert.match(src, /importarDatos\(op, f\.name, bytes\)/);
  assert.match(src, /plantillaOperacion\(op, op\.textosDe\(cfg\)\)/);
  assert.match(src, /no se envía ni se guarda/);
});

test('importar: un .xlsx con cada fila de la plantilla en una sola celda (Excel en inglés) se separa', () => {
  const filas = separarCeldasUnicas([['Campo;Descripción;Valor'], ['importeA;"Tramo A: importe (M€)";27', '', null], ['ebitda0', '', 9]]);
  assert.deepEqual(filas[1], ['importeA', 'Tramo A: importe (M€)', '27']);
  assert.deepEqual(filas[2], ['ebitda0', '', 9]);
  const cfg = importarFilas(op, clonar(defaults), filas);
  assert.equal(cfg.tramos[0].importe, 27);
  assert.equal(cfg.empresa.ebitda0, 9);
});

test('importar: la interfaz enseña qué datos han cambiado y avisa si el archivo no cambia nada', () => {
  const src = readFileSync(new URL('../web/js/ui/estructurador.js', import.meta.url), 'utf8');
  assert.match(src, /listaCambios = cambiados\.map/);
  assert.match(src, /trae los mismos valores que ya había: no ha cambiado nada/);
});
