// Tests de las operaciones. Referencias: LibreOffice Calc (referencias/referencias.json).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { OPERACIONES, cargarOperacion } from '../operaciones/indice.js';
import { leerCampos, TIPOS_CAMPO } from '../../web/js/lib/campos.js';
import { CATEGORIAS } from '../../web/js/lib/categorias.js';

const REF = JSON.parse(readFileSync(new URL('./referencias/referencias.json', import.meta.url), 'utf8')).valores;
const ref = (id) => REF[id].valor;
function cerca(real, esperado, tolRel = 1e-10) {
  assert.ok(Math.abs(real - esperado) <= Math.max(Math.abs(esperado) * tolRel, 1e-12), `obtenido ${real}, esperado ${esperado}`);
}
const valor = (res, id) => {
  const r = res.resultados.find((x) => x.id === id);
  assert.ok(r, `falta el resultado ${id}`);
  return r.valor;
};
/** Ejecuta la operación con sus valores por defecto modificados por `textos`. */
async function ejecutar(id, textos = {}) {
  const op = await cargarOperacion(id);
  const { valores, errores } = leerCampos(op.campos, textos);
  assert.deepEqual(errores, {});
  return op.calcular(valores);
}

// --- Contrato común --------------------------------------------------------
const FORMATO = /^(eur|entero|texto|pct(:\d+)?|num:\d+|veces:\d+|dias:\d+|pp:\d+|divisa:[A-Z]{3}:\d+)$/;

for (const id of OPERACIONES) {
  test(`contrato: ${id}`, async () => {
    const op = await cargarOperacion(id);
    assert.equal(op.id, id);
    assert.ok(op.titulo && op.resumen && op.ficha);
    assert.ok(CATEGORIAS.some((c) => c.slug === op.categoria), 'categoría no válida');
    const ids = new Set();
    for (const c of op.campos) {
      assert.ok(TIPOS_CAMPO.includes(c.tipo), `tipo de campo no válido: ${c.tipo}`);
      assert.ok(!ids.has(c.id), `campo repetido ${c.id}`); ids.add(c.id);
    }
    const res = await ejecutar(id); // los valores por defecto deben funcionar
    assert.ok(res.resultados.length > 0);
    for (const r of res.resultados) assert.match(r.formato, FORMATO, `${r.id}: formato`);
    for (const k of ['base', 'periodicidad', 'nominalEfectivo', 'comisiones']) {
      assert.ok(res.convenciones[k], `falta convención ${k}`);
    }
    assert.ok(res.resultados.some((r) => r.destacado), 'debe haber un resultado destacado');
  });
}

// --- 1. Seguro de cambio ---------------------------------------------------
test('fx-forward: EUR/USD, EUR/GBP (Act/365 automático) y EUR/JPY', async () => {
  cerca(valor(await ejecutar('fx-forward', { spot: '1,0850', tipoEur: '3', tipoDivisa: '4,5', dias: '90' }), 'forward'), ref('fwd_usd'));
  cerca(valor(await ejecutar('fx-forward', { par: 'GBP', spot: '0,85', tipoEur: '3', tipoDivisa: '4,75', dias: '180' }), 'forward'), ref('fwd_gbp'));
  const jpy = await ejecutar('fx-forward', { par: 'JPY', spot: '162,35', tipoEur: '3', tipoDivisa: '0,5', dias: '90' });
  cerca(valor(jpy, 'forward'), ref('fwd_jpy'));
  cerca(valor(jpy, 'puntos'), (ref('fwd_jpy') - 162.35) * 100);
});

test('fx-forward: base de la divisa forzada a mano', async () => {
  // GBP forzado a Act/360 debe coincidir con USD-like: S·(1+r·d/360)/(1+r€·d/360)
  const r = await ejecutar('fx-forward', { par: 'GBP', spot: '0,85', tipoEur: '3', tipoDivisa: '4,75', dias: '180', baseDivisa: 'ACT/360' });
  cerca(valor(r, 'forward'), 0.85 * (1 + 0.0475 * 0.5) / (1 + 0.03 * 0.5));
});

// --- 2. Conversión BCE -----------------------------------------------------
test('fx-conversion-bce: conversiones y decimales del JPY', async () => {
  assert.equal(valor(await ejecutar('fx-conversion-bce', { importe: '10000', tipo: '1,085' }), 'resultado'), ref('conv_eur_usd'));
  assert.equal(valor(await ejecutar('fx-conversion-bce', { importe: '5000', tipo: '1,085', sentido: 'DIV->EUR' }), 'resultado'), ref('conv_usd_eur'));
  assert.equal(valor(await ejecutar('fx-conversion-bce', { divisa: 'JPY', importe: '1000', tipo: '162,35' }), 'resultado'), ref('conv_eur_jpy'));
  assert.equal(valor(await ejecutar('fx-conversion-bce', { divisa: 'JPY', importe: '250000', tipo: '162,35', sentido: 'DIV->EUR' }), 'resultado'), ref('conv_jpy_eur'));
});

// --- 3. Préstamo -----------------------------------------------------------
test('prestamo-amortizacion: francés con carencia parcial y total', async () => {
  const p = await ejecutar('prestamo-amortizacion');
  cerca(valor(p, 'cuota'), ref('fr_carp_cuota'));
  cerca(valor(p, 'intereses'), ref('fr_carp_int'));
  assert.equal(p.tabla.filas.length, 60);
  const t = await ejecutar('prestamo-amortizacion', { tipoCarencia: 'total' });
  cerca(valor(t, 'capitalTrasCarencia'), ref('fr_cart_cap'));
  cerca(valor(t, 'cuota'), ref('fr_cart_cuota'));
  cerca(valor(t, 'intereses'), ref('fr_cart_int'));
});

test('prestamo-amortizacion: alemán y periodicidad trimestral', async () => {
  const a = await ejecutar('prestamo-amortizacion', { sistema: 'aleman', carencia: '0' });
  cerca(valor(a, 'cuota'), ref('al_cuota1'));
  cerca(valor(a, 'intereses'), ref('al_int'));
  const q = await ejecutar('prestamo-amortizacion', { capital: '50000', tin: '6', periodicidad: '4', periodos: '12', carencia: '0' });
  cerca(valor(q, 'cuota'), ref('fr_trim_cuota'));
});

test('prestamo-amortizacion: americano (bullet), sin y con carencia total', async () => {
  const b = await ejecutar('prestamo-amortizacion', { sistema: 'americano', carencia: '0' });
  cerca(valor(b, 'cuota'), ref('am_cuota'));
  cerca(valor(b, 'ultima'), ref('am_ultima'));
  cerca(valor(b, 'intereses'), ref('am_int'));
  assert.ok(b.tabla.filas.slice(0, -1).every((f) => f.amortizacion === 0 && f.pendiente === 100000));
  assert.equal(b.tabla.filas.at(-1).pendiente, 0);
  assert.ok(b.avisos.some((a) => a.includes('Bullet')));
  const t = await ejecutar('prestamo-amortizacion', { sistema: 'americano', tipoCarencia: 'total' });
  cerca(valor(t, 'intereses'), ref('am_cart_int'), 1e-10);
});

// --- 4. Descuento / confirming --------------------------------------------
test('descuento-comercial: caso general, comisión mínima y confirming', async () => {
  const d = await ejecutar('descuento-comercial');
  cerca(valor(d, 'intereses'), ref('dto_int'));
  cerca(valor(d, 'comision'), ref('dto_com'));
  cerca(valor(d, 'efectivo'), ref('dto_efe'));
  cerca(valor(d, 'costeEfectivo'), ref('dto_tae'));
  const m = await ejecutar('descuento-comercial', { nominal: '800', dias: '30' });
  cerca(valor(m, 'efectivo'), ref('dto2_efe'));
  cerca(valor(m, 'costeEfectivo'), ref('dto2_tae'));
  assert.ok(m.avisos.some((a) => a.includes('mínima')));
  const c = await ejecutar('descuento-comercial', { modalidad: 'confirming', nominal: '50000', dias: '90', tipo: '4,5', comision: '0,25', comisionMinima: '0', gastos: '0' });
  cerca(valor(c, 'efectivo'), ref('conf_efe'));
  cerca(valor(c, 'costeEfectivo'), ref('conf_tae'));
});

// --- 5. TIN / TAE ----------------------------------------------------------
test('tin-tae: conversiones y TAE con comisión de apertura', async () => {
  cerca(valor(await ejecutar('tin-tae', { tipo: '6' }), 'tae'), ref('tae_6_12'));
  cerca(valor(await ejecutar('tin-tae', { tipo: '5', periodicidad: '4' }), 'tae'), ref('tae_5_4'));
  cerca(valor(await ejecutar('tin-tae', { tipo: '6', sentido: 'TAE->TIN' }), 'tin'), ref('tin_6_12'));
  cerca(valor(await ejecutar('tin-tae', { tipo: '6', comision: '1', capital: '10000', cuotas: '36' }), 'taeComision'), ref('tae_com'), 1e-9);
});

// --- 6. Rentabilidad y volatilidad ----------------------------------------
test('rentabilidad-volatilidad: serie de ejemplo', async () => {
  const r = await ejecutar('rentabilidad-volatilidad');
  cerca(valor(r, 'total'), ref('rent_total'));
  cerca(valor(r, 'volLog'), ref('vol_l_252'));
  cerca(valor(r, 'volSimple'), ref('vol_s_252'));
  cerca(valor(r, 'mediaLog'), ref('media_l'));
  cerca(valor(r, 'varLog'), ref('var_l'));
  cerca(valor(await ejecutar('rentabilidad-volatilidad', { periodosAnio: '12' }), 'volLog'), ref('vol_l_12'));
  assert.equal(r.tabla.filas.length, 6);
});

test('rentabilidad-volatilidad: acepta series pegadas con «;» y coma decimal', async () => {
  const r = await ejecutar('rentabilidad-volatilidad', { precios: '100;102;101;105;104;108' });
  cerca(valor(r, 'volLog'), ref('vol_l_252'));
  assert.match(leerCampos([{ id: 'p', tipo: 'serie' }], { p: '100\nabc' }).errores.p, /posición 2/);
});

// --- 7. VAN / TIR ----------------------------------------------------------
test('van-tir: VAN y TIR = LibreOffice', async () => {
  const r = await ejecutar('van-tir');
  cerca(valor(r, 'van'), ref('van_b'));
  cerca(valor(r, 'tir'), ref('tir_b'), 1e-9);
  const a = await ejecutar('van-tir', { flujos: '-100\n39\n59\n55\n20', tasa: '10' });
  cerca(valor(a, 'van'), ref('van_a'));
  cerca(valor(a, 'tir'), ref('tir_a'), 1e-9);
});

test('van-tir: aviso de varias TIR y caso sin TIR', async () => {
  const r = await ejecutar('van-tir', { flujos: '-100\n230\n-132' });
  assert.ok(r.avisos.some((a) => a.includes('varias TIR')));
  const s = await ejecutar('van-tir', { flujos: '100\n50' });
  assert.ok(Number.isNaN(valor(s, 'tir')));
});

// --- 8. Hipoteca variable --------------------------------------------------
test('hipoteca-variable: revisión anual', async () => {
  const r = await ejecutar('hipoteca-variable');
  cerca(valor(r, 'cuota1'), ref('hip_cuota'));
  cerca(valor(r, 'pendiente'), ref('hip_pend'));
  cerca(valor(r, 'cuota2'), ref('hip_cuota2'));
  assert.ok(valor(r, 'variacion') < 0);
});

test('hipoteca-variable: revisión semestral', async () => {
  const r = await ejecutar('hipoteca-variable', { capital: '150000', anios: '20', euribor: '3,75', diferencial: '1', mesesRevision: '6', euriborRevision: '3,25' });
  cerca(valor(r, 'pendiente'), ref('hip6_pend'));
  cerca(valor(r, 'cuota2'), ref('hip6_cuota2'));
});

test('hipoteca-variable: TIN negativo se fija en 0 % (cuota = capital / meses)', async () => {
  const r = await ejecutar('hipoteca-variable', { euribor: '-0,60', diferencial: '0,50' });
  assert.equal(valor(r, 'tin1'), 0);
  cerca(valor(r, 'cuota1'), 200000 / 300); // definición: sin intereses
});

// --- Contraste con ejemplos de un manual externo de mercado de divisas ----
// (resultados del manual: 1,1065 y 1,1186; aquí se comparan con LibreOffice a 15 cifras)
test('fx-forward reproduce los ejemplos de manual (12 meses y 3 meses, Act/360)', async () => {
  const a = await ejecutar('fx-forward', { spot: '1,10', tipoEur: '1,2', tipoDivisa: '1,8', dias: '360' });
  cerca(valor(a, 'forward'), ref('fwd_libro_12m'));
  assert.equal(valor(a, 'forward').toFixed(4), '1.1065');
  const b = await ejecutar('fx-forward', { spot: '1,12', tipoEur: '1', tipoDivisa: '0,5', dias: '90' });
  cerca(valor(b, 'forward'), ref('fwd_libro_3m'));
  assert.equal(valor(b, 'forward').toFixed(4), '1.1186');
  assert.ok(valor(b, 'puntos') < 0); // el euro (tipo mayor) cotiza con descuento
});

// --- Fase 2: relleno con el tipo BCE y nuevas divisas del forward ----------
test('campos con rellenarCon apuntan a un campo de divisa existente', async () => {
  for (const id of ['fx-conversion-bce', 'fx-forward']) {
    const op = await cargarOperacion(id);
    const c = op.campos.filter((x) => x.rellenarCon);
    assert.equal(c.length, 1, id);
    assert.equal(c[0].rellenarCon.fuente, 'bce');
    assert.ok(op.campos.some((x) => x.id === c[0].rellenarCon.divisa && x.tipo === 'seleccion'), id);
  }
});

test('fx-forward: las 9 divisas del panel tienen base y la de AUD es Act/365', async () => {
  const op = await cargarOperacion('fx-forward');
  const pares = op.campos.find((c) => c.id === 'par').opciones.map((o) => o.valor);
  assert.deepEqual(pares, ['USD', 'GBP', 'JPY', 'CHF', 'CNY', 'AUD', 'CAD', 'HKD', 'NZD', 'OTRA']);
  const auto = await ejecutar('fx-forward', { par: 'AUD', spot: '1,65', tipoEur: '3', tipoDivisa: '4', dias: '180' });
  const forzado = await ejecutar('fx-forward', { par: 'AUD', spot: '1,65', tipoEur: '3', tipoDivisa: '4', dias: '180', baseDivisa: 'ACT/365' });
  assert.equal(valor(auto, 'forward'), valor(forzado, 'forward'));
  assert.ok(!auto.avisos.some((a) => a.includes('Act/360 supuesta')));
});

test('fx-forward: aviso ⚠️ solo en las bases sin verificar (CNY)', async () => {
  const datos = { spot: '7,8', tipoEur: '3', tipoDivisa: '2', dias: '90' };
  for (const par of ['CNY']) {
    assert.ok((await ejecutar('fx-forward', { ...datos, par })).avisos.some((a) => a.includes(`base`) && a.includes(par)), par);
  }
  for (const par of ['USD', 'AUD', 'CAD', 'HKD', 'NZD']) {
    assert.ok(!(await ejecutar('fx-forward', { ...datos, par })).avisos.some((a) => a.includes('⚠️')), par);
  }
});

// --- Fase 5: escenarios ----------------------------------------------------
test('escenario-tipo-cambio: EUR/USD −5 % = contravalores de LibreOffice; signo según cobro o pago', async () => {
  const c = await ejecutar('escenario-tipo-cambio');
  cerca(valor(c, 'actual'), ref('esc_fx_actual'));
  cerca(valor(c, 'escenario'), ref('esc_fx_menos5'));
  cerca(valor(c, 'impacto'), ref('esc_fx_menos5') - ref('esc_fx_actual'));
  const p = await ejecutar('escenario-tipo-cambio', { posicion: 'pago' });
  cerca(valor(p, 'impacto'), ref('esc_fx_actual') - ref('esc_fx_menos5'));
  assert.ok(c.tabla.filas.some((f) => Math.abs(f.movimiento + 0.05) < 1e-12));
  assert.ok(c.avisos.some((a) => a.includes('no una proyección')));
});

test('escenario-euribor: +100 pb = PAGO() de LibreOffice; tabla de choques y suelo del TIN', async () => {
  const r = await ejecutar('escenario-euribor');
  cerca(valor(r, 'cuota0'), ref('esc_eur_cuota'));
  cerca(valor(r, 'cuota1'), ref('esc_eur_mas100'));
  cerca(valor(r, 'diferencia'), ref('esc_eur_mas100') - ref('esc_eur_cuota'));
  assert.deepEqual(r.tabla.filas.map((f) => f.choque), [-200, -100, -50, 0, 50, 100, 200]);
  const suelo = await ejecutar('escenario-euribor', { euribor: '0,5', diferencial: '0,5', choque: '-200' });
  assert.equal(valor(suelo, 'tin1'), 0);
});

test('D-013: las variaciones de cuota e intereses se marcan como coste (color invertido)', async () => {
  for (const [id, campos] of [['hipoteca-variable', ['variacion', 'variacionAnual']], ['escenario-euribor', ['diferencia', 'diferenciaAnual', 'interesesExtra']]]) {
    const r = await ejecutar(id);
    for (const c of campos) assert.equal(r.resultados.find((x) => x.id === c).variacion, 'coste', `${id}.${c}`);
  }
  const css = (await import('node:fs')).readFileSync(new URL('../../web/css/base.css', import.meta.url), 'utf8');
  assert.match(css, /\.var-up\.var--coste\s*\{\s*color:\s*var\(--color-down\)/);
  assert.match(css, /\.var-down\.var--coste\s*\{\s*color:\s*var\(--color-up\)/);
});

test('D-013: el CSS de resultados no anula la inversión de color de los costes', async () => {
  const css = (await import('node:fs')).readFileSync(new URL('../../web/css/componentes.css', import.meta.url), 'utf8');
  assert.match(css, /\.res__valor\.var-up\.var--coste\s*\{\s*color:\s*var\(--color-down\)/);
  assert.match(css, /\.res__valor\.var-down\.var--coste\s*\{\s*color:\s*var\(--color-up\)/);
});

// --- Fase 7: empresas -------------------------------------------------------
test('analisis-estados-financieros: ratios = LibreOffice, semáforos y año anterior', async () => {
  const r = await ejecutar('analisis-estados-financieros');
  for (const [id, k] of [['ebitda', 'rat_ebitda'], ['margenEbitda', 'rat_margen_ebitda'], ['margenNeto', 'rat_margen_neto'], ['dfn', 'rat_dfn'],
    ['dfnEbitda', 'rat_dfn_ebitda'], ['autonomia', 'rat_autonomia'], ['fondoManiobra', 'rat_fm'], ['liquidez', 'rat_liquidez'],
    ['tesoreriaNeta', 'rat_tes_neta'], ['dscr', 'rat_dscr'], ['coberturaIntereses', 'rat_cobertura'], ['roe', 'rat_roe'], ['roa', 'rat_roa']]) {
    cerca(valor(r, id), ref(k));
  }
  assert.equal(r.resultados.find((x) => x.id === 'resumenDfnEbitda').estado.texto, 'cómodo');
  assert.equal(r.resultados.find((x) => x.id === 'resumenDscr').estado.texto, 'aceptable');
  assert.ok(!r.resultados.some((x) => x.id === 'crecimientoVentas'), 'sin año anterior no hay crecimiento');
  assert.ok(r.avisos.some((a) => a.includes('no criterios de ningún banco')));
  // Año anterior: mismas cifras salvo ventas 1.850.000
  const ant = { conAnterior: 'si' };
  const op = (await import('../operaciones/analisis-estados-financieros.js')).default;
  for (const c of op.campos.filter((x) => x.grupo === 'Año actual')) ant[`${c.id}Ant`] = c.defecto;
  ant.ventasAnt = '1.850.000';
  const c = await ejecutar('analisis-estados-financieros', ant);
  cerca(valor(c, 'crecimientoVentas'), ref('rat_crec_ventas'));
  cerca(c.resultados.find((x) => x.id === 'dfnEbitda').anterior, ref('rat_dfn_ebitda'));
});

test('analisis-estados-financieros: EBITDA ≤ 0, caja neta, divisiones por cero y año anterior incompleto', async () => {
  const neg = await ejecutar('analisis-estados-financieros', { ebit: '-70.000', amortizaciones: '70.000' });
  assert.equal(valor(neg, 'dfnEbitda'), 'no significativo');
  assert.ok(neg.avisos.some((a) => a.includes('EBITDA ≤ 0')));
  const caja = await ejecutar('analisis-estados-financieros', { caja: '900.000' });
  assert.equal(caja.resultados.find((x) => x.id === 'dfnEbitda').estado.texto, 'caja neta positiva');
  const cero = await ejecutar('analisis-estados-financieros', { pasivoCorriente: '0', servicioDeuda: '0', gastosFinancieros: '0', fondosPropios: '0' });
  for (const id of ['liquidez', 'dscr', 'coberturaIntereses']) assert.equal(valor(cero, id), 'no calculable');
  assert.equal(valor(cero, 'roe'), 'no significativo');
  assert.equal(cero.avisos.filter((a) => a.includes('división por cero')).length, 3);
  const op = (await import('../operaciones/analisis-estados-financieros.js')).default;
  const { valores } = leerCampos(op.campos, { ventas: '0' });
  assert.throws(() => op.calcular(valores), /Ventas.*mayor que 0/);
  const { valores: v2 } = leerCampos(op.campos, { conAnterior: 'si' });
  assert.throws(() => op.calcular(v2), /año anterior/);
});

test('circulante-nof: periodos con IVA, NOF y comparación con el fondo de maniobra = LibreOffice', async () => {
  const r = await ejecutar('circulante-nof', { conIva: 'si', tesoreriaOperativa: '20.000', otrosAcreedores: '30.000' });
  cerca(valor(r, 'pmc'), ref('circ_pmc_iva')); cerca(valor(r, 'pmp'), ref('circ_pmp_iva')); cerca(valor(r, 'pma'), ref('circ_pma'));
  cerca(valor(r, 'cicloCaja'), ref('circ_ciclo_caja_iva')); cerca(valor(r, 'nof'), ref('circ_nof'));
  cerca(valor(r, 'diferencia'), 300000 - ref('circ_nof'));
  assert.match(r.resultados.find((x) => x.id === 'diferencia').estado.texto, /déficit/);
  const sin = await ejecutar('circulante-nof', { fondoManiobra: '500.000' });
  cerca(valor(sin, 'pmc'), ref('circ_pmc')); cerca(valor(sin, 'cicloMaduracion'), ref('circ_ciclo_mad'));
  assert.match(sin.resultados.find((x) => x.id === 'diferencia').estado.texto, /exceso/);
  assert.ok(r.resultados.find((x) => x.id === 'pmc').etiqueta.includes('PMR'), 'menciona el alias PMR');
});

test('poliza-credito: coste total y coste efectivo = LibreOffice; validaciones', async () => {
  const r = await ejecutar('poliza-credito');
  cerca(valor(r, 'intereses'), ref('pol_int')); cerca(valor(r, 'comisionNoDisponibilidad'), ref('pol_nodisp'));
  cerca(valor(r, 'costeTotal'), ref('pol_total')); cerca(valor(r, 'costeEfectivo'), ref('pol_tae'), 1e-9);
  const q = await ejecutar('poliza-credito', { saldoMedio: '150.000', tipo: '6', periodicidad: '12', base: 'ACT/365', estudio: '0',
    noDisponibilidad: '0,15', conExcedido: 'si', saldoExcedido: '10.000', tipoExcedido: '12' });
  cerca(valor(q, 'costeTotal'), ref('pol2_total')); cerca(valor(q, 'costeEfectivo'), ref('pol2_tae'), 1e-9);
  const op = (await import('../operaciones/poliza-credito.js')).default;
  assert.throws(() => op.calcular(leerCampos(op.campos, { saldoMedio: '250.000' }).valores), /límite/);
  assert.throws(() => op.calcular(leerCampos(op.campos, { meses: '5' }).valores), /múltiplo de 3/);
});

test('prestamo-amortizacion: comisiones, coste total y TAE con comisiones = LibreOffice', async () => {
  const r = await ejecutar('prestamo-amortizacion', { carencia: '0' });
  cerca(valor(r, 'taeComisiones'), ref('pre_com_tae'), 1e-9);
  cerca(valor(r, 'costeTotal'), ref('pre_com_total'));
  assert.ok(r.avisos.some((a) => a.includes('Circular 5/2012') && a.includes('meses normalizados')), 'explica los periodos iguales con la norma');
  const sin = await ejecutar('prestamo-amortizacion', { apertura: '0', estudio: '0', gastos: '0' });
  assert.ok(!sin.resultados.some((x) => x.id === 'taeComisiones'));
});

test('factoring: anticipo, efectivo y coste efectivo = LibreOffice; avisos de recurso', async () => {
  const r = await ejecutar('factoring');
  cerca(valor(r, 'intereses'), ref('fac_int')); cerca(valor(r, 'efectivo'), ref('fac_efe')); cerca(valor(r, 'costeEfectivo'), ref('fac_tae'));
  assert.ok(r.avisos[0].startsWith('Con recurso'));
  assert.ok((await ejecutar('factoring', { modalidad: 'sin' })).avisos[0].startsWith('Sin recurso'));
  const op = (await import('../operaciones/factoring.js')).default;
  assert.throws(() => op.calcular(leerCampos(op.campos, { anticipo: '120' }).valores), /anticipo/);
});

test('confirming (cliente pagador): aplazamiento y coste efectivo = LibreOffice; sin aplazamiento', async () => {
  const r = await ejecutar('confirming');
  cerca(valor(r, 'intereses'), ref('cnf_int')); cerca(valor(r, 'costeEfectivo'), ref('cnf_tae'));
  const sin = await ejecutar('confirming', { diasAplazamiento: '0' });
  assert.equal(valor(sin, 'costeTotal'), 50); // por definición: 50.000 × 0,10 %
  assert.ok(!sin.resultados.some((x) => x.id === 'costeEfectivo'));
});

test('avales: coste total y % anual = LibreOffice; mínimo por periodo y plazo parcial', async () => {
  const r = await ejecutar('avales');
  cerca(valor(r, 'costeTotal'), ref('ava_total')); cerca(valor(r, 'costeAnual'), ref('ava_anual'));
  const b = await ejecutar('avales', { importe: '10.000', dias: '200' });
  cerca(valor(b, 'costeTotal'), ref('ava2_total')); cerca(valor(b, 'costeAnual'), ref('ava2_anual'));
  assert.ok(b.avisos.includes('Se aplica el mínimo por periodo.'));
});

test('D-013 (fase 7): los sobrecostes de las operaciones de coste se marcan como coste', async () => {
  for (const id of ['poliza-credito', 'factoring', 'confirming', 'avales', 'prestamo-amortizacion']) {
    const r = await ejecutar(id);
    const s = r.resultados.find((x) => x.id === 'sobrecoste');
    assert.ok(s, `${id}: falta el sobrecoste`);
    assert.equal(s.variacion, 'coste', `${id}: sobrecoste sin variacion 'coste'`);
  }
});

test('fase 7: las operaciones nuevas son de la categoría empresas y avisan de lo pendiente de verificar', async () => {
  for (const id of ['analisis-estados-financieros', 'circulante-nof', 'poliza-credito', 'factoring', 'confirming', 'avales']) {
    const op = await cargarOperacion(id);
    assert.equal(op.categoria, 'empresas');
    assert.ok(op.tituloIngles, `${id}: falta el término inglés`);
  }
});

// --- Fase 8 -----------------------------------------------------------------
test('bono-precio-rentabilidad: precio, TIR y escenario +100 pb = LibreOffice', async () => {
  const r = await ejecutar('bono-precio-rentabilidad');
  cerca(valor(r, 'precio'), ref('bono_precio_anual'));
  cerca(valor(r, 'precioEscenario'), ref('bono_precio_100pb'));
  assert.ok(valor(r, 'variacionPrecio') < 0, 'si sube la rentabilidad, baja el precio');
  const t = await ejecutar('bono-precio-rentabilidad', { sentido: 'precio->tir' });
  cerca(valor(t, 'tir'), ref('bono_tir_9584'), 1e-9);
  const s = await ejecutar('bono-precio-rentabilidad', { frecuencia: '2', cupon: '4', anios: '5', tir: '4,6' });
  cerca(valor(s, 'precio'), ref('bono_precio_sem'));
});

test('rentabilidad-indice: precio y total return aproximado = LibreOffice', async () => {
  const r = await ejecutar('rentabilidad-indice');
  cerca(valor(r, 'acumulada'), ref('ind_acum')); cerca(valor(r, 'anualizada'), ref('ind_anual'));
  cerca(valor(r, 'totalAcumulada'), ref('ind_total'));
  assert.equal((await cargarOperacion('rentabilidad-indice')).categoria, 'bolsa-inversion');
});

// --- Ajuste D-042: análisis de estados financieros ampliado ---------------------------
test('analisis-estados-financieros: ratios nuevos = LibreOffice, rango y comentario en todos', async () => {
  const r = await ejecutar('analisis-estados-financieros');
  cerca(valor(r, 'tesoreria'), ref('rat_tesoreria')); cerca(valor(r, 'endeudamiento'), ref('rat_endeudamiento'));
  cerca(valor(r, 'solvencia'), ref('rat_solvencia')); cerca(valor(r, 'deudaEbitda'), ref('rat_deuda_ebitda'));
  for (const id of ['liquidez', 'tesoreria', 'endeudamiento', 'solvencia', 'deudaEbitda', 'roa', 'roe', 'margenNeto', 'margenEbitda', 'dfnEbitda',
    'autonomia', 'fondoManiobra', 'tesoreriaNeta', 'dscr', 'coberturaIntereses', 'ebitda']) {
    const x = r.resultados.find((y) => y.id === id);
    assert.ok(x.rango, `${id}: falta el rango recomendado`);
    assert.ok(x.estado?.texto, `${id}: falta la valoración`);
    assert.ok(x.comentario, `${id}: falta el comentario`);
  }
  assert.equal(r.resultados.find((x) => x.id === 'liquidez').estado.nivel, 'vigilancia'); // 1,43 < 1,5
  assert.equal(r.resultados.find((x) => x.id === 'endeudamiento').estado.nivel, 'vigilancia'); // 1,67 > 1,5
  assert.ok(!r.resultados.some((x) => x.anterior !== undefined), 'sin año anterior no hay comparación');
});

test('analisis-estados-financieros: comparación entre años con evolución y comentario', async () => {
  const op = (await import('../operaciones/analisis-estados-financieros.js')).default;
  const t = { conAnterior: 'si' };
  for (const c of op.campos.filter((x) => x.grupo === 'Año actual')) t[`${c.id}Ant`] = c.defecto;
  Object.assign(t, { ventasAnt: '1.850.000', fondosPropiosAnt: '800.000', caja: '200.000' });
  const r = await ejecutar('analisis-estados-financieros', t);
  const liq = r.resultados.find((x) => x.id === 'liquidez');
  assert.equal(liq.anterior, liq.valor); // mismos AC y PC
  const tes = r.resultados.find((x) => x.id === 'tesoreria');
  cerca(tes.evolucion.valor, (200000 + 30000) / 700000 - ref('rat_tesoreria'));
  assert.match(tes.comentario, /^Mejora: de 0,21x a 0,33x\./);
  const end = r.resultados.find((x) => x.id === 'endeudamiento');
  assert.equal(end.evolucion.variacion, 'coste'); // subir el endeudamiento es desfavorable
  assert.match(end.comentario, /^Mejora/); // de 2,00x (PN 800.000) a 1,67x
  // Margen neto: mismo beneficio con menos ventas el año anterior (100.000 / 1.850.000 = 5,41 %) → empeora.
  assert.match(r.resultados.find((x) => x.id === 'margenNeto').comentario, /^Empeora: de 5,41\s%\sa\s5,00\s%\./);
  assert.match(r.resultados.find((x) => x.id === 'dscr').comentario, /^Sin cambios: de 1,30x a 1,30x\./);
  cerca(valor(r, 'crecimientoVentas'), ref('rat_crec_ventas'));
  assert.equal(r.informe.columnas.length, 6);
  assert.match(r.informe.resumen.join(' '), /Respecto al año anterior mejoran \d+ ratios y empeoran \d+\./);
});

test('analisis-estados-financieros: informe con resumen, conclusión, bloques y aviso', async () => {
  const r = await ejecutar('analisis-estados-financieros');
  const inf = r.informe;
  assert.match(inf.resumen[0], /^Valoración global: \d+ de \d+ ratios dentro del rango recomendado/);
  assert.ok(['Situación financiera sólida en conjunto según estos ratios.', 'Situación financiera aceptable, con puntos que conviene vigilar.']
    .includes(inf.conclusion) || inf.conclusion.startsWith('Situación financiera tensionada'));
  assert.deepEqual(inf.bloques.map((b) => b.titulo), ['Análisis financiero', 'Solvencia y endeudamiento', 'Liquidez', 'Riesgo de crédito', 'Rentabilidad']);
  assert.ok(inf.bloques.every((b) => b.filas.every((f) => f.length === inf.columnas.length)));
  assert.match(inf.aviso, /no son criterios de ningún banco/);
  const mala = await ejecutar('analisis-estados-financieros', { ebit: '-100.000', flujoServicioDeuda: '50.000', activoCorriente: '500.000' });
  assert.match(mala.informe.conclusion, /tensionada/);
  const { informeAMarkdown } = await import('../../web/js/lib/informe.js');
  const md = informeAMarkdown(inf);
  assert.match(md, /^# Informe de análisis de estados financieros/);
  assert.match(md, /\| Ratio \| Valor \| Rango recomendado \| Valoración \|/);
  assert.match(md, /Liquidez \(current ratio\) = AC \/ PC \| 1,43x \| 1,5 – 2,0 \| en zona de vigilancia/);
});

// --- Tipos de interés (D-044) ------------------------------------------------
test('saldos-medios: ejemplo por defecto (fechas valor), liquidación al céntimo y tabla de tramos', async () => {
  const r = await ejecutar('saldos-medios');
  cerca(valor(r, 'saldoMedio'), ref('sm_medio'));
  assert.equal(valor(r, 'dias'), ref('sm_dias'));
  cerca(valor(r, 'numerosAcreedores'), ref('sm_num_acr'));
  cerca(valor(r, 'numerosDeudores'), ref('sm_num_deu'));
  assert.equal(valor(r, 'interesesAcreedores'), ref('sm_liq_brutos'));
  assert.equal(valor(r, 'retencion'), -ref('sm_liq_ret'));
  assert.equal(valor(r, 'interesesDeudores'), -ref('sm_liq_deu'));
  cerca(valor(r, 'liquidacion'), ref('sm_liq_neta'));
  assert.equal(valor(r, 'diasDescubierto'), 19);
  assert.deepEqual(r.tabla.filas.map((f) => [f.desde, f.hasta, f.dias]), [
    ['01/01/2026', '14/01/2026', 14], ['15/01/2026', '09/02/2026', 26], ['10/02/2026', '28/02/2026', 19], ['01/03/2026', '31/03/2026', 31]]);
  assert.ok(r.avisos.some((a) => /descubierto/.test(a)));
});
test('saldos-medios: por saldos da lo mismo que por movimientos', async () => {
  const s = await ejecutar('saldos-medios', { entrada: 'saldos' });
  cerca(valor(s, 'saldoMedio'), ref('sm_medio'));
  cerca(valor(s, 'liquidacion'), ref('sm_liq_neta'));
  // Un saldo diario repetido (mismo saldo varios días) no cambia nada; el último del día manda.
  const d = await ejecutar('saldos-medios', { entrada: 'saldos', saldos: '15/01/2026; 1\n15/01/2026; 8.000\n16/01/2026; 8.000\n10/02/2026; -1.000\n01/03/2026; 3.000' });
  cerca(valor(d, 'saldoMedio'), ref('sm_medio'));
});
test('saldos-medios: datos anteriores forman la apertura y los posteriores se ignoran', async () => {
  // Mismo caso con un abono previo de 1.000 (saldo antes del primer dato 4.000) y un cargo posterior.
  const r = await ejecutar('saldos-medios', { saldoInicial: '4.000', movimientos: `20/12/2025; 1.000\n15/01/2026; 3.000\n10/02/2026; -9.000\n01/03/2026; 4.000\n05/04/2026; -500` });
  cerca(valor(r, 'saldoMedio'), ref('sm_medio'));
  assert.equal(valor(r, 'saldoApertura'), 5000);
  assert.ok(r.avisos.some((a) => /anteriores al 01\/01\/2026/.test(a)));
  assert.ok(r.avisos.some((a) => /posteriores al 31\/03\/2026/.test(a)));
  // Movimientos en el mismo día en cualquier orden: el resultado no cambia.
  const o = await ejecutar('saldos-medios', { movimientos: '01/03/2026; 4.000\n10/02/2026; -9.000\n15/01/2026; 3.000' });
  cerca(valor(o, 'saldoMedio'), ref('sm_medio'));
});
test('saldos-medios: líneas no válidas dan un error legible', async () => {
  const op = await cargarOperacion('saldos-medios');
  const calc = (mov) => op.calcular(leerCampos(op.campos, { movimientos: mov }).valores);
  assert.throws(() => calc('32/01/2026; 100'), /Línea 1: fecha no válida/);
  assert.throws(() => calc('# comentario\n15/01/2026; abc'), /Línea 2: importe no válido/);
  assert.equal(valor(calc(''), 'saldoMedio'), 5000);
});
test('capitalizacion: simple, compuesta y continua', async () => {
  const r = await ejecutar('capitalizacion');
  cerca(valor(r, 'compuesto'), ref('cap_anual'));
  cerca(valor(r, 'simple'), ref('cap_simple'));
  cerca(valor(r, 'continuo'), ref('cap_continua'));
  cerca(valor(await ejecutar('capitalizacion', { periodicidad: '12' }), 'compuesto'), ref('cap_mensual'));
  assert.equal(r.tabla.filas.length, 5);
});
test('deposito-plazo: al vencimiento y con liquidación mensual', async () => {
  const r = await ejecutar('deposito-plazo');
  cerca(valor(r, 'brutos'), ref('dep_int'));
  cerca(valor(r, 'netos'), ref('dep_neto'));
  cerca(valor(r, 'tae'), ref('dep_tae'));
  const p = await ejecutar('deposito-plazo', { modalidad: 'periodico' });
  cerca(valor(p, 'porPeriodo'), ref('dep_mes_int'));
  cerca(valor(p, 'tae'), F_EFFECT(0.025, 12));
});
const F_EFFECT = (r, m) => (1 + r / m) ** m - 1; // definición de EFFECT (P-003, ya contrastado con LibreOffice)
test('equivalencia-tipos: base, descuento, interés y nominal → efectivo', async () => {
  cerca(valor(await ejecutar('equivalencia-tipos'), 'equivalente'), ref('eq_base'));
  cerca(valor(await ejecutar('equivalencia-tipos', { conversion: 'descuento', tipo: '4' }), 'equivalente'), ref('eq_dto_int'));
  cerca(valor(await ejecutar('equivalencia-tipos', { conversion: 'interes', tipo: '4' }), 'equivalente'), ref('eq_int_dto'));
  cerca(valor(await ejecutar('equivalencia-tipos', { conversion: 'efectivo', tipo: '6' }), 'equivalente'), ref('tae_6_12'));
});
test('forward-tipos: forward 3x6 y liquidación del FRA', async () => {
  const r = await ejecutar('forward-tipos');
  cerca(valor(r, 'forward'), ref('fwd_3x6'));
  cerca(valor(r, 'liquidacion'), ref('fra_liq'));
  assert.ok(!(await ejecutar('forward-tipos', { conFra: 'no' })).resultados.some((x) => x.id === 'liquidacion'));
});
test('intereses-demora: interés legal y demora comercial (BCE + 8 pp)', async () => {
  const r = await ejecutar('intereses-demora');
  assert.equal(valor(r, 'dias'), ref('dem_dias'));
  cerca(valor(r, 'intereses'), ref('dem_legal'));
  cerca(valor(await ejecutar('intereses-demora', { regimen: 'comercial' }), 'intereses'), ref('dem_comercial'));
  const op = await cargarOperacion('intereses-demora');
  assert.throws(() => op.calcular(leerCampos(op.campos, { pago: '01/10/2026' }).valores), /posterior/);
});
test('tipo-real: Fisher exacto', async () => {
  const r = await ejecutar('tipo-real');
  cerca(valor(r, 'real'), ref('real_exacto'));
  cerca(valor(r, 'realFinal'), 10000 * (1 + ref('real_exacto')) ** 5);
});
test('forward-tipos: diferencia con el plazo largo en pb', async () => {
  cerca(valor(await ejecutar('forward-tipos'), 'primaPb'), (ref('fwd_3x6') - 0.022) * 10000, 1e-9);
});
test('saldos-medios: casillas para aplicar o no cada tipo y la retención', async () => {
  const sinRet = await ejecutar('saldos-medios', { conRetencion: 'no' });
  assert.equal(valor(sinRet, 'interesesAcreedores'), ref('sm_liq_brutos'));
  assert.ok(!sinRet.resultados.some((x) => x.id === 'retencion'));
  cerca(valor(sinRet, 'liquidacion'), ref('sm_liq_brutos') - ref('sm_liq_deu'));
  const soloAcr = await ejecutar('saldos-medios', { conDeudor: 'no' });
  assert.ok(!soloAcr.resultados.some((x) => x.id === 'interesesDeudores'));
  cerca(valor(soloAcr, 'liquidacion'), ref('sm_liq_brutos') - ref('sm_liq_ret'));
  const soloDeu = await ejecutar('saldos-medios', { conAcreedor: 'no' });
  assert.ok(!soloDeu.resultados.some((x) => ['interesesAcreedores', 'retencion'].includes(x.id)));
  cerca(valor(soloDeu, 'liquidacion'), -ref('sm_liq_deu'));
  const nada = await ejecutar('saldos-medios', { conAcreedor: 'no', conDeudor: 'no' });
  cerca(valor(nada, 'saldoMedio'), ref('sm_medio'));
  assert.ok(!nada.resultados.some((x) => x.id === 'liquidacion'));
  assert.ok(nada.avisos.some((a) => /ningún tipo/.test(a)));
  assert.ok(!nada.avisos.some((a) => /comisión de descubierto/.test(a)));
});

// --- Coberturas por tramo (D-052) ----------------------------------------------
test('coberturas-tramos: ejemplo por defecto (5 tramos), totales y semáforo', async () => {
  const r = await ejecutar('coberturas-tramos');
  cerca(valor(r, 't1_cobertura'), ref('cob_t1_cob'));
  cerca(valor(r, 't1_adicional'), ref('cob_t1_adic'));
  cerca(valor(r, 't2_estresada'), ref('cob_t2_e'));
  cerca(valor(r, 't2_colchon'), ref('cob_t2_colchon'));
  cerca(valor(r, 't2_cobertura'), ref('cob_t2_cob'));
  cerca(valor(r, 't4_cobertura'), ref('cob_t4_cob'));
  cerca(valor(r, 't4_adicional'), ref('cob_t4_adic'));
  cerca(valor(r, 't5_admisible'), ref('cob_t5_adm'));
  const exp = 500000 + ref('cob_t2_e') + 200000 + ref('cob_t4_e') + 100000;
  cerca(valor(r, 'exposicionTotal'), exp);
  cerca(valor(r, 'coberturaTotal'), (420000 + 100000 + 100000 + ref('cob_t4_cob') * ref('cob_t4_e') + ref('cob_t5_adm')) / exp);
  assert.equal(r.resultados.find((x) => x.id === 't1_cobertura').estado.nivel, 'vigilancia'); // 84 % ≥ 80 % del objetivo
  assert.equal(r.resultados.find((x) => x.id === 't2_cobertura').estado.nivel, 'alto');
  assert.equal(r.tabla.filas.length, 5);
});
test('coberturas-tramos: objetivo, recortes, 95 %, garantía que no computa y errores', async () => {
  const r = await ejecutar('coberturas-tramos', { tramos: 'A; 100.000; EUR; 12; inmueble; 200.000; EUR\nB; 50.000; EUR; 12; personal; 80.000', objetivo: '60' });
  assert.equal(valor(r, 't1_cobertura'), 1.4);
  assert.equal(r.resultados.find((x) => x.id === 't1_cobertura').estado.nivel, 'ok');
  assert.equal(valor(r, 't2_cobertura'), 0);
  assert.match(valor(r, 't2_adicional'), /no computa/);
  const r95 = await ejecutar('coberturas-tramos', { tramos: 'X; 300.000; USD; 12; efectivo; 100.000; EUR', confianza: '95', cambios: 'USD; 1,085; 8' });
  cerca(valor(r95, 't1_estresada'), 300000 / 1.085 * Math.exp(1.6448536269514722 * 0.08));
  const plazoLargo = await ejecutar('coberturas-tramos', { tramos: 'X; 300.000; USD; 60; efectivo; 0; EUR', cambios: 'USD; 1,085; 8' });
  cerca(valor(plazoLargo, 't1_estresada'), ref('cob_t2_e')); // horizonte máximo 12 meses
  const op = await cargarOperacion('coberturas-tramos');
  const calc = (t) => op.calcular(leerCampos(op.campos, t).valores);
  assert.throws(() => calc({ tramos: 'X; 100; CHF; 12; efectivo; 0' }), /falta el tipo de cambio y la volatilidad de CHF/);
  assert.throws(() => calc({ tramos: 'X; 100; EUR; 12; oro; 10' }), /tipo de garantía no reconocido/);
  assert.throws(() => calc({ tramos: 'X; abc; EUR; 12; efectivo; 10' }), /importe no válido/);
});
