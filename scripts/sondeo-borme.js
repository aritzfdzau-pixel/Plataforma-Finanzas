// Sondeo temporal (D-054): formato del BORME en la API de datos abiertos del BOE. Se borra tras verificar.
const CAB = { 'User-Agent': 'terminal-financiero-estudio/1.0 (GitHub Actions)' };
async function ver(nombre, url, accept, n = 2500) {
  try {
    const r = await fetch(url, { headers: { ...CAB, Accept: accept }, signal: AbortSignal.timeout(60_000) });
    const t = await r.text();
    console.log(`== ${nombre}: HTTP ${r.status} ${r.headers.get('content-type')} (${t.length} bytes) ${url}`);
    console.log(t.slice(0, n));
    return t;
  } catch (e) { console.log(`== ${nombre}: ERROR ${e.message}`); return ''; }
}
const hoy = new Date();
let sumario = '';
let fecha = '';
for (let k = 1; k <= 7 && !sumario.includes('BORME-A'); k++) {
  const d = new Date(hoy.getTime() - k * 86400000);
  fecha = d.toISOString().slice(0, 10).replaceAll('-', '');
  sumario = await ver(`sumario JSON ${fecha}`, `https://www.boe.es/datosabiertos/api/borme/sumario/${fecha}`, 'application/json', 300);
}
// Estructura: primeros items de la sección A y de la C, con todas sus URL.
try {
  const j = JSON.parse(sumario);
  const texto = JSON.stringify(j);
  const iA = texto.indexOf('BORME-A');
  console.log('--- fragmento sección A ---\n', texto.slice(Math.max(0, iA - 600), iA + 1800));
  const iC = texto.indexOf('BORME-C');
  console.log('--- fragmento sección C ---\n', texto.slice(Math.max(0, iC - 400), iC + 1200));
  const urls = [...new Set(texto.match(/https?:\/\/[^"\\]+/g) ?? [])];
  console.log('--- tipos de URL ---', [...new Set(urls.map((u) => u.replace(/\d+/g, 'N')))].slice(0, 20));
  const xmlA = urls.find((u) => /BORME-A/.test(u) && /xml/i.test(u));
  const pdfA = urls.find((u) => /BORME-A/.test(u) && /pdf/i.test(u));
  const htmlC = urls.find((u) => /BORME-C/.test(u) && /(html|txt)/i.test(u));
  const xmlC = urls.find((u) => /BORME-C/.test(u) && /xml/i.test(u));
  if (xmlA) await ver('XML de un item de la sección A', xmlA, 'application/xml', 3000);
  if (pdfA) { const r = await fetch(pdfA, { headers: CAB }); const b = Buffer.from(await r.arrayBuffer()); console.log(`== PDF sección A: HTTP ${r.status} ${b.length} bytes; filtros: ${[...new Set((b.toString('latin1').match(/\/Filter\s*\/\w+/g) ?? []))].join(', ')}; fuentes: ${[...new Set((b.toString('latin1').match(/\/BaseFont\s*\/[\w+-]+/g) ?? []))].slice(0, 6).join(', ')}`); }
  if (xmlC) await ver('XML de un anuncio de la sección C', xmlC, 'application/xml', 2500);
  if (htmlC) await ver('HTML de un anuncio de la sección C', htmlC, 'text/html', 1500);
} catch (e) { console.log(`Sumario no JSON: ${e.message}`); await ver(`sumario XML ${fecha}`, `https://www.boe.es/datosabiertos/api/borme/sumario/${fecha}`, 'application/xml', 4000); }
