// Tests de «Trasladar información» (D-074): la tabla de traslados apunta a campos y resultados
// que existen, con unidades compatibles, y el destino recibe datos válidos que reproducen el origen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { OPERACIONES, cargarOperacion } from '../operaciones/indice.js';
import { leerCampos, campoVisible } from '../../web/js/lib/campos.js';
import { leerRuta } from '../../web/js/ui/rutas.js';
import {
  TRASLADOS, PARAM_ORIGEN, trasladosDesde, aplicarTraslado, hashTraslado, numeroATexto, aTextoCampo, trasladoDisponible,
} from '../operaciones/_traslados.js';

const ops = new Map();
for (const id of OPERACIONES) ops.set(id, await cargarOperacion(id));
const campoDe = (op, id) => op.campos.find((c) => c.id === id);

/** Calcula el origen con sus valores por defecto cambiados por `textos` y aplica el traslado. */
function trasladar(t, textos = {}) {
  const origen = ops.get(t.origen);
  const { valores, errores } = leerCampos(origen.campos, textos);
  assert.deepEqual(errores, {}, `${t.origen}: errores en el origen`);
  const res = origen.calcular(valores);
  return { valores, res, ...aplicarTraslado(t, valores, res.resultados, ops.get(t.destino)) };
}
/** Calcula el destino con los textos trasladados. */
function calcularDestino(t, textos) {
  const destino = ops.get(t.destino);
  const { valores, errores } = leerCampos(destino.campos, textos);
  assert.deepEqual(errores, {}, `${t.origen} → ${t.destino}: errores en el destino`);
  return { valores, res: destino.calcular(valores) };
}
const resultado = (res, id) => res.resultados.find((r) => r.id === id)?.valor;

test('cada traslado une dos operaciones registradas, sin pares repetidos ni hacia sí misma', () => {
  const pares = new Set();
  for (const t of TRASLADOS) {
    assert.ok(ops.has(t.origen), `origen desconocido: ${t.origen}`);
    assert.ok(ops.has(t.destino), `destino desconocido: ${t.destino}`);
    assert.notEqual(t.origen, t.destino);
    const k = `${t.origen}>${t.destino}`;
    assert.ok(!pares.has(k), `traslado repetido: ${k}`);
    pares.add(k);
    assert.ok(Object.keys(t.lleva).length > 0);
  }
});

test(`ninguna operación tiene un campo llamado «${PARAM_ORIGEN}» (se usa en el enlace)`, () => {
  for (const op of ops.values()) assert.ok(!campoDe(op, PARAM_ORIGEN), op.id);
});

// Unidades: porcentaje con porcentaje, importe o número con número; `por` o `calculo` son
// conversiones explícitas hechas por el código.
const FORMATO_NUMERO = /^(eur|num|entero|dias|veces|divisa)/;
const FORMATO_PCT = /^(pct|pp):/;
test('cada fuente existe en el origen y su unidad es compatible con el campo de destino', () => {
  for (const t of TRASLADOS) {
    const origen = ops.get(t.origen); const destino = ops.get(t.destino);
    // Formatos de los resultados del origen: por defecto, con los opcionales rellenos y en cada modo.
    const formatos = new Map();
    const selectores = origen.campos.filter((c) => c.tipo === 'seleccion');
    const opcionales = Object.fromEntries(origen.campos.filter((c) => c.opcional).map((c) => [c.id, '1'])); // p. ej. r1 y r2 de la cartera
    for (const textos of [{}, opcionales, ...selectores.flatMap((s) => s.opciones.map((o) => ({ [s.id]: o.valor })))]) {
      const { valores, errores } = leerCampos(origen.campos, textos);
      if (Object.keys(errores).length) continue;
      try { for (const r of origen.calcular(valores).resultados) formatos.set(r.id, r.formato); } catch { /* modo sin datos */ }
    }
    for (const [id, fuentes] of Object.entries(t.lleva)) {
      const c = campoDe(destino, id);
      const donde = `${t.origen} → ${t.destino}.${id}`;
      assert.ok(c, `${donde}: el destino no tiene ese campo`);
      for (const f of [].concat(fuentes)) {
        if (f.si) assert.ok(campoDe(origen, f.si.campo), `${donde}: condición sobre un campo inexistente`);
        if ('valor' in f) {
          assert.equal(aTextoCampo(c, { texto: f.valor }) !== null, true, `${donde}: «${f.valor}» no es una opción válida`);
          continue;
        }
        if (f.calculo) { assert.ok(['numero', 'entero', 'porcentaje'].includes(c.tipo), donde); continue; }
        if ('campo' in f) {
          const o = campoDe(origen, f.campo);
          assert.ok(o, `${donde}: el origen no tiene el campo «${f.campo}»`);
          if (c.tipo === 'porcentaje') assert.equal(o.tipo, 'porcentaje', `${donde}: porcentaje desde ${o.tipo}`);
          else if (c.tipo === 'numero' || c.tipo === 'entero') assert.ok(['numero', 'entero'].includes(o.tipo), `${donde}: número desde ${o.tipo}`);
          else if (c.tipo === 'seleccion') {
            assert.equal(o.tipo, 'seleccion', donde);
            assert.ok(o.opciones.some((x) => c.opciones.some((y) => y.valor === x.valor)), `${donde}: sin opciones en común`);
          } else assert.equal(o.tipo, c.tipo, donde);
          continue;
        }
        const fmt = formatos.get(f.resultado);
        assert.ok(fmt, `${donde}: el origen no da el resultado «${f.resultado}»`);
        if (c.tipo === 'porcentaje') assert.ok(f.por !== undefined ? FORMATO_NUMERO.test(fmt) : FORMATO_PCT.test(fmt), `${donde}: porcentaje desde ${fmt}`);
        else assert.ok(['numero', 'entero'].includes(c.tipo) && FORMATO_NUMERO.test(fmt), `${donde}: ${c.tipo} desde ${fmt}`);
      }
    }
  }
});

test('con los datos de ejemplo y en cada modo del origen, el destino recibe datos válidos y visibles', () => {
  for (const t of TRASLADOS) {
    const origen = ops.get(t.origen);
    // Modos del origen que deciden qué se traslada (condiciones `si`).
    const usados = new Set([t.si?.campo, ...Object.values(t.lleva).flat().map((f) => f.si?.campo)].filter(Boolean));
    const variantes = [{}, ...[...usados].flatMap((id) => campoDe(origen, id).opciones.map((o) => ({ [id]: o.valor })))];
    let probadas = 0;
    for (const textosOrigen of variantes) {
      const { valores, errores } = leerCampos(origen.campos, textosOrigen);
      assert.deepEqual(errores, {}, `${t.origen} ${JSON.stringify(textosOrigen)}`);
      if (!trasladoDisponible(t, valores)) continue;
      const res = origen.calcular(valores);
      const { textos, llevados } = aplicarTraslado(t, valores, res.resultados, ops.get(t.destino));
      assert.ok(llevados.length > 0, `${t.origen} → ${t.destino}: no lleva nada`);
      calcularDestino(t, textos);
      const destino = ops.get(t.destino);
      for (const id of Object.keys(textos)) {
        assert.ok(campoVisible(campoDe(destino, id), textos, destino.campos), `${t.origen} → ${t.destino}: «${id}» queda oculto`);
      }
      probadas += 1;
    }
    assert.ok(probadas > 0, `${t.origen} → ${t.destino}: ninguna variante disponible`);
  }
});

test('numeroATexto: coma decimal, sin restos de coma flotante ni exponentes', () => {
  assert.equal(numeroATexto(0.035 * 100), '3,5');
  assert.equal(numeroATexto(100000), '100000');
  assert.equal(numeroATexto(-5), '-5');
  assert.equal(numeroATexto(1e-12), '0');
  assert.equal(numeroATexto(180 / 365), '0,4931506849');
});

test('préstamo → TIN/TAE: lleva TIN, periodicidad, comisión y plazo; la TAE coincide con la del préstamo', () => {
  const t = TRASLADOS.find((x) => x.origen === 'prestamo-amortizacion' && x.destino === 'tin-tae');
  const { textos, res, omitidos } = trasladar(t);
  assert.deepEqual(textos, { sentido: 'TIN->TAE', tipo: '5', periodicidad: '12', comision: '1', capital: '100000', cuotas: '60' });
  assert.deepEqual(omitidos, []);
  const d = calcularDestino(t, textos).res;
  assert.ok(Math.abs(resultado(d, 'tae') - resultado(res, 'tae')) < 1e-12);
});

test('TAE → TIN en el origen: al préstamo se lleva el TIN calculado, no la TAE escrita', () => {
  const t = TRASLADOS.find((x) => x.origen === 'tin-tae' && x.destino === 'prestamo-amortizacion');
  const { textos, res } = trasladar(t, { sentido: 'TAE->TIN' });
  assert.equal(textos.tin, numeroATexto(resultado(res, 'tin') * 100));
  const d = calcularDestino(t, textos).res;
  assert.ok(Math.abs(resultado(d, 'tae') - 0.06) < 1e-9, 'la TAE del préstamo vuelve a ser el 6 %');
});

test('hipoteca ↔ escenario Euríbor: años × 12; meses que no son años enteros no se trasladan', () => {
  const ida = TRASLADOS.find((x) => x.origen === 'hipoteca-variable' && x.destino === 'escenario-euribor');
  assert.equal(trasladar(ida).textos.meses, '300');
  const vuelta = TRASLADOS.find((x) => x.origen === 'escenario-euribor' && x.destino === 'hipoteca-variable');
  assert.equal(trasladar(vuelta).textos.anios, '25');
  const r = trasladar(vuelta, { meses: '301' });
  assert.equal(r.textos.anios, undefined);
  assert.deepEqual(r.omitidos, [campoDe(ops.get('hipoteca-variable'), 'anios').etiqueta]);
});

test('hipoteca → préstamo: el TIN del primer año y la misma cuota', () => {
  const t = TRASLADOS.find((x) => x.origen === 'hipoteca-variable' && x.destino === 'prestamo-amortizacion');
  const { textos, res } = trasladar(t);
  assert.equal(textos.tin, '3,4');
  const d = calcularDestino(t, textos).res;
  assert.ok(Math.abs(resultado(d, 'cuota') - resultado(res, 'cuota1')) < 1e-9);
});

test('depósito → capitalización: plazo en años según la modalidad y periodicidad de liquidación', () => {
  const t = TRASLADOS.find((x) => x.origen === 'deposito-plazo' && x.destino === 'capitalizacion');
  assert.deepEqual(trasladar(t).textos, { capital: '20000', tipo: '2,5', anios: '0,4931506849', periodicidad: '1' });
  assert.deepEqual(trasladar(t, { modalidad: 'periodico', meses: '18', liquidacion: '4' }).textos,
    { capital: '20000', tipo: '2,5', anios: '1,5', periodicidad: '4' });
});

test('capitalización → rentabilidad efectiva: la RE coincide con la TAE compuesta', () => {
  const t = TRASLADOS.find((x) => x.origen === 'capitalizacion' && x.destino === 'rentabilidad-efectiva');
  const { textos, res } = trasladar(t, { periodicidad: '12' });
  const d = calcularDestino(t, textos).res;
  assert.ok(Math.abs(resultado(d, 're') - resultado(res, 'tae')) < 1e-9);
});

test('rentabilidad efectiva en modo TGR: no se ofrece el traslado a capitalización', () => {
  const t = TRASLADOS.find((x) => x.origen === 'rentabilidad-efectiva' && x.destino === 'capitalizacion');
  const { valores } = leerCampos(ops.get(t.origen).campos, { modo: 'tgr' });
  assert.equal(trasladoDisponible(t, valores), false);
});

test('bono → cupón corrido: cupón en euros por periodo y precio limpio en euros', () => {
  const t = TRASLADOS.find((x) => x.origen === 'bono-precio-rentabilidad' && x.destino === 'cupon-corrido');
  const anual = trasladar(t, { nominal: '1.000' });
  assert.equal(anual.textos.cupon, '30');
  assert.equal(anual.textos.diasPeriodo, '365');
  assert.equal(anual.textos.precio, numeroATexto(resultado(anual.res, 'importe')));
  const semestral = trasladar(t, { nominal: '1.000', frecuencia: '2' });
  assert.equal(semestral.textos.cupon, '15');
  assert.equal(semestral.textos.diasPeriodo, '182');
});

test('letra → equivalencia de tipos: base 360 → ACT/360; en modo rentabilidad lleva la calculada', () => {
  const t = TRASLADOS.find((x) => x.origen === 'letra-tesoro' && x.destino === 'equivalencia-tipos');
  assert.deepEqual(trasladar(t, { base: '360' }).textos, { conversion: 'base', tipo: '3', baseOrigen: 'ACT/360' });
  const r = trasladar(t, { modo: 'rentabilidad' });
  assert.equal(r.textos.tipo, numeroATexto(resultado(r.res, 'rentabilidad') * 100));
  assert.equal(r.textos.baseOrigen, 'ACT/365');
});

test('descuento → confirming: los días pasan a días de aplazamiento', () => {
  const t = TRASLADOS.find((x) => x.origen === 'descuento-comercial' && x.destino === 'confirming');
  assert.deepEqual(trasladar(t).textos, { nominal: '20000', diasAplazamiento: '60', tipo: '6', base: 'ACT/360' });
});

test('estructurador → RAROC: importe total en euros, tipo del cliente = Euríbor + margen', () => {
  const t = TRASLADOS.find((x) => x.origen === 'estructurador-financiacion' && x.destino === 'raroc-operacion');
  const { textos, valores, res } = trasladar(t);
  assert.equal(textos.importe, numeroATexto((valores.importeA + valores.importeB) * 1e6));
  assert.equal(textos.tipoCliente, numeroATexto((valores.euribor + resultado(res, 'margen1')) * 100));
  assert.equal(textos.costeFondos, numeroATexto((valores.euribor + valores.costeFondos) * 100));
  assert.equal(textos.producto, 'prestamo');
});

test('forward → escenario de tipo de cambio: importe en divisa a plazo y tipo forward', () => {
  const t = TRASLADOS.find((x) => x.origen === 'fx-forward' && x.destino === 'escenario-tipo-cambio');
  const { textos, res } = trasladar(t);
  assert.equal(textos.divisa, 'USD');
  assert.equal(textos.tipo, numeroATexto(resultado(res, 'forward')));
  // Con «Otra divisa» no hay equivalente en el escenario: se queda la de ejemplo y se dice.
  const otra = trasladar(t, { par: 'OTRA' });
  assert.equal(otra.textos.divisa, undefined);
  assert.equal(otra.omitidos.length, 1);
});

test('estadística descriptiva → normal: media y desviación típica (n) en %', () => {
  const t = TRASLADOS.find((x) => x.origen === 'estadistica-descriptiva' && x.destino === 'distribucion-normal');
  const { textos } = trasladar(t);
  assert.equal(textos.media, '4');
  assert.equal(textos.sigma, numeroATexto(Math.sqrt(8 / 3)));
});

test('cartera sin rentabilidades: al evaluador solo se lleva la volatilidad y se avisa de lo que falta', () => {
  const t = TRASLADOS.find((x) => x.origen === 'cartera-dos-activos' && x.destino === 'evaluador-fondos');
  const r = trasladar(t);
  assert.deepEqual(Object.keys(r.textos), ['sigma']);
  assert.equal(r.omitidos.length, 1);
  assert.equal(Object.keys(trasladar(t, { r1: '8', r2: '4' }).textos).length, 2);
});

test('el enlace del traslado abre el destino con los textos y el origen', () => {
  const t = trasladosDesde('descuento-comercial').find((x) => x.destino === 'factoring');
  const { textos } = trasladar(t);
  const ruta = leerRuta(hashTraslado(t, textos));
  assert.equal(ruta.tipo, 'op');
  assert.equal(ruta.id, 'factoring');
  assert.deepEqual(ruta.params, { ...textos, [PARAM_ORIGEN]: 'descuento-comercial' });
});
