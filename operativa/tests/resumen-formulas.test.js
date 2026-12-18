// Tests del resumen de fórmulas de asesoramiento financiero (D-073): los casos de prueba del
// listado de Aritz, por grupos. Tolerancia: 0,01 en la última cifra que se muestra.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cargarOperacion } from '../operaciones/indice.js';
import { leerCampos } from '../../web/js/lib/campos.js';
import * as F from '../lib/finanzas.js';
import { readFileSync } from 'node:fs';

const REF = JSON.parse(readFileSync(new URL('./referencias/referencias.json', import.meta.url), 'utf8')).valores;
const ref = (id) => REF[id].valor;
/** Coincidencia con LibreOffice Calc: error relativo ≤ 1e-10. */
const cerca = (real, esperado) => assert.ok(Math.abs(real - esperado) <= Math.max(Math.abs(esperado) * 1e-10, 1e-12), `obtenido ${real}, LibreOffice ${esperado}`);

/** Tolerancia 0,01 en la última cifra: |real − esperado| ≤ una unidad de la última cifra del dato
 * esperado (0,01 si se da con 2 decimales; 0,0001 con 4). */
function aprox(real, esperado, decimales, msg = '') {
  const tol = 10 ** -decimales;
  assert.ok(Math.abs(real - esperado) <= tol + 1e-12, `${msg} obtenido ${real}, esperado ${esperado} (±${tol})`);
}
/** Ejecuta la operación con sus valores por defecto modificados por `textos`. */
async function ejecutar(id, textos = {}) {
  const op = await cargarOperacion(id);
  const { valores, errores } = leerCampos(op.campos, textos);
  assert.deepEqual(errores, {});
  return op.calcular(valores);
}
async function falla(id, textos, patron) {
  const op = await cargarOperacion(id);
  const { valores, errores } = leerCampos(op.campos, textos);
  assert.deepEqual(errores, {});
  assert.throws(() => op.calcular(valores), patron);
}
const valor = (res, id) => {
  const r = res.resultados.find((x) => x.id === id);
  assert.ok(r, `falta el resultado ${id}`);
  return r.valor;
};

// --- A · Fundamentos financieros y tipos de interés -------------------------
test('A1 · capitalización compuesta: 1.000 al 5 % 3 años = 1.157,63', async () => {
  const r = await ejecutar('capitalizacion', { capital: '1.000', tipo: '5', anios: '3', periodicidad: '1' });
  aprox(valor(r, 'compuesto'), 1157.63, 2);
});
test('A2 · capitalización simple: Cn = 1.150 e intereses 150', async () => {
  const r = await ejecutar('capitalizacion', { capital: '1.000', tipo: '5', anios: '3', periodicidad: '1' });
  aprox(valor(r, 'simple'), 1150, 2);
  aprox(valor(r, 'interesesSimple'), 150, 2);
});
test('A3-A5 · conversor de tipos: TIN, TAE y tipo de subperiodo', async () => {
  const r = await ejecutar('equivalencia-tipos', { conversion: 'subperiodo', dato: 'periodico', tipo: '0,5', k: '12' });
  aprox(valor(r, 'nominal') * 100, 6, 4, 'TIN');
  aprox(valor(r, 'efectivo') * 100, 6.1678, 4, 'TAE');
  const s = await ejecutar('equivalencia-tipos', { conversion: 'subperiodo', dato: 'efectivo', tipo: '6', k: '12' });
  aprox(valor(s, 'periodico') * 100, 0.4868, 4, 'ik');
  const t = await ejecutar('equivalencia-tipos', { conversion: 'subperiodo', dato: 'nominal', tipo: '6', k: '12' });
  aprox(valor(t, 'periodico') * 100, 0.5, 4);
  await falla('equivalencia-tipos', { conversion: 'subperiodo', k: '0' }, /k|Subperiodos/);
});
test('A6 · rentabilidad efectiva anual: 1.000 → 1.500 en 5 años = 8,4472 %', async () => {
  const r = await ejecutar('rentabilidad-efectiva', { modo: 're', inicial: '1.000', final: '1.500', anios: '5' });
  aprox(valor(r, 're') * 100, 8.4472, 4);
  await falla('rentabilidad-efectiva', { modo: 're', inicial: '0' }, /mayor que 0/);
});
test('A7 · TGR de 10 %, −5 % y 8 % = 4,11 %', async () => {
  const r = await ejecutar('rentabilidad-efectiva', { modo: 'tgr', rentabilidades: '10; -5; 8' });
  aprox(valor(r, 'tgr') * 100, 4.11, 2);
  await falla('rentabilidad-efectiva', { modo: 'tgr', rentabilidades: '10; -100' }, /−100 %/);
});
test('A8 · Fisher: nominal 5 %, inflación 2 % → real 2,941 %; y despejes inversos', async () => {
  const r = await ejecutar('tipo-real', { incognita: 'real', nominal: '5', inflacion: '2' });
  aprox(valor(r, 'real') * 100, 2.941, 3);
  const n = await ejecutar('tipo-real', { incognita: 'nominal', real: '2,941176470588', inflacion: '2' });
  aprox(valor(n, 'nominal') * 100, 5, 4);
  const p = await ejecutar('tipo-real', { incognita: 'inflacion', nominal: '5', real: '2,941176470588' });
  aprox(valor(p, 'inflacion') * 100, 2, 4);
});

// --- B · Estadística y riesgo -----------------------------------------------
test('B9 · varianza y desviación típica de 2, 4 y 6 (n y n − 1)', async () => {
  const r = await ejecutar('estadistica-descriptiva', { datos: '2; 4; 6' });
  aprox(valor(r, 'media'), 4, 4);
  aprox(valor(r, 'varianza'), 2.6667, 4);
  aprox(valor(r, 'desviacion'), 1.633, 4);
  aprox(valor(r, 'varianzaMuestral'), 4, 4);
  aprox(valor(r, 'desviacionMuestral'), 2, 4);
  await falla('estadistica-descriptiva', { datos: '5' }, /al menos 2/);
});
test('B10 · esperanza: 10 con P = 0,6 y −5 con P = 0,4 → E = 4; las probabilidades deben sumar 1', async () => {
  aprox(valor(await ejecutar('esperanza-escenarios', { escenarios: '10; 60\n-5; 40' }), 'esperanza'), 4, 4);
  aprox(valor(await ejecutar('esperanza-escenarios', { escenarios: '10; 0,6\n-5; 0,4', formatoProbabilidad: 'decimal' }), 'esperanza'), 4, 4);
  await falla('esperanza-escenarios', { escenarios: '10; 60\n-5; 30' }, /suman 90 %/);
  await falla('esperanza-escenarios', { escenarios: '10; 160\n-5; -60' }, /entre 0 y 1/);
  await falla('esperanza-escenarios', { escenarios: '10' }, /valor; probabilidad/);
});
test('B11 · normal μ = 8 %, σ = 15 %: [−7 %, 23 %], [−22 %, 38 %], [−37 %, 53 %] y gráfico', async () => {
  const r = await ejecutar('distribucion-normal', { media: '8', sigma: '15' });
  const esperados = { inf1: -7, sup1: 23, inf2: -22, sup2: 38, inf3: -37, sup3: 53 };
  for (const [id, e] of Object.entries(esperados)) aprox(valor(r, id) * 100, e, 2, id);
  assert.equal(r.grafico.tipo, 'normal');
  assert.ok(r.avisos.some((a) => a.includes('99,73 %')));
  await falla('distribucion-normal', { sigma: '0' }, /mayor que 0/);
  // Probabilidades exactas = 2·NORM.S.DIST(k) − 1 (constantes de LibreOffice)
  const pk = (k) => F.PROBABILIDAD_SIGMAS[k - 1].exacta;
  aprox(pk(1), 0.6827, 4); aprox(pk(2), 0.9545, 4); aprox(pk(3), 0.9973, 4);
});

// --- C · Macroeconomía ------------------------------------------------------
test('C12 · PIB por el gasto = C + I + G + X − M y balanza comercial', async () => {
  const r = await ejecutar('pib-gasto', { consumo: '800', inversion: '250', gasto: '300', exportaciones: '450', importaciones: '400' });
  aprox(valor(r, 'pib'), 1400, 2);
  aprox(valor(r, 'balanza'), 50, 2);
  aprox(valor(r, 'pesoConsumo') * 100, 57.14, 2);
  const d = await ejecutar('pib-gasto', { exportaciones: '300', importaciones: '400' });
  aprox(valor(d, 'balanza'), -100, 2);
  assert.ok(d.avisos.some((a) => a.includes('Déficit')));
  await falla('pib-gasto', { importaciones: '-1' }, /mayor o igual que 0/);
});

// --- D · Mercado de divisas -------------------------------------------------
test('D13-D14 · fixing (1,0950 + 1,0850) / 2 = 1,0900 y diferenciales 0,4587 %', async () => {
  const r = await ejecutar('fx-fixing-diferenciales', { comprador: '1,0950', vendedor: '1,0850' });
  aprox(valor(r, 'fixing'), 1.09, 4);
  aprox(valor(r, 'difComprador') * 100, 0.4587, 4);
  aprox(valor(r, 'difVendedor') * 100, 0.4587, 4);
  const inv = await ejecutar('fx-fixing-diferenciales', { comprador: '1,0850', vendedor: '1,0950' });
  assert.ok(valor(inv, 'difComprador') < 0 && inv.avisos.length === 1);
  await falla('fx-fixing-diferenciales', { comprador: '0' }, /mayor que 0/);
});
test('D15 · forward por paridad (base 360): Tc 1,10, iA 4 %, iB 3 %, 90 días → 1,1027 y F − Tc', async () => {
  const r = await ejecutar('fx-forward', { par: 'USD', spot: '1,10', tipoDivisa: '4', tipoEur: '3', dias: '90', baseDivisa: 'ACT/360' });
  aprox(valor(r, 'forward'), 1.1027, 4);
  aprox(valor(r, 'diferencia'), 0.0027, 4);
  aprox(valor(r, 'puntos'), 27.3, 1);
});

// --- E · Renta variable -----------------------------------------------------
test('E16-E19 · ratios bursátiles: BPA 5, pay-out 40 %, PER 12, earnings yield 8,333 %', async () => {
  const r = await ejecutar('ratios-bursatiles', { beneficio: '10.000.000', acciones: '2.000.000', precio: '60', dividendo: '2' });
  aprox(valor(r, 'bpa'), 5, 2);
  aprox(valor(r, 'payout') * 100, 40, 2);
  aprox(valor(r, 'per'), 12, 2);
  aprox(valor(r, 'earningsYield') * 100, 8.333, 3);
  aprox(valor(r, 'rentabilidadDividendo') * 100, 3.333, 3);
  const sin = await ejecutar('ratios-bursatiles', { dividendo: '' });
  assert.ok(!sin.resultados.some((x) => x.id === 'payout'));
  const perd = await ejecutar('ratios-bursatiles', { beneficio: '-1.000.000' });
  assert.ok(valor(perd, 'bpa') < 0 && perd.avisos.some((a) => a.includes('pérdidas')));
  await falla('ratios-bursatiles', { acciones: '0' }, /mayor que 0/);
});

// --- F · Renta fija ---------------------------------------------------------
test('F20 · bono N = 100, cupón 5 %, 3 años, r = 4 % → 102,77 (TIR única y curva) con tabla de flujos', async () => {
  const r = await ejecutar('bono-precio-rentabilidad', { cupon: '5', anios: '3', tir: '4', frecuencia: '1' });
  aprox(valor(r, 'precio'), 102.77, 2);
  assert.equal(r.tabla.filas.length, 3);
  aprox(r.tabla.filas.reduce((s, f) => s + f.valorActual, 0), 102.77, 2);
  aprox(r.tabla.filas[2].flujo, 105, 2);
  aprox(r.tabla.filas[0].factor, 1 / 1.04, 6);
  const c = await ejecutar('bono-precio-rentabilidad', { sentido: 'curva->precio', cupon: '5', curva: '4; 4; 4' });
  aprox(valor(c, 'precio'), 102.77, 2);
  aprox(valor(c, 'tir') * 100, 4, 4);
  // Curva creciente: cada flujo con su tipo (cálculo directo).
  const k = await ejecutar('bono-precio-rentabilidad', { sentido: 'curva->precio', cupon: '5', curva: '3; 4; 5', nominal: '1.000' });
  const esperado = 5 / 1.03 + 5 / 1.04 ** 2 + 105 / 1.05 ** 3;
  aprox(valor(k, 'precio'), esperado, 4);
  aprox(valor(k, 'importe'), esperado * 10, 2);
  aprox(k.tabla.filas[2].valorActual, 1050 / 1.05 ** 3, 2);
  assert.ok(valor(k, 'precioEscenario') < valor(k, 'precio'));
  await falla('bono-precio-rentabilidad', { sentido: 'curva->precio', curva: '' }, /al menos un tipo/);
});
test('F21 · cupón corrido: 5 € con 73 / 365 días → 1,00 €, precio limpio y sucio', async () => {
  const r = await ejecutar('cupon-corrido', { cupon: '5', diasTranscurridos: '73', diasPeriodo: '365' });
  aprox(valor(r, 'cuponCorrido'), 1.0, 2);
  assert.ok(!r.resultados.some((x) => x.id === 'precioSucio'));
  const p = await ejecutar('cupon-corrido', { precio: '101,50' });
  aprox(valor(p, 'precioSucio'), 102.5, 2);
  const s = await ejecutar('cupon-corrido', { precio: '102,50', tipoPrecio: 'sucio' });
  aprox(valor(s, 'precioLimpio'), 101.5, 2);
  await falla('cupon-corrido', { diasTranscurridos: '400' }, /entre 0 y los días/);
});
test('F22-F23 · letra: 1.000 al 3 % 180 días → 985,42; rentabilidad 985,42 → 1.000 = 3,00 %', async () => {
  const r = await ejecutar('letra-tesoro', { nominal: '1.000', tipo: '3', dias: '180' });
  aprox(valor(r, 'precio'), 985.42, 2);
  const i = await ejecutar('letra-tesoro', { modo: 'rentabilidad', compra: '985,42', venta: '1.000', dias: '180' });
  aprox(valor(i, 'rentabilidad') * 100, 3.0, 2);
  const t360 = await ejecutar('letra-tesoro', { tipo: '3', dias: '180', base: '360' });
  aprox(valor(t360, 'precio'), 1000 / (1 + 0.03 * 180 / 360), 4);
  await falla('letra-tesoro', { dias: '0' }, /mayor que 0/);
});

// --- G · Fondos y carteras --------------------------------------------------
test('G24-G25 · fondo: VL 10 → 12 = 20 %; 5 % en 180 días → 10,40 % anual', async () => {
  const r = await ejecutar('fondo-rentabilidad', { vlSuscripcion: '10', vlReembolso: '12', dias: '730' });
  aprox(valor(r, 'acumulada') * 100, 20, 2);
  aprox(valor(r, 'anualizada') * 100, (1.2 ** 0.5 - 1) * 100, 4);
  const a = await ejecutar('fondo-rentabilidad', { modo: 'directa', rentabilidad: '5', dias: '180' });
  aprox(valor(a, 'anualizada') * 100, 10.40, 2);
  assert.ok(a.avisos.length === 1);
  const p = await ejecutar('fondo-rentabilidad', { participaciones: '100' });
  aprox(valor(p, 'plusvalia'), 200, 2);
  await falla('fondo-rentabilidad', { vlSuscripcion: '0' }, /mayor que 0/);
});
test('G26 · cartera 60/40, σ 20 % y 10 %, ρ 0,3 → σc 13,74 % (con correlación o covarianza)', async () => {
  const r = await ejecutar('cartera-dos-activos', {});
  aprox(valor(r, 'sigma') * 100, 13.74, 2);
  aprox(valor(r, 'covarianza'), 0.006, 6);
  const c = await ejecutar('cartera-dos-activos', { relacion: 'covarianza', covarianza: '0,006' });
  aprox(valor(c, 'sigma') * 100, 13.74, 2);
  aprox(valor(c, 'correlacionImplicita'), 0.3, 4);
  const e = await ejecutar('cartera-dos-activos', { r1: '8', r2: '3' });
  aprox(valor(e, 'rentabilidad') * 100, 6, 2);
  await falla('cartera-dos-activos', { w2: '50' }, /deben sumar 100 %/);
  await falla('cartera-dos-activos', { correlacion: '1,5' }, /entre −1 y 1/);
});
test('G27-G29 · evaluador: Sharpe 0,50, Treynor 0,05, información 0,15', async () => {
  const r = await ejecutar('evaluador-fondos', { rentabilidad: '9', libreRiesgo: '3', sigma: '12', beta: '1,2', mercado: '7', trackingError: '4' });
  aprox(valor(r, 'sharpe'), 0.50, 2);
  aprox(valor(r, 'treynor'), 0.05, 2);
  aprox(valor(r, 'ratioInformacion'), 0.15, 2);
  assert.ok(r.resultados.filter((x) => x.nota).length === 3);
  const s = await ejecutar('evaluador-fondos', { mercado: '', trackingError: '' });
  assert.ok(!s.resultados.some((x) => x.id === 'ratioInformacion') && s.avisos.length === 1);
  await falla('evaluador-fondos', { beta: '0' }, /no puede ser 0/);
});

// --- Contraste con LibreOffice Calc (referencias.json, filas rf_*) -----------
test('Resumen de fórmulas = LibreOffice Calc (EFFECT, RRI, GEOMEAN, VARP, STDEVP, VAR, NORMDIST, PV…)', async () => {
  const a = await ejecutar('equivalencia-tipos', { conversion: 'subperiodo', dato: 'periodico', tipo: '0,5', k: '12' });
  cerca(valor(a, 'efectivo'), ref('rf_tae'));
  cerca(valor(await ejecutar('equivalencia-tipos', { conversion: 'subperiodo', dato: 'efectivo', tipo: '6', k: '12' }), 'periodico'), ref('rf_ik'));
  cerca(valor(await ejecutar('rentabilidad-efectiva', { modo: 're', inicial: '1.000', final: '1.500', anios: '5' }), 're'), ref('rf_re'));
  cerca(valor(await ejecutar('rentabilidad-efectiva', { modo: 'tgr', rentabilidades: '10; -5; 8' }), 'tgr'), ref('rf_tgr'));
  cerca(F.fisher({ incognita: 'real', nominal: 0.05, inflacion: 0.02 }).real, ref('rf_fisher'));
  const e = await ejecutar('estadistica-descriptiva', { datos: '2; 4; 6' });
  cerca(valor(e, 'varianza'), ref('rf_varp'));
  cerca(valor(e, 'desviacion'), ref('rf_desvp'));
  cerca(valor(e, 'varianzaMuestral'), ref('rf_vars'));
  cerca(valor(await ejecutar('esperanza-escenarios', { escenarios: '10; 60\n-5; 40' }), 'esperanza'), ref('rf_esperanza'));
  cerca(F.PROBABILIDAD_SIGMAS[2].exacta, ref('rf_normal3'));
  const x = await ejecutar('fx-fixing-diferenciales', { comprador: '1,0950', vendedor: '1,0850' });
  cerca(valor(x, 'fixing'), ref('rf_fixing'));
  cerca(valor(x, 'difComprador'), ref('rf_difc'));
  cerca(valor(await ejecutar('fx-forward', { par: 'USD', spot: '1,10', tipoDivisa: '4', tipoEur: '3', dias: '90', baseDivisa: 'ACT/360' }), 'forward'), ref('rf_forward'));
  cerca(valor(await ejecutar('bono-precio-rentabilidad', { cupon: '5', anios: '3', tir: '4' }), 'precio'), ref('rf_bono'));
  cerca(valor(await ejecutar('bono-precio-rentabilidad', { sentido: 'curva->precio', cupon: '5', curva: '3; 4; 5' }), 'precio'), ref('rf_bono_curva'));
  cerca(valor(await ejecutar('letra-tesoro', { nominal: '1.000', tipo: '3', dias: '180' }), 'precio'), ref('rf_letra'));
  cerca(valor(await ejecutar('letra-tesoro', { modo: 'rentabilidad', compra: '985,42', venta: '1.000', dias: '180' }), 'rentabilidad'), ref('rf_letra_i'));
  cerca(valor(await ejecutar('fondo-rentabilidad', { modo: 'directa', rentabilidad: '5', dias: '180' }), 'anualizada'), ref('rf_anualizada'));
  cerca(valor(await ejecutar('cartera-dos-activos', {}), 'sigma'), ref('rf_cartera'));
  cerca(valor(await ejecutar('evaluador-fondos', {}), 'ratioInformacion'), ref('rf_ir'));
});
