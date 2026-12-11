// P-034 · Dibujos de un gráfico. Referencias: LibreOffice Calc (referencias.fods, ids tec_*).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  valorEnRecta, pendientePorDia, canalParalelo, nivelesFibonacci, medir, diasEntre, sumarDias, puntoMasCercano, RATIOS_FIBONACCI,
} from '../lib/tecnico.js';

const REF = JSON.parse(readFileSync(new URL('./referencias/referencias.json', import.meta.url), 'utf8')).valores;
const ref = (id) => { assert.ok(REF[id], `falta la referencia ${id}`); return REF[id].valor; };
const cerca = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) < tol, `${a} ≠ ${b}`);

test('P-034: niveles de Fibonacci de una subida y de una bajada', () => {
  const sube = nivelesFibonacci(7200, 7276);
  assert.deepEqual(sube.map((n) => n.ratio), [...RATIOS_FIBONACCI]);
  cerca(sube.find((n) => n.ratio === 0.382).valor, ref('tec_fib382'));
  cerca(sube.find((n) => n.ratio === 0.618).valor, ref('tec_fib618'));
  assert.equal(sube[0].valor, 7276); assert.equal(sube.at(-1).valor, 7200);
  cerca(nivelesFibonacci(7276, 7200).find((n) => n.ratio === 0.618).valor, ref('tec_fib618_baja'));
});

test('P-034: recta entre dos puntos, pendiente y canal paralelo', () => {
  const p1 = { fecha: '2026-01-02', valor: 100 }; const p2 = { fecha: '2026-04-01', valor: 112 };
  cerca(valorEnRecta(p1, p2, '2026-06-15'), ref('tec_recta'));
  cerca(pendientePorDia(p1, p2), ref('tec_pendiente'));
  cerca(canalParalelo(p1, p2, { fecha: '2026-03-02', valor: 95 }).desplazamiento, ref('tec_canal'));
  assert.equal(valorEnRecta(p1, { fecha: '2026-01-02', valor: 120 }, '2026-02-01'), null); // vertical
  assert.equal(valorEnRecta(p1, p2, p1.fecha), 100);
});

test('P-034: medir entre dos puntos (cambio, %, días y barras)', () => {
  const m = medir({ fecha: '2026-11-10', valor: 7208 }, { fecha: '2026-12-04', valor: 7264 }, ['2026-11-10', '2026-11-20', '2026-12-01', '2026-12-04', '2026-12-05']);
  cerca(m.pct, ref('tec_medir_pct'));
  assert.equal(m.dias, ref('tec_medir_dias'));
  assert.equal(m.cambio, 56);
  assert.equal(m.barras, 3);
  assert.equal(medir({ fecha: '2026-01-01', valor: 0 }, { fecha: '2026-01-02', valor: 1 }).pct, null);
});

test('P-034: fechas y punto más cercano (imán)', () => {
  assert.equal(diasEntre('2026-01-01', '2026-01-31'), 30);
  assert.equal(sumarDias('2026-12-30', 3), '2027-01-02');
  assert.deepEqual(puntoMasCercano([['2026-01-01', 1], ['2026-01-05', 2], ['2026-01-09', 3]], '2026-01-06'), { fecha: '2026-01-05', valor: 2 });
  assert.equal(puntoMasCercano([], '2026-01-01'), null);
});
