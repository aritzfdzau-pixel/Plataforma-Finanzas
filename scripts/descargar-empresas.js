// Descarga el listado de empresas españolas de Wikidata y escribe datos/empresas.json (D-053).
// Uso: node scripts/descargar-empresas.js <salida.json> [url-del-último-publicado]
// Una descarga al día, en la primera publicación a partir de las 08:00 de Madrid (D-041); el resto
// del día, y si Wikidata falla, se reutiliza lo publicado. Nunca para la publicación.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { ENDPOINT_WIKIDATA, CONSULTAS, consultaDetalles, construirEmpresas } from './empresas-wikidata.js';
import { tocaDescargaDiaria } from './horario.js';
import { seccionDeDivision } from '../web/js/lib/sectores.js';

const [salida, respaldo] = process.argv.slice(2);
if (!salida) { console.error('Uso: node scripts/descargar-empresas.js <salida.json> [url]'); process.exit(2); }
const CABECERAS = { Accept: 'application/sparql-results+json', 'User-Agent': 'terminal-financiero-estudio/1.0 (GitHub Actions; uso educativo)' };
const pausa = (ms) => new Promise((r) => { setTimeout(r, ms); });

/** Consulta SPARQL con reintentos (429 y 5xx: Wikidata limita la frecuencia). */
async function sparql(q, nombre) {
  for (let intento = 1; intento <= 4; intento++) {
    try {
      const r = await fetch(ENDPOINT_WIKIDATA, {
        method: 'POST', headers: { ...CABECERAS, 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ query: q }), signal: AbortSignal.timeout(120_000),
      });
      const texto = await r.text();
      if (r.ok) {
        // Si la consulta agota el tiempo, Wikidata puede responder 200 con un error en texto.
        try { return JSON.parse(texto).results.bindings; } catch { throw new Error(`respuesta no válida (${texto.slice(0, 80).replace(/\s+/g, ' ')})`); }
      }
      if (r.status !== 429 && r.status < 500) throw new Error(`HTTP ${r.status}`);
      console.log(`::warning::${nombre}: HTTP ${r.status}, intento ${intento}`);
    } catch (e) {
      if (intento === 4) throw e;
      console.log(`::warning::${nombre}: ${e.message}, intento ${intento}`);
    }
    await pausa(intento * 20_000);
  }
  throw new Error(`${nombre}: sin respuesta tras 4 intentos`);
}

const ahora = new Date().toISOString();
let anterior = null;
if (respaldo) {
  try { const r = await fetch(respaldo, { signal: AbortSignal.timeout(30_000) }); if (r.ok) anterior = await r.json(); } catch { /* sin archivo anterior */ }
}

let datos = anterior;
if (anterior?.empresas && !tocaDescargaDiaria(anterior.generado, ahora)) {
  console.log(`Empresas: se reutiliza la descarga diaria (${anterior.generado}).`);
} else {
  try {
    const r = {};
    for (const [k, q] of Object.entries(CONSULTAS)) {
      r[k] = await sparql(q, k);
      console.log(`OK     ${k}: ${r[k].length} filas`);
      await pausa(5_000);
    }
    const ids = [...new Set([...r.sectores, ...r.facturacion, ...r.empleados].map((b) => /Q\d+$/.exec(b.e.value)?.[0]).filter(Boolean))];
    r.detalles = [];
    for (let k = 0; k < ids.length; k += 250) {
      r.detalles.push(...await sparql(consultaDetalles(ids.slice(k, k + 250)), `detalles ${k}`));
      await pausa(2_000);
    }
    console.log(`OK     detalles: ${ids.length} empresas`);
    const { empresas, resumen } = construirEmpresas(r, seccionDeDivision);
    if (empresas.length < 100) throw new Error(`Solo ${empresas.length} empresas: se mantiene el listado anterior`);
    datos = { generado: ahora, fuente: 'Wikidata (CC0)', url: 'https://www.wikidata.org', resumen, empresas };
    console.log(`Empresas: ${JSON.stringify(resumen)}`);
  } catch (e) {
    console.log(`::warning::Empresas (Wikidata): ${e.message}. ${anterior ? 'Se reutiliza el listado publicado.' : 'Se publica sin listado.'}`);
  }
}

if (datos?.empresas) {
  mkdirSync(dirname(salida), { recursive: true });
  writeFileSync(salida, JSON.stringify(datos) + '\n');
}
