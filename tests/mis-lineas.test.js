// Gráfico avanzado de TradingView y «Mis líneas» (D-061).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { urlWidget, configAvanzado, INTERVALOS, ORIGEN } from '../web/js/componentes/tradingview.js';
import { SIMBOLOS_GRAFICO, simboloGraficoPorId, INDICES, ETIQUETA_TR, ETIQUETA_RETRASO } from '../web/js/lib/mercados.js';
import {
  HERRAMIENTAS, nuevoDibujo, normalizarDibujo, normalizarAlmacen, exportarAlmacen, fusionarAlmacen, claveSubida, MAX_DIBUJOS_SERIE,
} from '../web/js/lib/dibujos.js';
import { GUIA, AVISO_TECNICO, totalEntradas } from '../web/js/lib/guia-graficos.js';
import { nivelesFibonacci, medir, pendientePorDia } from '../operativa/lib/tecnico.js';
import { numero } from '../web/js/lib/formato.js';

const leer = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('gráfico avanzado: dominio de widgets, configuración en el fragmento, dibujo y hora de Madrid', () => {
  const u = new URL(urlWidget('advanced-chart', configAvanzado('FOREXCOM:SPXUSD', 'dark', { intervalo: '60' })));
  assert.equal(u.origin, ORIGEN);
  assert.equal(u.pathname, '/embed-widget/advanced-chart/');
  const c = JSON.parse(decodeURIComponent(u.hash.slice(1)));
  assert.equal(c.symbol, 'FOREXCOM:SPXUSD');
  assert.equal(c.interval, '60');
  assert.equal(c.hide_side_toolbar, false); // barra de dibujo visible
  assert.equal(c.allow_symbol_change, true);
  assert.equal(c.timezone, 'Europe/Madrid');
  assert.equal(c.theme, 'dark');
  assert.equal(configAvanzado('X:Y', 'light', { intervalo: 'raro' }).interval, 'D');
  assert.ok(INTERVALOS.length >= 6);
});

test('gráfico avanzado: símbolos centralizados, con etiqueta, incluidos todos los índices', () => {
  for (const i of INDICES) assert.ok(SIMBOLOS_GRAFICO.some((s) => s.simbolo === i.simbolo), i.id);
  for (const s of SIMBOLOS_GRAFICO) {
    assert.match(s.simbolo, /^[A-Z_]+:[A-Z0-9]+$/);
    assert.ok([ETIQUETA_TR, ETIQUETA_RETRASO].includes(s.etiqueta), s.id);
  }
  assert.equal(simboloGraficoPorId('ibex35').nombre, 'IBEX 35');
  assert.equal(simboloGraficoPorId('no-existe').id, SIMBOLOS_GRAFICO[0].id);
  assert.ok(!/FOREXCOM:|TVC:|FX_IDC:/.test(leer('web/js/ui/mercados.js')), 'los símbolos se eligen solo en lib/mercados.js');
});

test('mis líneas: dibujos nuevos, normalización y descarte de lo que no vale', () => {
  for (const t of HERRAMIENTAS) {
    const pts = Array.from({ length: t.puntos }, (_, k) => ({ fecha: `2026-01-0${k + 1}`, valor: 100 + k }));
    const d = nuevoDibujo(t.id, pts, `id-${t.id}`);
    assert.deepEqual(normalizarDibujo(d), d, t.id);
    assert.ok(t.ayuda.length > 40, `${t.id}: explicación`);
  }
  assert.equal(normalizarDibujo({ tipo: 'tendencia', puntos: [{ fecha: '2026-01-01', valor: 1 }] }), null);
  assert.equal(normalizarDibujo({ tipo: 'nada', puntos: [] }), null);
  assert.equal(normalizarDibujo({ tipo: 'horizontal', puntos: [{ fecha: 'ayer', valor: 1 }] }), null);
  const raro = normalizarDibujo({ tipo: 'horizontal', puntos: [{ fecha: '2026-01-01', valor: '7' }], color: '<script>', grosor: 99, estilo: 'x', texto: 'a'.repeat(500) });
  assert.equal(raro.color, 'azul'); assert.equal(raro.grosor, 4); assert.equal(raro.estilo, 'continua'); assert.equal(raro.texto.length, 120); assert.equal(raro.puntos[0].valor, 7);
});

test('mis líneas: copia de seguridad (exportar, importar y fusionar sin duplicar)', () => {
  const a = { dibujos: { 'of:de10y': [nuevoDibujo('horizontal', [{ fecha: '2026-01-01', valor: 2.5 }], 'h1')] }, subidas: {} };
  const copia = JSON.parse(exportarAlmacen(a));
  assert.equal(copia.version, 1);
  assert.equal(copia.descartados, undefined);
  const b = { dibujos: { 'of:de10y': [nuevoDibujo('horizontal', [{ fecha: '2026-01-01', valor: 2.5 }], 'h1'), nuevoDibujo('vertical', [{ fecha: '2026-02-01', valor: 0 }], 'v1')], 'csv:ibex': [{ tipo: 'mal' }] },
    subidas: { 'csv:ibex': { nombre: 'IBEX', puntos: [['2026-01-02', 11000], ['2026-01-01', 10900]] } } };
  const f = fusionarAlmacen(copia, b);
  assert.deepEqual(f.dibujos['of:de10y'].map((d) => d.id), ['h1', 'v1']);
  assert.deepEqual(f.subidas['csv:ibex'].puntos[0], ['2026-01-01', 10900]); // ordenada
  assert.equal(f.descartados, 1);
  const muchos = { dibujos: { x: Array.from({ length: MAX_DIBUJOS_SERIE + 5 }, (_, k) => nuevoDibujo('horizontal', [{ fecha: '2026-01-01', valor: k }], `h${k}`)) } };
  assert.equal(normalizarAlmacen(muchos).dibujos.x.length, MAX_DIBUJOS_SERIE);
  assert.equal(claveSubida('Cierres IBEX 35 (Close).csv'), 'csv:cierres-ibex-35-close-csv');
});

test('guía para tontos: cada entrada explica qué es, para qué sirve y cómo se usa', () => {
  assert.ok(totalEntradas() >= 50);
  for (const g of GUIA) for (const e of g.entradas) {
    for (const k of ['nombre', 'que', 'para', 'como']) assert.ok(String(e[k] ?? '').trim().length > 3, `${g.id}/${e.nombre}: ${k}`);
  }
  // Cada herramienta de «Mis líneas» tiene su explicación en la guía de tipos de línea.
  const nombres = GUIA.find((g) => g.id === 'lineas').entradas.map((e) => e.nombre);
  for (const t of HERRAMIENTAS) assert.ok(nombres.some((n) => n.startsWith(t.nombre.split(' ')[0])), t.nombre);
  assert.match(AVISO_TECNICO, /no una predicción/);
  assert.ok(!/predicci[oó]n(?!\.)/i.test(JSON.stringify(GUIA).replace(/no predicción|no una predicción|escenario, no predicción/g, '')), 'sin «predicciones»');
});

test('guía: los números de los ejemplos salen del código (P-034)', () => {
  const texto = JSON.stringify(GUIA);
  const fib = nivelesFibonacci(7200, 7276).find((n) => n.ratio === 0.618).valor;
  assert.ok(texto.includes(`el 61,8 % queda en ${numero(fib, 2, 2)}`), numero(fib, 2, 2));
  const m = medir({ fecha: '2026-01-01', valor: 7208 }, { fecha: '2026-01-02', valor: 7264 });
  assert.ok(texto.includes(`De 7.208 a 7.264: +${numero(m.cambio, 0, 0)} puntos, +${numero(m.pct * 100, 2, 2)} %`));
  assert.ok(texto.includes(`sube unas ${numero(pendientePorDia({ fecha: '2026-01-02', valor: 100 }, { fecha: '2026-04-01', valor: 112 }), 2, 2)} unidades por día`));
  assert.ok(texto.includes(`= ${numero((10 + 11 + 12 + 11 + 13) / 5, 1, 1)}.`));
});

test('mis líneas: nada sale del navegador, sin style en línea y almacenamiento con try/catch', () => {
  for (const f of ['web/js/ui/lineas.js', 'web/js/lib/dibujos.js', 'web/js/ui/guia-graficos.js', 'web/js/lib/guia-graficos.js']) {
    const src = leer(f);
    assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|WebSocket/.test(src), `${f}: sin red`);
    assert.ok(!/style=|\.style\.(?!setProperty)/.test(src), `${f}: sin style en línea`);
    for (const linea of src.split('\n').filter((l) => /(local|session)Storage\./.test(l))) assert.match(linea, /try\s*\{/, linea.trim());
  }
  const ui = leer('web/js/ui/lineas.js');
  assert.match(ui, /localStorage\.setItem\(CLAVE_ALMACEN/);
  assert.match(ui, /Exportar copia/);
  assert.match(leer('web/js/ui/mercados.js'), /\['lineas', 'Mis líneas \(se guardan\)'\]/);
});

test('ficha «Gráficos y líneas»: el ejemplo resuelto sale de P-034', async () => {
  const { valorEnRecta } = await import('../operativa/lib/tecnico.js');
  const md = leer('conocimiento/bolsa-inversion/graficos-y-lineas.md');
  for (const r of [0.382, 0.618]) assert.ok(md.includes(numero(nivelesFibonacci(7200, 7276).find((n) => n.ratio === r).valor, 2, 2)), String(r));
  const p1 = { fecha: '2026-01-02', valor: 100 }; const p2 = { fecha: '2026-04-01', valor: 112 };
  assert.ok(md.includes(`**${numero(valorEnRecta(p1, p2, '2026-06-15'), 2, 2)}**`));
  assert.ok(md.includes(numero(pendientePorDia(p1, p2), 4, 4)));
});
