// D-055: informe de cualquier operación (datos de entrada, resultados, convenciones, avisos,
// análisis y tabla) con los valores por defecto de cada una. Se genera sin red ni DOM.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { OPERACIONES, cargarOperacion } from '../operativa/operaciones/indice.js';
import { leerCampos, campoVisible } from '../web/js/lib/campos.js';
import { informeOperacion, informeOperacionAMarkdown, textoCampo, AVISO_INFORME, celdaMarkdown } from '../web/js/lib/informe.js';

const FECHA = new Date(2026, 11, 4, 9, 5);

for (const id of OPERACIONES) {
  test(`informe de «${id}» con los valores por defecto`, async () => {
    const op = await cargarOperacion(id);
    const textos = Object.fromEntries(op.campos.map((c) => [c.id, c.defecto ?? '']));
    const { valores, errores } = leerCampos(op.campos, textos);
    assert.deepEqual(errores, {});
    const res = op.calcular(valores);
    const inf = informeOperacion({ op, textos, res, categoria: 'Categoría', fecha: FECHA });
    assert.equal(inf.titulo, `Informe · ${op.titulo}`);
    assert.match(inf.subtitulo, /generado el 04\/12\/2026 a las 09:05/);
    assert.match(inf.archivo, new RegExp(`^informe-${id}-20261204\\.md$`));
    // Todos los campos visibles y todos los resultados, con su valor.
    const visibles = op.campos.filter((c) => campoVisible(c, textos, op.campos));
    assert.equal(inf.entradas.flatMap((b) => b.filas).length, visibles.length);
    assert.equal(inf.resultados.flatMap((g) => g.filas).length, res.resultados.length);
    for (const f of inf.resultados.flatMap((g) => g.filas)) assert.ok(f.valor && !/undefined|NaN/.test(f.valor), `${f.etiqueta}: ${f.valor}`);
    assert.ok(inf.aviso.startsWith(AVISO_INFORME) && /orientativos/.test(inf.aviso));
    if (res.tabla) assert.equal(inf.tabla.filas.length, res.tabla.filas.length);
    if (res.informe) assert.equal(inf.analisis, res.informe);
    const md = informeOperacionAMarkdown(inf);
    for (const c of visibles) assert.ok(md.includes(celdaMarkdown(c.etiqueta)), `falta el campo ${c.id}`);
    for (const r of res.resultados) assert.ok(md.includes(celdaMarkdown(r.etiqueta)), `falta el resultado ${r.etiqueta}`);
    assert.ok(!/undefined|\[object Object\]/.test(md));
  });
}

test('textoCampo: casilla, selección, porcentaje, número con unidad, vacío y líneas', () => {
  assert.equal(textoCampo({ tipo: 'casilla' }, 'si'), 'Sí');
  assert.equal(textoCampo({ tipo: 'casilla' }, 'no'), 'No');
  assert.equal(textoCampo({ tipo: 'seleccion', opciones: [{ valor: '12', etiqueta: 'Mensual' }] }, '12'), 'Mensual');
  assert.equal(textoCampo({ tipo: 'porcentaje' }, '3,5'), '3,50 %');
  assert.equal(textoCampo({ tipo: 'numero', unidad: 'EUR' }, '1.234,5'), '1.234,50 EUR');
  assert.equal(textoCampo({ tipo: 'entero', unidad: 'meses' }, '12'), '12 meses');
  assert.equal(textoCampo({ tipo: 'numero' }, ''), '—');
  assert.equal(textoCampo({ tipo: 'lineas' }, '# cabecera\n01/01/2026; 100\n\n02/01/2026; -5'), '2 líneas (ver anexo)');
});

test('la interfaz ofrece el informe en todas las operaciones y lo genera en el navegador', () => {
  const ui = readFileSync(new URL('../web/js/ui/operativa.js', import.meta.url), 'utf8');
  assert.match(ui, /seccionInforme\(contexto, res\)/);
  assert.ok(!/res\.informe \? seccionInforme/.test(ui));
  const lib = readFileSync(new URL('../web/js/lib/informe.js', import.meta.url), 'utf8');
  assert.ok(!/\bfetch\(|XMLHttpRequest|document\.|window\./.test(lib));
});
