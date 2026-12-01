// Listado diario de empresas desde Wikidata (D-053): unión de las consultas. Resultados inventados.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { construirEmpresas, naceACnae, consultaDetalles, CONSULTAS, EUR } from '../scripts/empresas-wikidata.js';
import { seccionDeDivision } from '../web/js/lib/sectores.js';

const b = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { value: String(v) }]));
const E = (q) => `http://www.wikidata.org/entity/${q}`;

test('naceACnae: sección, división, grupo y clase', () => {
  assert.deepEqual(naceACnae('C', seccionDeDivision), { seccion: 'C', division: null });
  assert.deepEqual(naceACnae('29', seccionDeDivision), { seccion: 'C', division: '29' });
  assert.deepEqual(naceACnae('35.1', seccionDeDivision), { seccion: 'D', division: '35' });
  assert.deepEqual(naceACnae('79.11', seccionDeDivision), { seccion: 'N', division: '79' });
  assert.equal(naceACnae('04', seccionDeDivision), null);
  assert.equal(naceACnae('tecnologia', seccionDeDivision), null);
});

test('construirEmpresas: une sector, facturación en EUR (la más reciente), empleados, provincia y web; descarta disueltas y sin nombre', () => {
  const r = construirEmpresas({
    sectores: [b({ e: E('Q1'), nace: 'C' }), b({ e: E('Q1'), nace: '29' }), b({ e: E('Q2'), nace: '61' }), b({ e: E('Q5'), nace: '10' })],
    facturacion: [
      b({ e: E('Q1'), v: 100e6, u: EUR, t: '2022-12-31T00:00:00Z' }), b({ e: E('Q1'), v: 120e6, u: EUR, t: '2023-12-31T00:00:00Z' }),
      b({ e: E('Q3'), v: 5e6, u: E('Q4917') }),
    ],
    empleados: [b({ e: E('Q3'), v: 40 }), b({ e: E('Q4'), v: 10 })],
    detalles: [
      b({ e: E('Q1'), es: 'Automoción Ejemplo', web: 'https://auto.example', ine: '28079' }),
      b({ e: E('Q2'), en: 'Telecom Example', ine: '08019' }), b({ e: E('Q2'), web: 'javascript:alert(1)' }),
      b({ e: E('Q3'), es: 'Gamma' }), b({ e: E('Q4'), es: 'Disuelta SA', fin: '2020-01-01' }),
      b({ e: E('Q5'), es: 'Q5' }),
    ],
  }, seccionDeDivision);
  assert.deepEqual(r.empresas.map((e) => e.nombre), ['Automoción Ejemplo', 'Gamma', 'Telecom Example']);
  const [auto, gamma, tel] = r.empresas;
  assert.deepEqual([auto.seccion, auto.division, auto.provincia, auto.facturacion, auto.anio, auto.web], ['C', '29', '28', 120e6, 2023, 'https://auto.example']);
  assert.equal(auto.wikidata, 'https://www.wikidata.org/wiki/Q1');
  assert.deepEqual([gamma.facturacion, gamma.empleados], [null, 40]); // USD no se convierte
  assert.deepEqual([tel.provincia, tel.web], ['08', null]);
  assert.deepEqual([r.resumen.disueltas, r.resumen.sinNombre, r.resumen.facturacionOtrasDivisas], [1, 1, 1]);
});

test('consultas: solo empresas con sede en España; detalles por lotes de QID', () => {
  for (const q of Object.values(CONSULTAS)) assert.match(q, /wdt:P17 wd:Q29/);
  assert.match(consultaDetalles(['Q1', 'Q2']), /VALUES \?e \{ wd:Q1 wd:Q2 \}/);
});
