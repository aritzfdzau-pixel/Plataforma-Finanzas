// Explorador de empresas por sector, provincia y segmento (D-053). Datos inventados.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  SECCIONES_CNAE, PROVINCIAS, SEGMENTOS, leerCnae, leerProvincia, segmentoDe, filtrarEmpresas, empresasDesdeFilas, normalizarWeb, seccionDeDivision,
} from '../web/js/lib/sectores.js';
import { leerFilasCsv } from '../web/js/lib/extracto.js';
import { leerNumero } from '../web/js/lib/formato.js';

test('CNAE-2009: 21 secciones que cubren las divisiones 01–99 sin solaparse; lectura de códigos', () => {
  assert.equal(SECCIONES_CNAE.length, 21);
  assert.equal(seccionDeDivision('47'), 'G');
  assert.equal(seccionDeDivision('04'), null); // no existe la división 04
  assert.deepEqual(leerCnae('4711'), { seccion: 'G', division: '47' });
  assert.deepEqual(leerCnae('47.11'), { seccion: 'G', division: '47' });
  assert.deepEqual(leerCnae('1'), { seccion: 'A', division: '01' });
  assert.deepEqual(leerCnae('C'), { seccion: 'C', division: null });
  assert.equal(leerCnae('C47'), null); // la 47 es de la sección G
  assert.equal(leerCnae('texto'), null);
});

test('provincias INE: 52, códigos 01–52; por código o por nombre (con variantes)', () => {
  assert.equal(PROVINCIAS.length, 52);
  assert.deepEqual(PROVINCIAS.map((p) => p.codigo), Array.from({ length: 52 }, (_, k) => String(k + 1).padStart(2, '0')));
  assert.equal(leerProvincia('28').nombre, 'Madrid');
  assert.equal(leerProvincia('Alicante').codigo, '03');
  assert.equal(leerProvincia('alacant').codigo, '03');
  assert.equal(leerProvincia('Vizcaya'), null); // nombre no oficial: no se adivina
  assert.equal(leerProvincia('Bizkaia').codigo, '48');
});

test('segmentos UE: por facturación y, si falta, por empleados', () => {
  assert.equal(SEGMENTOS.length, 5);
  assert.equal(segmentoDe({ facturacion: 1_999_999 }).id, 'micro');
  assert.equal(segmentoDe({ facturacion: 2e6 }).id, 'pequena');
  assert.equal(segmentoDe({ facturacion: 50e6 }).id, 'grande');
  assert.equal(segmentoDe({ facturacion: 250e6 }).id, 'corporacion');
  assert.deepEqual([segmentoDe({ empleados: 49 }).id, segmentoDe({ empleados: 49 }).por], ['pequena', 'empleados']);
  assert.equal(segmentoDe({}), null);
});

test('filtrarEmpresas: filtros, máximo 100 y orden por facturación', () => {
  const muchas = Array.from({ length: 150 }, (_, k) => ({ nombre: `E${k}`, seccion: 'G', division: '47', provincia: '28', facturacion: k * 1e6 }));
  const r = filtrarEmpresas([...muchas, { nombre: 'Otra', seccion: 'C', provincia: '08', facturacion: 1e9 }], { seccion: 'G', provincia: '28' });
  assert.equal(r.total, 150);
  assert.equal(r.empresas.length, 100);
  assert.equal(r.empresas[0].nombre, 'E149');
  assert.equal(filtrarEmpresas(muchas, { segmento: 'micro' }).total, 2); // 0 y 1 M€
  assert.equal(filtrarEmpresas(muchas, { division: '46' }).total, 0);
});

test('archivo propio: cabecera tras un preámbulo, facturación en miles, provincia por código y web segura', () => {
  const { filas } = leerFilasCsv(readFileSync(new URL('./fixtures/empresas-propias.csv', import.meta.url), 'utf8'));
  const r = empresasDesdeFilas(filas, leerNumero);
  assert.equal(r.empresas.length, 5);
  const [alfa, beta, gamma, delta, epsilon] = r.empresas;
  assert.deepEqual([alfa.seccion, alfa.division, alfa.provincia, alfa.facturacion, alfa.empleados, alfa.web], ['G', '47', '28', 1_500_000, 12, 'https://alfa.example/']);
  assert.equal(beta.facturacion, 35_000_000);
  assert.equal(gamma.provincia, '28');
  assert.equal(gamma.facturacion, null);
  assert.equal(segmentoDe(gamma).id, 'micro'); // por empleados
  assert.equal(delta.empleados, 4000);
  assert.equal(epsilon.web, null); // solo http/https
  assert.ok(r.avisos.some((a) => /miles/.test(a)));
  const madridComercio = filtrarEmpresas(r.empresas, { seccion: 'G', provincia: '28' });
  assert.deepEqual(madridComercio.empresas.map((e) => e.nombre), ['Delta Corporación SA', 'Alfa Distribución SL']);
  assert.throws(() => empresasDesdeFilas([['a', 'b']], leerNumero), /columna con el nombre/);
});

test('normalizarWeb: añade https, rechaza esquemas no web', () => {
  assert.equal(normalizarWeb('www.ejemplo.es'), 'https://www.ejemplo.es/');
  assert.equal(normalizarWeb('http://ejemplo.es/contacto'), 'http://ejemplo.es/contacto');
  assert.equal(normalizarWeb('mailto:a@b.es'), null);
  assert.equal(normalizarWeb('sin-punto'), null);
});
