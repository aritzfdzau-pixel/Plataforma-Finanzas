// Importar y exportar todos los datos de una operación (D-050). Muestras inventadas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { OPERACIONES, cargarOperacion } from '../operativa/operaciones/indice.js';
import { leerCampos } from '../web/js/lib/campos.js';
import { importarDatos, plantillaOperacion, datosDesdeFilas } from '../web/js/lib/importar-datos.js';
import { leerFilasXlsx } from '../web/js/lib/extracto.js';

const leer = (n) => new Uint8Array(readFileSync(new URL(`./fixtures/${n}`, import.meta.url)));
const csv = (texto) => new TextEncoder().encode(texto);
const defectos = (op) => Object.fromEntries(op.campos.map((c) => [c.id, c.defecto ?? '']));
async function calcular(op, textos) {
  const { valores, errores } = leerCampos(op.campos, textos);
  assert.deepEqual(errores, {});
  return op.calcular(valores);
}
const res = (r) => r.resultados.map((x) => [x.id, x.valor]);

for (const id of OPERACIONES) {
  test(`plantilla de ${id}: se descarga con todos los campos y, al subirla, da el mismo resultado`, async () => {
    const op = await cargarOperacion(id);
    const plantilla = plantillaOperacion(op, defectos(op));
    assert.match(plantilla, /^﻿Campo;Descripción;Valor\r\n/);
    for (const c of op.campos) assert.ok(plantilla.includes(`\r\n${c.id};`), `falta el campo ${c.id}`);
    const r = await importarDatos(op, `plantilla-${id}.csv`, csv(plantilla));
    assert.deepEqual(r.sinDato, []);
    assert.deepEqual(res(await calcular(op, r.textos)), res(await calcular(op, defectos(op))));
  });
}

test('plantilla con valores cambiados: casilla, selección, fechas y varias líneas', async () => {
  const op = await cargarOperacion('saldos-medios');
  const textos = { ...defectos(op), conRetencion: 'no', base: 'ACT/360', movimientos: '15/01/2026; 3.000\n01/02/2026; -500; Cargo de prueba', desde: '01/01/2026' };
  const r = await importarDatos(op, 'p.csv', csv(plantillaOperacion(op, textos)));
  assert.equal(r.textos.conRetencion, 'no');
  assert.equal(r.textos.base, 'ACT/360');
  assert.equal(r.textos.movimientos, '15/01/2026; 3.000\n01/02/2026; -500; Cargo de prueba');
  assert.deepEqual(res(await calcular(op, r.textos)), res(await calcular(op, textos)));
});

test('Excel de balance propio (concepto; año actual; año anterior): rellena los dos años y activa la comparación', async () => {
  const op = await cargarOperacion('analisis-estados-financieros');
  const r = await importarDatos(op, 'balance.xlsx', leer('balance.xlsx'));
  assert.equal(r.textos.ventas, '2000000');
  assert.equal(r.textos.ventasAnt, '1850000');
  assert.equal(r.textos.caja, '120000');
  assert.equal(r.textos.servicioDeudaAnt, '210000');
  assert.equal(r.textos.conAnterior, 'si');
  assert.equal(r.reconocidos.length, 31); // 15 + 15 + la casilla
  assert.ok(!JSON.stringify(r.textos).includes('Ejemplo'), 'el nombre de la empresa no se lee');
  assert.ok(r.avisos.some((a) => /filas o columnas no corresponden/.test(a)));
  // Mismo resultado que escribiendo los datos a mano.
  const mano = { ...defectos(op), conAnterior: 'si', ventasAnt: '1.850.000', ebitAnt: '150.000', amortizacionesAnt: '65.000', gastosFinancierosAnt: '45.000',
    beneficioNetoAnt: '80.000', deudaCortoAnt: '200.000', deudaLargoAnt: '700.000', cajaAnt: '90.000', inversionesCortoAnt: '10.000', fondosPropiosAnt: '800.000',
    activoTotalAnt: '2.300.000', activoCorrienteAnt: '950.000', pasivoCorrienteAnt: '750.000', flujoServicioDeudaAnt: '220.000', servicioDeudaAnt: '210.000' };
  assert.deepEqual(res(await calcular(op, { ...defectos(op), ...r.textos })), res(await calcular(op, mano)));
});

test('Excel en horizontal (nombres en una fila, valores debajo) con fechas y porcentaje con formato', async () => {
  const filas = await leerFilasXlsx(leer('demora.xlsx'));
  assert.deepEqual(filas[1].slice(1), ['01/10/2026', '15/12/2026', 'Tipo pactado en el contrato', '5%']);
  const op = await cargarOperacion('intereses-demora');
  const r = await importarDatos(op, 'demora.xlsx', leer('demora.xlsx'));
  assert.deepEqual(r.textos, { importe: '15000', vencimiento: '01/10/2026', pago: '15/12/2026', regimen: 'pactado', tipoPactado: '5%' });
  const v = await calcular(op, { ...defectos(op), ...r.textos });
  const intereses = v.resultados.find((x) => x.id === 'intereses').valor;
  assert.ok(Math.abs(intereses - 15000 * 0.05 * 75 / 365) < 1e-9);
});

test('CSV propio de dos columnas con etiquetas del formulario; errores y avisos', async () => {
  const op = await cargarOperacion('deposito-plazo');
  const r = await importarDatos(op, 'x.csv', csv('Importe del depósito;50.000\nTIN anual;3,1 %\nPago de intereses;Periódico (plazo en meses)\nNota;texto libre\n'));
  assert.deepEqual(r.textos, { capital: '50.000', tipo: '3,1 %', modalidad: 'periodico' });
  assert.ok(r.avisos.some((a) => /1 fila o columna no corresponde/.test(a)));
  const mal = datosDesdeFilas(op, [['modalidad', 'trimestral'], ['capital', '1']]);
  assert.ok(mal.avisos.some((a) => /opción no reconocida/.test(a)));
  assert.equal(mal.textos.modalidad, undefined);
  assert.throws(() => datosDesdeFilas(op, [['Nombre', 'Cuenta'], ['x', 'y']]), /ningún campo/);
  await assert.rejects(importarDatos(op, 'v.xls', new Uint8Array([1])), /\.xls antiguos/);
});
