// Interfaz propia del estructurador (D-056): enganche en Operativa, sin red, sin estilos en línea
// (CSP) y almacenamiento solo con try/catch. El cálculo se prueba en operativa/tests/estructuracion.test.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import op, { textosDesdeConfig, resultadoOperacion } from '../operativa/operaciones/estructurador-financiacion.js';
import { defaults, calcularEstructura, clonar } from '../operativa/lib/estructuracion.js';

const ui = readFileSync(new URL('../web/js/ui/estructurador.js', import.meta.url), 'utf8');
const operativa = readFileSync(new URL('../web/js/ui/operativa.js', import.meta.url), 'utf8');

test('estructurador: la operación declara su interfaz y Operativa la carga', () => {
  assert.equal(op.interfaz, 'estructurador');
  assert.match(operativa, /op\.interfaz === 'estructurador'/);
  // Con la versión publicada para no servir una copia vieja de la caché (D-046, D-060).
  assert.match(operativa, /import\(`\.\/estructurador\.js\$\{sufijoVersion\(version\)\}`\)/);
  assert.match(ui, /export function pintarEstructurador\(/);
});

test('estructurador: ningún dato sale del navegador (sin fetch ni envíos propios)', () => {
  for (const prohibido of [/\bfetch\s*\(/, /XMLHttpRequest/, /sendBeacon/, /WebSocket/, /EventSource/, /https?:\/\/(?!www\.w3\.org\/2000\/svg)/]) {
    assert.doesNotMatch(ui, prohibido, `estructurador.js no debe usar ${prohibido}`);
  }
  assert.match(ui, /cargarHistoricos\(\)/, 'el Euríbor actual se lee con el cargador común de Históricos');
});

test('estructurador: sin atributos style en línea (CSP) y localStorage siempre con try/catch', () => {
  assert.doesNotMatch(ui, /\bstyle:\s*[`'"]/);
  for (const linea of ui.split('\n').filter((l) => /(local|session)Storage\./.test(l))) assert.match(linea, /try\s*\{/, linea.trim());
});

test('estructurador: textos del formulario desde la configuración (ida y vuelta con los campos)', () => {
  const t = textosDesdeConfig(defaults);
  for (const c of op.campos) assert.equal(t[c.id], c.defecto, c.id);
  const cfg = clonar(defaults); cfg.tramos[0].plazo = 6;
  assert.equal(textosDesdeConfig(cfg).plazoA, '6');
});

test('estructurador: resultadoOperacion con la configuración completa (incluye tramos extra)', () => {
  const cfg = clonar(defaults);
  cfg.tramos.push({ id: 'RCF', nombre: 'RCF', tipo: 'rcf', importe: 5, plazo: 5, inicio: 0, perfil: 'bullet', porcentajes: [], carencia: 0, margenAdicional: 0, comision: null, dispuesto: 0.3 });
  const r = resultadoOperacion(calcularEstructura(cfg));
  assert.ok(r.resultados.some((x) => x.destacado));
  assert.ok(r.tabla.columnas.some((c) => c.etiqueta.includes('RCF')));
  const base = resultadoOperacion(calcularEstructura(defaults));
  assert.ok(Math.abs(base.resultados.find((x) => x.id === 'entregado').valor - 34.65) < 1e-9);
});

test('sensibilidad: operación propia con la interfaz del estructurador en modo «sensibilidad»', async () => {
  const { default: sens, textosSensibilidadDesdeConfig, resultadoSensibilidad } = await import('../operativa/operaciones/sensibilidad-financiacion.js');
  assert.equal(sens.interfaz, 'sensibilidad');
  assert.equal(sens.categoria, 'empresas');
  assert.match(operativa, /op\.interfaz === 'sensibilidad'/);
  assert.match(operativa, /modo: op\.interfaz/);
  assert.match(ui, /modo === 'sensibilidad'/);
  // Los textos por defecto son los de los campos (plantilla e informe).
  const t = textosSensibilidadDesdeConfig(defaults);
  for (const c of sens.campos) assert.equal(t[c.id], c.defecto, c.id);
  // Los datos de la financiación son los mismos campos que los del estructurador.
  for (const c of op.campos) assert.ok(sens.campos.some((x) => x.id === c.id), c.id);
  // Mismo resultado desde la interfaz (configuración completa) que desde el formulario.
  const r = resultadoSensibilidad(defaults);
  assert.ok(r.resultados.filter((x) => x.destacado).length === 3);
  assert.equal(r.tabla.filas.length, defaults.sensibilidad.tabla.valoresFilas.length);
});
