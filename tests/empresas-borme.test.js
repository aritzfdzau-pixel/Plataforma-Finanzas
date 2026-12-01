// D-054: actos inscritos del BORME (Sección Primera). Sumario y XML de ejemplo inventados con la
// misma estructura que la API de datos abiertos del BOE; sociedades y textos ficticios.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { itemsSeccionA, anunciosDeXml, cnaeDelTexto, actosDe, esSociedad, fusionarBorme, claveNombre, fechaIso, provinciaDelTitulo, compactar } from '../scripts/empresas-borme.js';
import { seccionDeDivision, leerProvincia, filtrarEmpresas } from '../web/js/lib/sectores.js';

const SUMARIO = { status: { code: '200' }, data: { sumario: { diario: [{ numero: '1', seccion: [
  { codigo: 'A', nombre: 'SECCIÓN PRIMERA', item: [
    { identificador: 'BORME-A-2026-1-02', titulo: 'ALBACETE', url_html: 'https://www.boe.es/diario_borme/txt.php?id=BORME-A-2026-1-02', url_xml: 'https://www.boe.es/diario_borme/xml.php?id=BORME-A-2026-1-02' },
    { identificador: 'BORME-A-2026-1-03', titulo: 'ALICANTE/ALACANT', url_html: 'https://www.boe.es/diario_borme/txt.php?id=BORME-A-2026-1-03', url_xml: 'https://www.boe.es/diario_borme/xml.php?id=BORME-A-2026-1-03' },
    { identificador: 'BORME-A-2026-1-99', titulo: 'FALSO', url_xml: 'https://ejemplo.invalid/x' },
  ] },
  { codigo: 'C', apartado: [{ item: [{ identificador: 'BORME-C-2026-1', titulo: 'OTRA SL' }] }] },
] }] } } };

const XML = `<?xml version="1.0" encoding="UTF-8"?><documento><texto>
  <p class="articulo">100 - PANADERIAS DEL LLANO SOCIEDAD LIMITADA.</p>
  <p class="parrafo">Constitución. Comienzo de operaciones: 1.11.26. Objeto social: Elaboración de pan. CNAE 1071. Domicilio: C/ INVENTADA 1 (ALBACETE). Capital: 3.000,00 Euros. Nombramientos. Adm. Unico: APELLIDO INVENTADO NOMBRE.  Datos registrales. S 8 , H AB 1, I/A 1 (20.11.26).</p>
  <p class="articulo">101 - TRANSPORTES RIO SECO S.L.</p>
  <p class="parrafo">Ceses/Dimisiones. Adm. Unico: OTRA PERSONA INVENTADA. Nombramientos. Adm. Unico: TERCERA PERSONA INVENTADA. Cambio de domicilio social. C/ FICTICIA 2.</p>
  <p class="articulo">102 - PEREZ INVENTADO JUAN.</p>
  <p class="parrafo">Nombramientos. Apoderado: ALGUIEN.</p>
  <p class="articulo">103 - ALFA &amp; OMEGA INGENIERIA, S.A.</p>
  <p class="parrafo">Extinción.</p>
</texto></documento>`;

test('itemsSeccionA: solo items de la Sección A con XML en www.boe.es', () => {
  const items = itemsSeccionA(SUMARIO);
  assert.deepEqual(items.map((i) => [i.id, i.provincia]), [['BORME-A-2026-1-02', 'ALBACETE'], ['BORME-A-2026-1-03', 'ALICANTE/ALACANT']]);
  assert.deepEqual(itemsSeccionA({}), []);
  assert.equal(leerProvincia('ALICANTE/ALACANT')?.codigo, '03');
  for (const [t, c] of [['PALMAS (LAS)', '35'], ['CORUÑA (A)', '15'], ['RIOJA (LA)', '26'], ['BALEARS (ILLES)', '07'], ['MADRID', '28']]) {
    assert.equal(leerProvincia(provinciaDelTitulo(t))?.codigo, c, t);
  }
  for (const t of ['ARABA/ÁLAVA', 'ILLES BALEARS', 'A CORUÑA', 'GIPUZKOA', 'BIZKAIA', 'SANTA CRUZ DE TENERIFE', 'LAS PALMAS', 'CASTELLÓN/CASTELLÓ', 'VALENCIA/VALÈNCIA', 'CEUTA', 'MELILLA']) {
    assert.ok(leerProvincia(t), t);
  }
});

test('anunciosDeXml: solo sociedades; tipo de acto y CNAE; nunca nombres de personas', () => {
  const a = anunciosDeXml(XML, seccionDeDivision);
  assert.deepEqual(a.map((x) => x.nombre), ['PANADERIAS DEL LLANO SOCIEDAD LIMITADA', 'TRANSPORTES RIO SECO S.L', 'ALFA & OMEGA INGENIERIA, S.A']);
  assert.deepEqual(a[0], { nombre: 'PANADERIAS DEL LLANO SOCIEDAD LIMITADA', actos: ['constitucion', 'cargos'], seccion: 'C', division: '10' });
  assert.deepEqual(a[1].actos, ['domicilio', 'cargos']);
  assert.equal(a[1].seccion, null);
  assert.deepEqual(a[2].actos, ['extincion']);
  assert.ok(!JSON.stringify(a).includes('INVENTADA') && !JSON.stringify(a).includes('APELLIDO'));
});

test('cnaeDelTexto, actosDe y esSociedad', () => {
  assert.deepEqual(cnaeDelTexto('Objeto social: obras. C.N.A.E.: 43.21', seccionDeDivision), { seccion: 'F', division: '43' });
  assert.deepEqual(cnaeDelTexto('CNAE-2009 6201', seccionDeDivision), { seccion: 'J', division: '62' });
  assert.equal(cnaeDelTexto('Capital: 3.000 euros', seccionDeDivision), null);
  assert.equal(cnaeDelTexto('CNAE 0001', seccionDeDivision), null);
  assert.deepEqual(actosDe('Disolución. Voluntaria.'), ['disolucion']);
  assert.deepEqual(actosDe('Ampliación de capital. Suscrito: 1.000'), ['capital']);
  for (const n of ['EJEMPLO SL', 'EJEMPLO S.L.U.', 'EJEMPLO SA', 'EJEMPLO SOCIEDAD ANONIMA', 'EJEMPLO S.COOP.', 'EJEMPLO SOCIEDAD LIMITADA PROFESIONAL', 'EJEMPLO SL EN LIQUIDACION']) assert.ok(esSociedad(n), n);
  for (const n of ['PEREZ INVENTADO JUAN', 'SALAS GOMEZ', '']) assert.ok(!esSociedad(n), n);
});

test('fusionarBorme: une por nombre, conserva el acto más reciente, quita extinguidas y lo anterior a la ventana', () => {
  const anteriores = [
    { nombre: 'Panaderias del Llano Sociedad Limitada', provincia: '02', fecha: '2026-11-02', actos: ['constitucion'], seccion: 'C', division: '10', borme: 'x' },
    { nombre: 'VIEJA SL', provincia: '28', fecha: '2026-10-01', actos: ['cargos'], seccion: null, division: null },
  ];
  const nuevos = [
    { nombre: 'PANADERIAS DEL LLANO SOCIEDAD LIMITADA', provincia: '02', fecha: '2026-11-20', actos: ['domicilio'], seccion: null, division: null, borme: 'y' },
    { nombre: 'ALFA & OMEGA INGENIERIA, S.A', provincia: '03', fecha: '2026-11-20', actos: ['extincion'], seccion: null, division: null },
    { nombre: 'NUEVA SL', provincia: '03', fecha: '2026-11-21', actos: ['cargos'], seccion: null, division: null },
  ];
  const r = fusionarBorme(anteriores, nuevos, '2026-11-01');
  assert.equal(r.extinguidas, 1);
  assert.deepEqual(r.empresas.map((e) => e.nombre), ['NUEVA SL', 'PANADERIAS DEL LLANO SOCIEDAD LIMITADA']);
  const p = r.empresas[1];
  assert.deepEqual([p.fecha, p.borme, p.seccion, p.division, p.actos], ['2026-11-20', 'y', 'C', '10', ['constitucion', 'domicilio']]);
  assert.equal(claveNombre('Alfa & Omega, S.A.'), 'ALFA OMEGA S A');
  assert.equal(fechaIso('20261130'), '2026-11-30');
  assert.deepEqual(compactar({ nombre: 'NUEVA SL', seccion: null, actos: [], fecha: '2026-11-21' }), { nombre: 'NUEVA SL', fecha: '2026-11-21' });
});

test('filtrarEmpresas: filtro por acto y, sin facturación, las más recientes primero', () => {
  const e = [
    { nombre: 'B SL', fecha: '2026-11-02', actos: ['constitucion'] },
    { nombre: 'A SL', fecha: '2026-11-03', actos: ['cargos'] },
    { nombre: 'C SL', fecha: '2026-11-04', actos: ['constitucion', 'cargos'] },
  ];
  assert.deepEqual(filtrarEmpresas(e, {}).empresas.map((x) => x.nombre), ['C SL', 'A SL', 'B SL']);
  assert.deepEqual(filtrarEmpresas(e, { acto: 'constitucion' }).empresas.map((x) => x.nombre), ['C SL', 'B SL']);
});

test('anunciosDeXml: el texto escapado no deja marcado HTML en los nombres', () => {
  const xml = '<p class="articulo">1 - &lt;script&gt;MALA&lt;/script&gt; EJEMPLO SL.</p><p class="parrafo">Constitución.</p>';
  const [a] = anunciosDeXml(xml, seccionDeDivision);
  assert.equal(a.nombre, 'scriptMALA/script EJEMPLO SL');
});
