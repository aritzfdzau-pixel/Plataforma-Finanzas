// «Preguntar a Claude» (D-072): composición del mensaje y de la dirección de claude.ai.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { componerMensaje, urlClaude, limpiarTexto, recortar, nombreApartado, URL_CLAUDE, MAX_URL } from '../web/js/lib/preguntar-claude.js';

const fecha = new Date('2026-12-15T10:30:00Z');

test('limpiarTexto: espacios, líneas vacías y repetidas', () => {
  assert.equal(limpiarTexto('  a   b \n\n\n c\n c\n\n'), 'a b\n\nc');
  assert.equal(limpiarTexto('\n\nx\r\ny\t\tz'), 'x\ny z');
  assert.equal(limpiarTexto(null), '');
});

test('recortar: no parte líneas y avisa', () => {
  assert.equal(recortar('corto', 10), 'corto');
  const r = recortar('linea uno\nlinea dos\nlinea tres', 15);
  assert.ok(r.startsWith('linea uno\n['), r);
  assert.match(r, /texto recortado/);
});

test('componerMensaje: pregunta y datos del apartado', () => {
  const m = componerMensaje({ pregunta: ' ¿Por qué? ', apartado: 'operativa', contexto: 'RAROC  12 %\n\n\nEAD 1.000.000 €', fecha });
  assert.match(m, /Pregunta:\n¿Por qué\?\n/);
  assert.match(m, /apartado «Operativa» \(15\/12\/26, 11:30, hora de Madrid\)/);
  assert.match(m, /---\nRAROC 12 %\n\nEAD 1\.000\.000 €\n---/);
  assert.match(m, /Los importes los ha calculado la plataforma/);
});

test('componerMensaje: sin apartado o sin datos no incluye bloque de pantalla', () => {
  const m = componerMensaje({ pregunta: 'Hola', fecha });
  assert.doesNotMatch(m, /---/);
  assert.doesNotMatch(componerMensaje({ pregunta: 'Hola', apartado: 'tipos', contexto: '  ', fecha }), /---/);
  assert.doesNotMatch(componerMensaje({ pregunta: 'Hola', apartado: 'inventado', contexto: 'x', fecha }), /---/);
  assert.match(componerMensaje({ fecha }), /\(escribe aquí tu pregunta\)/);
});

test('urlClaude: precarga el mensaje si cabe; si no, solo abre claude.ai', () => {
  const u = urlClaude('¿Qué es el €STR?');
  assert.ok(u.startsWith(`${URL_CLAUDE}?q=`));
  assert.equal(decodeURIComponent(u.split('?q=')[1]), '¿Qué es el €STR?');
  assert.equal(urlClaude('x'.repeat(MAX_URL)), URL_CLAUDE);
});

test('nombreApartado', () => {
  assert.equal(nombreApartado('historicos'), 'Históricos');
  assert.equal(nombreApartado('nada'), null);
});

test('la interfaz no envía datos: sin fetch, sin claves y sin conexiones nuevas en la CSP', () => {
  for (const f of ['web/js/lib/preguntar-claude.js', 'web/js/ui/preguntar-claude.js']) {
    const s = readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
    assert.doesNotMatch(s, /\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket|api\.anthropic|x-api-key/i, f);
  }
  const html = readFileSync(new URL('../web/index.html', import.meta.url), 'utf8');
  assert.match(html, /connect-src 'self';/);
  assert.match(html, /data-preguntar-claude="operativa"/);
});
