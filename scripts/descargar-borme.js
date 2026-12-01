// Descarga los actos inscritos del BORME (Sección Primera) y escribe datos/borme.json (D-054).
// Uso: node scripts/descargar-borme.js <salida.json> [url-del-último-publicado]
// Ventana móvil de tres semanas (DIAS_VENTANA): cada día solo se descargan los boletines que faltan (como mucho 12
// por publicación) y se une con lo publicado. Si el BOE falla, se reutiliza lo publicado.
// Nunca para la publicación.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { API_SUMARIO, DIAS_VENTANA, itemsSeccionA, anunciosDeXml, fusionarBorme, fechaIso, provinciaDelTitulo, compactar } from './empresas-borme.js';
import { seccionDeDivision, leerProvincia } from '../web/js/lib/sectores.js';
import { tocaDescargaDiaria } from './horario.js';

const [salida, respaldo] = process.argv.slice(2);
if (!salida) { console.error('Uso: node scripts/descargar-borme.js <salida.json> [url]'); process.exit(2); }
const CABECERAS = { 'User-Agent': 'terminal-financiero-estudio/1.0 (GitHub Actions; uso educativo)' };
const MAX_DIAS_POR_PUBLICACION = 12;
const pausa = (ms) => new Promise((r) => { setTimeout(r, ms); });

async function pedir(url, accept) {
  for (let intento = 1; intento <= 3; intento++) {
    try {
      const r = await fetch(url, { headers: { ...CABECERAS, Accept: accept }, signal: AbortSignal.timeout(60_000) });
      if (r.status === 404) return null; // día sin boletín (festivo o fin de semana)
      if (r.ok) return accept.includes('json') ? await r.json() : await r.text();
      if (r.status !== 429 && r.status < 500) throw new Error(`HTTP ${r.status}`);
    } catch (e) {
      if (intento === 3) throw e;
    }
    await pausa(intento * 5_000);
  }
  throw new Error(`sin respuesta: ${url}`);
}

let anterior = null;
if (respaldo) {
  try { const r = await fetch(respaldo, { signal: AbortSignal.timeout(30_000) }); if (r.ok) anterior = await r.json(); } catch { /* sin archivo anterior */ }
}

const ahora = new Date();
const dia = (k) => new Date(ahora.getTime() - k * 86400000).toISOString().slice(0, 10).replaceAll('-', '');
const desde = fechaIso(dia(DIAS_VENTANA - 1));
const revisados = new Set((anterior?.revisados ?? []).filter((f) => fechaIso(f) >= desde));
// Días que faltan, del más reciente al más antiguo. En la primera publicación a partir de las
// 08:00 (D-041) se revisan también hoy y ayer; el resto del día solo se completa la ventana.
const diaria = !anterior?.empresas || tocaDescargaDiaria(anterior.generado, ahora.toISOString());
const pendientes = [];
for (let k = 0; k < DIAS_VENTANA && pendientes.length < MAX_DIAS_POR_PUBLICACION; k++) {
  const f = dia(k);
  if (revisados.has(f) && !(diaria && k <= 1)) continue;
  pendientes.push(f);
}
if (!pendientes.length) {
  console.log(`BORME: se reutiliza la descarga diaria (${anterior.generado}).`);
  mkdirSync(dirname(salida), { recursive: true });
  writeFileSync(salida, JSON.stringify(anterior) + '\n');
  process.exit(0);
}

const nuevos = [];
const sinProvincia = new Set();
for (const f of pendientes) {
  try {
    const sumario = await pedir(`${API_SUMARIO}${f}`, 'application/json');
    if (!sumario) { if (f < dia(0)) revisados.add(f); continue; }
    const items = itemsSeccionA(sumario);
    let n = 0;
    for (const it of items) {
      const prov = leerProvincia(provinciaDelTitulo(it.provincia));
      if (!prov) { sinProvincia.add(it.provincia); continue; }
      const xml = await pedir(it.xml, 'application/xml');
      for (const a of anunciosDeXml(xml, seccionDeDivision)) {
        nuevos.push({ ...a, provincia: prov.codigo, fecha: fechaIso(f), borme: it.id });
        n++;
      }
      await pausa(300);
    }
    revisados.add(f);
    console.log(`OK     BORME ${f}: ${items.length} provincias, ${n} anuncios de sociedades`);
  } catch (e) {
    console.log(`::warning::BORME ${f}: ${e.message}`);
  }
}

const { empresas, extinguidas } = fusionarBorme(anterior?.empresas, nuevos, desde);
if (empresas.length < 100) {
  console.log(`::warning::BORME: solo ${empresas.length} sociedades. ${anterior ? 'Se reutiliza lo publicado.' : 'Se publica sin listado.'}`);
  if (anterior?.empresas) { mkdirSync(dirname(salida), { recursive: true }); writeFileSync(salida, JSON.stringify(anterior) + '\n'); }
} else {
  const resumen = {
    total: empresas.length, conSector: empresas.filter((e) => e.seccion).length,
    constituciones: empresas.filter((e) => e.actos.includes('constitucion')).length, extinguidas, provinciasNoReconocidas: [...sinProvincia],
  };
  const datos = {
    generado: diaria ? ahora.toISOString() : anterior.generado, fuente: 'BOE – BORME', url: 'https://www.boe.es/diario_borme/',
    desde, revisados: [...revisados].sort(), resumen, empresas: empresas.map(compactar),
  };
  const texto = JSON.stringify(datos);
  mkdirSync(dirname(salida), { recursive: true });
  writeFileSync(salida, texto + '\n');
  console.log(`BORME: ${JSON.stringify(resumen)}; ${(texto.length / 1e6).toFixed(1)} MB`);
}
