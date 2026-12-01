// Zona «Tipos de interés» (D-044): último dato, cambio en pb y vigencia de los tipos oficiales.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BLOQUES_TIPOS, resumenTipo, filasTipos } from '../web/js/lib/tipos.js';
import { SERIES_OFICIALES } from '../scripts/series-oficiales.js';

test('resumenTipo: vigencia del nivel actual, nivel anterior y cambios en pb', () => {
  const dfr = { puntos: [['2026-05-01', 2.25], ['2026-06-11', 2.25], ['2026-06-12', 2], ['2026-06-13', 2], ['2026-11-26', 2]] };
  assert.deepEqual(resumenTipo(dfr), { fecha: '2026-11-26', valor: 2, cambioPb: 0, vigenteDesde: '2026-06-12', anterior: 2.25, cambioUltimoPb: -25 });
  const sube = resumenTipo({ puntos: [['2026-01-01', 3.1], ['2026-01-02', 3.165]] });
  assert.equal(sube.cambioPb, 6.5);
  assert.deepEqual(resumenTipo({ puntos: [['2026-01-01', 4], ['2026-01-02', 4]] }), { fecha: '2026-01-02', valor: 4, cambioPb: 0, vigenteDesde: null, anterior: null, cambioUltimoPb: null });
  assert.equal(resumenTipo({ puntos: [] }), null);
  assert.equal(resumenTipo(undefined), null);
});

test('filasTipos: una fila por tipo, con etiqueta y rango de la Fed; sin datos → null', () => {
  const series = [{ id: 'fed-sup', etiqueta: 'referencia oficial (Reserva Federal)', puntos: [['2026-11-25', 4]] }, { id: 'fed-inf', puntos: [['2026-11-25', 3.75]] }];
  const b = filasTipos(series);
  const fed = b[0].filas.find((f) => f.serie === 'fed-sup');
  assert.equal(fed.resumen.valor, 4);
  assert.equal(fed.resumenInferior.valor, 3.75);
  assert.equal(fed.etiqueta, 'referencia oficial (Reserva Federal)');
  assert.equal(b[0].filas.find((f) => f.serie === 'dfr').resumen, null);
});

test('cada tipo de la zona es una serie oficial configurada (o de mercado monetario) con etiqueta válida', () => {
  const ids = new Set(SERIES_OFICIALES.map((s) => s.id));
  for (const b of BLOQUES_TIPOS) for (const f of b.filas) {
    assert.ok(ids.has(f.serie), f.serie);
    if (f.inferior) assert.ok(ids.has(f.inferior), f.inferior);
  }
  for (const s of SERIES_OFICIALES.filter((x) => x.grupo === 'monetario')) {
    assert.equal(s.tipo, 'tipo'); assert.equal(s.unidad, '%');
  }
});

test('portada (D-049): Divisas a todo el ancho arriba; debajo Renta variable y Tipos de interés; sin Noticias', () => {
  const css = readFileSync(new URL('../web/css/layout.css', import.meta.url), 'utf8');
  assert.match(css, /"divisas\s+divisas"\s*\n\s*"mercados\s+tipos"/);
  assert.match(css, /"divisas"\s*\n\s*"mercados"\s*\n\s*"tipos"/);
  assert.ok(!/noticias/.test(css.split('/* ---------- Barra superior')[0]));
  const html = readFileSync(new URL('../web/index.html', import.meta.url), 'utf8');
  assert.ok(!html.includes("zona--noticias"), "Noticias retirada de la portada (D-049)");
});

test('main.js pinta la zona de tipos y ya no la de noticias (D-049)', () => {
  const js = readFileSync(new URL('../web/js/main.js', import.meta.url), 'utf8');
  assert.match(js, /pintarZonaTipos\(document\.getElementById\('cuerpo-tipos'\)/);
  assert.ok(!/noticias/i.test(js));
});

test('coberturas (D-052): tipos BCE y volatilidad de 1 año para el formulario', async () => {
  const { lineasCambios } = await import('../web/js/lib/coberturas.js');
  const { volatilidadAnualizada, rentabilidadesLog } = await import('../operativa/lib/finanzas.js');
  const puntos = Array.from({ length: 300 }, (_, k) => [`2026-01-${String((k % 28) + 1).padStart(2, '0')}`, 1.08 + 0.01 * Math.sin(k)]);
  const l = lineasCambios({ series: [{ id: 'eurusd', puntos }] }, { fecha: '2026-11-27', tipos: [{ divisa: 'USD', tipo: 1.0412 }] });
  const sigma = volatilidadAnualizada(rentabilidadesLog(puntos.slice(-253).map((p) => p[1])), 252);
  assert.equal(l.texto, `USD; 1,0412; ${(sigma * 100).toFixed(2).replace('.', ',')}`);
  assert.equal(l.fecha, '2026-11-27');
  assert.equal(lineasCambios({ series: [] }, null), null);
});
