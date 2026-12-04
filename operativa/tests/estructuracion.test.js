// P-033 · Estructurador de financiación (D-056). Caso inventado; referencias: LibreOffice Calc
// (bloque «Estructurador» de referencias/referencias.fods: calendario en celdas con sus fórmulas,
// TIR con IRR()) y los valores de validación pedidos por Aritz (±0,01).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  defaults, clonar, calcularEstructura, proponerEstructura, normalizarConfig, valoresSerie, copiarATodos, crecerSerie,
  desplazarSerie, presetEuribor, leerCurva, margenRejilla, semaforoCovenant, fraccionesPeriodo, validarConfig, tablaCalendario,
} from '../lib/estructuracion.js';

const REF = JSON.parse(readFileSync(new URL('./referencias/referencias.json', import.meta.url), 'utf8')).valores;
const ref = (id) => REF[id].valor;
const cerca = (real, esperado, tol = 1e-9) => assert.ok(Math.abs(real - esperado) <= tol, `obtenido ${real}, esperado ${esperado}`);
const con = (cambio) => { const c = clonar(defaults); cambio(c); return c; };

test('caso ejemplo (Base): coincide con LibreOffice y con los valores de validación (±0,01)', () => {
  const r = calcularEstructura(defaults);
  const k = r.kpis;
  cerca(k.entregado, ref('estr_entregado')); cerca(k.intereses, ref('estr_intereses')); cerca(k.totalDevuelto, ref('estr_devuelto'));
  cerca(r.anios[0].dscr, ref('estr_dscr1')); cerca(r.anios[0].icr, ref('estr_icr1'));
  cerca(r.anios[0].margenBase, ref('estr_m1')); cerca(r.anios[2].margenBase, ref('estr_m3')); cerca(r.anios[4].margenBase, ref('estr_m5'));
  cerca(k.tirBanco, ref('estr_tir'), 1e-8); cerca(k.raroc1, ref('estr_raroc1')); cerca(r.anios[6].dscr, ref('estr_dscr7'));
  // Valores pedidos (±0,01)
  for (const [v, e] of [[k.entregado, 34.65], [k.totalDevuelto, 43.83], [k.intereses, 8.83], [r.anios[0].dscr, 1.26], [r.anios[0].icr, 5.64]]) cerca(v, e, 0.01);
  assert.deepEqual([r.anios[0].margenBase, r.anios[2].margenBase, r.anios[4].margenBase], [0.0275, 0.025, 0.02]);
  cerca(k.tirBanco * 100, 5.02, 0.01);
  cerca(k.raroc1, 0.15, 0.01);
  assert.equal(r.anios[0].semaforos.dscr, 'justo'); // 1,26x frente a 1,20x: cumple sin el 10 % de holgura
  assert.deepEqual(r.alertas, []);
  assert.equal(r.anios[6].dscrNota, 'se refinancia');
  cerca(r.anios[6].dfnVencimiento, (15 - 2) / 13);
  assert.deepEqual(r.resumen, [
    'La empresa recibe 34,65 M€ y devuelve 43,83 M€.',
    'Cumple todos los covenants; el más ajustado es el DSCR del año 1 (1,26x).',
    'El banco obtiene una TIR del 5,02% y un RAROC del 15% el año 1 (coste de capital 11%).',
  ]);
  assert.equal(r.anios.at(-1).deudaCierreTotal, 0);
});

test('tramo A a 6 años: DSCR año 1 = 1,14x en rojo y aviso en lenguaje natural; «Proponer» lo devuelve a 7 años', () => {
  const c = con((x) => { x.tramos[0].plazo = 6; });
  const r = calcularEstructura(c);
  cerca(r.anios[0].dscr, ref('estr6_dscr1')); cerca(r.kpis.intereses, ref('estr6_intereses'));
  cerca(r.anios[0].dscr, 1.14, 0.01);
  assert.equal(r.anios[0].semaforos.dscr, 'incumple');
  assert.deepEqual(r.alertas.map((a) => a.texto), ['El DSCR del año 1 es 1,14x y el mínimo es 1,20x → la amortización del tramo A es demasiado rápida.']);
  const p = proponerEstructura(c);
  assert.equal(p.cambiado, true);
  assert.equal(p.cfg.tramos[0].plazo, 7);
  assert.match(p.mensaje, /He alargado el plazo del tramo A de 6 a 7 años/);
  assert.equal(proponerEstructura(defaults).cambiado, false);
});

test('«Proponer»: si el plazo no basta, pasa importe del tramo A al B', () => {
  const c = con((x) => { x.tramos[0].importe = 30; x.tramos[1].importe = 5; x.tramos[1].plazo = 4; x.tramos[0].plazo = 3; });
  const p = proponerEstructura(c);
  const r = calcularEstructura(p.cfg);
  if (p.cambiado) {
    assert.ok(r.anios.every((a) => a.semaforos.dscr !== 'incumple'));
    assert.equal(p.cfg.tramos[0].importe + p.cfg.tramos[1].importe, 35);
  } else assert.match(p.mensaje, /No he encontrado/);
});

test('escenarios: Pesimista (EBITDA plano y Euríbor +1,5 p.p.) y Optimista (EBITDA +8 %/año), editables', () => {
  const pes = calcularEstructura(con((x) => { x.escenario = 'pesimista'; }));
  assert.ok(pes.anios.every((a) => a.ebitda === 10));
  cerca(pes.anios[0].indice, 0.036);
  assert.ok(pes.alertas.some((a) => a.covenant === 'dscr'));
  const opt = calcularEstructura(con((x) => { x.escenario = 'optimista'; }));
  cerca(opt.anios[0].ebitda, 10.8); cerca(opt.anios[2].ebitda, 10 * 1.08 ** 3);
  const editado = calcularEstructura(con((x) => { x.escenario = 'pesimista'; x.escenarios.pesimista.choqueEuribor = 0.005; }));
  cerca(editado.anios[0].indice, 0.026);
});

test('rejilla del margin ratchet: DFN/EBITDA (≤ umbral) y DSCR (≥ umbral); sin dato, el margen más prudente', () => {
  const f = defaults.precio.rejilla.filas;
  assert.equal(margenRejilla(f, 3.3), 0.0275); assert.equal(margenRejilla(f, 3), 0.025);
  assert.equal(margenRejilla(f, 2.5), 0.0225); assert.equal(margenRejilla(f, 1.2), 0.02);
  assert.equal(margenRejilla(f, null), 0.0275);
  const d = [{ umbral: 1.6, margen: 0.02 }, { umbral: 1.25, margen: 0.025 }, { umbral: null, margen: 0.03 }];
  assert.equal(margenRejilla(d, 1.7, 'dscr'), 0.02); assert.equal(margenRejilla(d, 1.3, 'dscr'), 0.025); assert.equal(margenRejilla(d, 1.1, 'dscr'), 0.03);
  // Sin retardo: el margen del año 1 sale de la deuda al inicio y el EBITDA del año 1
  const r0 = calcularEstructura(con((x) => { x.precio.rejilla.retardo = 0; }));
  cerca(r0.anios[0].ratio, (35 - 2) / 10);
});

test('semáforos: holgura > 10 % verde, cumple justo amarillo, incumple rojo', () => {
  assert.equal(semaforoCovenant(1.33, 1.2, 'min'), 'ok'); assert.equal(semaforoCovenant(1.26, 1.2, 'min'), 'justo');
  assert.equal(semaforoCovenant(1.14, 1.2, 'min'), 'incumple'); assert.equal(semaforoCovenant(3, 3.5, 'max'), 'ok');
  assert.equal(semaforoCovenant(3.4, 3.5, 'max'), 'justo'); assert.equal(semaforoCovenant(3.6, 3.5, 'max'), 'incumple');
  assert.equal(semaforoCovenant(null, 1.2, 'min'), null);
});

test('series año a año: modos, copiar a todos, crecer x %, ± 100 pb, presets del Euríbor y curva manual', () => {
  assert.deepEqual(valoresSerie({ modo: 'fijo', valor: 2, valores: [] }, 3), [2, 2, 2]);
  assert.deepEqual(valoresSerie({ modo: 'anual', valor: 2, valores: [1, 2] }, 4), [1, 2, 2, 2]);
  assert.deepEqual(copiarATodos({ modo: 'anual', valor: 0, valores: [5, 6] }, 3).valores, [5, 5, 5]);
  crecerSerie({ modo: 'fijo', valor: 10, valores: [] }, 0.1, 3).valores.forEach((v, k) => cerca(v, 10 * 1.1 ** k));
  cerca(desplazarSerie({ modo: 'fijo', valor: 0.021, valores: [] }, 0.01, 3).valor, 0.031);
  assert.deepEqual(presetEuribor('mas100', 0.021, 3), { modo: 'fijo', valor: 0.031, valores: [] });
  presetEuribor('sube50', 0.021, 3).valores.forEach((v, k) => cerca(v, 0.021 + 0.005 * k));
  presetEuribor('baja25', 0.021, 3).valores.forEach((v, k) => cerca(v, 0.021 - 0.0025 * k));
  leerCurva('2,10; 2,25 ;2,40').valores.forEach((v, k) => cerca(v, [0.021, 0.0225, 0.024][k]));
  assert.throws(() => leerCurva('dos'), /curva en %/);
  // Covenants escalonados: 3,5x → 3,0x → 2,5x
  const r = calcularEstructura(con((x) => { x.covenants.dfnEbitda = { activo: true, modo: 'anual', valor: 3.5, valores: [3.5, 3, 2.5] }; }));
  assert.deepEqual(r.anios.map((a) => a.limites.dfnEbitda), [3.5, 3, 2.5, 2.5, 2.5, 2.5, 2.5]);
  const sin = calcularEstructura(con((x) => { x.covenants.icr.activo = false; }));
  assert.ok(sin.anios.every((a) => a.semaforos.icr === null && a.limites.icr === null));
});

test('perfiles, carencia, RCF, tramos dinámicos, periodicidad y base: la deuda acaba en 0 y cuadra', () => {
  const casos = [
    con((x) => { x.tramos[0].perfil = 'frances'; }),
    con((x) => { x.tramos[0].perfil = 'personalizado'; x.tramos[0].porcentajes = [0.1, 0.1, 0.1, 0.15, 0.15, 0.2, 0.2]; }),
    con((x) => { x.tramos[0].carencia = 2; }),
    con((x) => { x.tramos.push({ id: 'C', nombre: 'Tramo C', tipo: 'termino', importe: 5, plazo: 4, inicio: 2, perfil: 'lineal', margenAdicional: 0.01, comision: 0.015 }); }),
    con((x) => { x.calculo.periodicidad = 4; x.calculo.base = 'ACT/360'; }),
  ];
  for (const c of casos) {
    const r = calcularEstructura(c);
    assert.equal(r.anios.at(-1).deudaCierreTotal, 0);
    const devuelto = r.anios.reduce((s, a) => s + a.principal, 0);
    cerca(devuelto, c.tramos.reduce((s, t) => s + t.importe, 0), 1e-9);
    assert.ok(Number.isFinite(r.kpis.tirBanco));
  }
  // Carencia de 2 años: sin principal del A los dos primeros años y amortización = 20 / 5
  const car = calcularEstructura(casos[2]);
  assert.deepEqual([car.anios[0].principalTramo.A, car.anios[1].principalTramo.A], [0, 0]);
  cerca(car.anios[2].principalTramo.A, 4);
  // RCF: comisión de disponibilidad sobre lo no dispuesto; entregado solo lo dispuesto
  const rcf = calcularEstructura(con((x) => { x.tramos.push({ id: 'RCF', nombre: 'RCF', tipo: 'rcf', importe: 5, plazo: 5, inicio: 0, perfil: 'bullet', dispuesto: 0.4, margenAdicional: 0, comision: null }); }));
  cerca(rcf.kpis.entregado, 34.65 + 2 - 5 * 0.01);
  cerca(rcf.anios[0].comisionesPeriodicas, 3 * 0.0035);
  // Semestral 30/360: interés por periodo = saldo × tipo / 2
  const sem = calcularEstructura(con((x) => { x.calculo.periodicidad = 2; }));
  cerca(sem.anios[0].interesesTramo.B, 15 * (0.021 + 0.0325) / 2 * 2);
  assert.deepEqual(fraccionesPeriodo('2027-01-01', 4, 4, 'ACT/360').map((f) => Math.round(f * 360)), [90, 91, 92, 92]);
});

test('IRS: nocional = % cubierto × deuda viva al inicio; coste neto cliente e ingreso del banco', () => {
  const r = calcularEstructura(defaults);
  cerca(r.anios[0].nocional, 0.6 * 35); cerca(r.anios[0].costeSwap, 0.6 * 35 * (0.023 - 0.021));
  cerca(r.kpis.ingresoSwap, 0.0015 * r.anios.reduce((s, a) => s + a.nocional, 0));
  const fijo = calcularEstructura(con((x) => { x.irs.nocional = 'fijo'; }));
  cerca(fijo.anios[1].nocional, 0.6 * 35);
  const corto = calcularEstructura(con((x) => { x.irs.plazo = 3; }));
  assert.equal(corto.anios[3].nocional, 0);
});

test('validación: avisos amables y no bloqueantes', () => {
  const avisos = (cambio) => calcularEstructura(con(cambio)).avisos.join(' | ');
  assert.match(avisos((x) => { x.tramos[0].importe = 30; }), /La suma de tramos \(45,00 M€\) supera la deuda máxima \(37,00 M€\)/);
  assert.match(avisos((x) => { x.tramos[0].perfil = 'personalizado'; x.tramos[0].porcentajes = [0.5, 0.2]; }), /% personalizado del tramo A no suma 100%/);
  assert.match(avisos((x) => { x.irs.plazo = 9; }), /plazo del swap \(9 años\) es mayor que el del préstamo \(7 años\)/);
  assert.deepEqual(validarConfig(normalizarConfig(defaults)), []);
});

test('normalizarConfig: rellena lo que falte (JSON antiguo o incompleto) sin tocar lo guardado', () => {
  const c = normalizarConfig({ empresa: { ebitda0: 12 }, tramos: [{ id: 'A', importe: 25 }] });
  assert.equal(c.empresa.ebitda0, 12); assert.equal(c.empresa.capex.valor, 2);
  assert.equal(c.tramos.length, 1); assert.equal(c.tramos[0].importe, 25); assert.equal(c.tramos[0].perfil, 'lineal');
  assert.deepEqual(normalizarConfig(null), normalizarConfig(defaults));
});

test('tabla del calendario para CSV: una fila por año y columnas por tramo', () => {
  const t = tablaCalendario(calcularEstructura(defaults));
  assert.equal(t.filas.length, 7);
  assert.ok(t.columnas.some((c) => c.id === 'deuda_A') && t.columnas.some((c) => c.id === 'deuda_B'));
});
