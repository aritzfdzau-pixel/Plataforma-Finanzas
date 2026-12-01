// Sondeo temporal (D-053): qué ofrece Wikidata para empresas españolas. Se borra tras verificar.
const URL_SPARQL = 'https://query.wikidata.org/sparql';
async function consulta(nombre, q) {
  const t0 = Date.now();
  try {
    const r = await fetch(`${URL_SPARQL}?query=${encodeURIComponent(q)}`, {
      headers: { Accept: 'application/sparql-results+json', 'User-Agent': 'terminal-financiero-estudio/1.0 (GitHub Actions)' },
      signal: AbortSignal.timeout(90_000),
    });
    const texto = await r.text();
    console.log(`== ${nombre}: HTTP ${r.status} en ${Date.now() - t0} ms`);
    try {
      const j = JSON.parse(texto);
      for (const b of j.results.bindings.slice(0, 30)) console.log('  ', JSON.stringify(Object.fromEntries(Object.entries(b).map(([k, v]) => [k, v.value]))));
      console.log(`   filas: ${j.results.bindings.length}`);
    } catch { console.log('  ', texto.slice(0, 400)); }
  } catch (e) { console.log(`== ${nombre}: ERROR ${e.message}`); }
}
const EMPRESA_ES = '?e wdt:P31/wdt:P279* wd:Q4830453; wdt:P17 wd:Q29.';
await consulta('propiedades NACE/CNAE/NIF', `SELECT ?p ?l WHERE { ?p a wikibase:Property; rdfs:label ?l. FILTER(LANG(?l)="en") FILTER(REGEX(LCASE(?l), "nace|cnae|nif|spanish company|tax identification")) }`);
await consulta('conteos', `SELECT (COUNT(DISTINCT ?e) AS ?n) (COUNT(DISTINCT ?web) AS ?conWeb) (COUNT(DISTINCT ?rev) AS ?conRev) (COUNT(DISTINCT ?emp) AS ?conEmp) (COUNT(DISTINCT ?ind) AS ?conInd) WHERE { ${EMPRESA_ES}
  OPTIONAL { ?e wdt:P856 ?w. BIND(?e AS ?web) } OPTIONAL { ?e wdt:P2139 ?r. BIND(?e AS ?rev) } OPTIONAL { ?e wdt:P1128 ?m. BIND(?e AS ?emp) } OPTIONAL { ?e wdt:P452 ?i. BIND(?e AS ?ind) } }`);
await consulta('con provincia (sede → provincia de España)', `SELECT (COUNT(DISTINCT ?e) AS ?n) WHERE { ${EMPRESA_ES} ?e wdt:P159 ?sede. ?sede wdt:P131* ?prov. ?prov wdt:P31 wd:Q162620. }`);
await consulta('muestra completa', `SELECT ?e ?eLabel ?indLabel ?provLabel ?rev ?unitLabel ?emp ?web WHERE { ${EMPRESA_ES} ?e wdt:P159 ?sede; wdt:P452 ?ind; wdt:P2139 ?rev. ?sede wdt:P131* ?prov. ?prov wdt:P31 wd:Q162620. OPTIONAL { ?e p:P2139/psv:P2139/wikibase:quantityUnit ?unit } OPTIONAL { ?e wdt:P1128 ?emp } OPTIONAL { ?e wdt:P856 ?web } SERVICE wikibase:label { bd:serviceParam wikibase:language "es,en". } } LIMIT 30`);
await consulta('códigos de los sectores (NACE/ISIC/NAICS)', `SELECT ?ind ?indLabel ?pl ?cod WHERE { { SELECT DISTINCT ?ind WHERE { ${EMPRESA_ES} ?e wdt:P452 ?ind. } LIMIT 400 } ?ind ?p ?cod. ?prop wikibase:directClaim ?p; rdfs:label ?pl. FILTER(LANG(?pl)="en") FILTER(REGEX(LCASE(?pl), "nace|isic|naics")) SERVICE wikibase:label { bd:serviceParam wikibase:language "es,en". } } LIMIT 40`);
await consulta('sectores más frecuentes', `SELECT ?ind ?indLabel (COUNT(DISTINCT ?e) AS ?n) WHERE { ${EMPRESA_ES} ?e wdt:P452 ?ind. SERVICE wikibase:label { bd:serviceParam wikibase:language "es,en". } } GROUP BY ?ind ?indLabel ORDER BY DESC(?n) LIMIT 30`);
