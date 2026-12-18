# Registro de decisiones

Formato: fecha · fase · decisión · motivo · alternativas descartadas.
Las decisiones marcadas "⚠️ Pendiente de verificar" requieren confirmación de Aritz.

## D-001 · 2026-11-24 · Fase 0 · La interfaz vive en `web/`
- **Decisión:** la web está en `web/`. El workflow de Pages compone el sitio publicado
  copiando `web/` y, cuando existan, `datos/` y `conocimiento/` (sin la plantilla).
- **Motivo:** separar la interfaz de la documentación interna (`AGENTS.md`, `PLAN.md`,
  `.github/`) para que no se publique nada innecesario.
- **Descartado:** publicar la raíz del repo.

## D-002 · 2026-11-24 · Fase 0 · Tipografías
- **Decisión:** Inter (texto) y JetBrains Mono (números, cifras tabulares), subconjunto
  latino en `woff2`, pesos 400/500/600, alojadas en `web/fuentes/` con su licencia SIL OFL 1.1.
- **Motivo:** licencia libre que permite redistribución; buena legibilidad; cifras tabulares.
- **Nota:** los símbolos ▲ ▼ no están en el subconjunto latino; se muestran con la fuente
  del sistema como respaldo.

## D-003 · 2026-11-24 · Fase 0 · Paleta y contraste
- **Decisión:** fondo `#0B0D10`, acento ámbar propio, un color por categoría. Todos los
  pares texto/fondo relevantes se verifican con un test de contraste WCAG 2.x
  (`tests/contraste.test.js`): ≥ 4,5:1 para texto normal en ambos temas.
- **Motivo:** la norma pide comprobar AA; el código lo calcula, no la IA.

## D-004 · 2026-11-24 · Fase 0 · Tema
- **Decisión:** oscuro por defecto aunque el sistema operativo esté en claro. El modo
  claro se elige con un botón y se recuerda en `localStorage` (solo en ese navegador).
- **Motivo:** la especificación pide modo oscuro por defecto.

## D-005 · 2026-11-24 · Fase 0 · Tests sin dependencias
- **Decisión:** `package.json` mínimo con `"type": "module"` y sin dependencias; los tests
  se descubren con `node --test` (archivos `*.test.js`). Node 22 en CI.
- **Tests de infraestructura** (`tests/`): estructura del repo, cabecera de la plantilla
  de ficha, contraste de tokens y ausencia de scripts/recursos externos en `web/`.

## D-006 · 2026-11-24 · Fase 0 · Zonas del esqueleto
- **Decisión:** el esqueleto muestra cuatro zonas marcadas "Próximamente": Noticias,
  Divisas, Operativa y Conocimiento (zona secundaria), siguiendo la tabla de la pantalla final.

## D-007 · 2026-11-24 · Fase 1 · Valores de referencia de los tests: LibreOffice Calc
- **Decisión:** los valores de referencia de los tests financieros los calcula **LibreOffice
  Calc 24.2** (hoja de cálculo independiente del código) a partir de
  `operativa/tests/referencias/referencias.fods`, que contiene las fórmulas a la vista
  (`PAGO`, `VF`, `TIR`, `VNA`, `INT.EFECTIVO`, `TASA.NOMINAL`, `TASA`, `VAR`, `DESVEST`, `LN`…).
  `extraer.py` vuelca los resultados a `referencias.json`, que leen los tests.
- **Motivo:** la norma "ninguna IA calcula". No había acceso a Google Sheets desde el entorno;
  el `.fods` se puede abrir en Google Sheets o Excel para comprobarlo.
- **Tolerancia:** relativa de 1e-10 a 1e-11 (LibreOffice exporta 15 cifras significativas).

## D-008 · 2026-11-24 · Fase 1 · Lectura de números en convención es-ES
- **Decisión:** coma = decimal; punto seguido de grupos de 3 cifras = miles ("100.000",
  y también "1.085" → 1085); un único punto sin grupo de 3 cifras = decimal ("1.0850").
  Si hay coma y punto, el último es el decimal. La interfaz muestra bajo cada campo cómo se
  ha interpretado el número y avisa cuando un punto se toma como separador de miles.
- **Riesgo:** escribir un tipo de cambio como "1.085" se lee como 1.085 (mil ochenta y cinco).
  El aviso de interpretación lo hace visible.

## D-009 · 2026-11-24 · Fase 1 · Listado generado desde las fichas
- **Decisión:** `node scripts/generar-indice.js` lee las cabeceras de `conocimiento/**.md` y
  escribe `conocimiento/indice.json` (fichas + operaciones que generan). La web lee ese JSON.
  Un test falla si el índice no está al día, y el workflow de Pages lo vuelve a comprobar.
- **Motivo:** GitHub Pages no permite listar carpetas y no queremos paso de build.

## D-010 · 2026-11-24 · Fase 1 · Estructura del sitio publicado (sustituye parte de D-001)
- **Decisión:** el sitio publicado replica la estructura del repo (`web/`, `operativa/lib`,
  `operativa/operaciones`, `conocimiento/`, `datos/`), y la raíz redirige a `web/`.
- **Motivo:** la web importa módulos de `operativa/` y lee fichas con rutas relativas
  (`../operativa/…`, `../conocimiento/…`); así funcionan igual en local y en Pages.
- **Probar en local:** servir la **raíz** del repo (`python3 -m http.server`) y abrir `/web/`.

## D-011 · 2026-11-24 · Fase 1 · Operaciones declarativas
- **Decisión:** cada operación (`operativa/operaciones/<id>.js`) declara campos, una función
  `calcular` pura y sus convenciones (base, periodicidad, nominal/efectivo, comisiones). Una
  única interfaz genérica (`web/js/ui/operativa.js`) pinta todas. La lógica financiera solo
  está en `operativa/`; un test impide usar el DOM allí.

## D-012 · 2026-11-24 · Fase 1 · Detalles de cálculo
- Cuadros de amortización **sin redondear** cada cuota a céntimos (pueden diferir en
  céntimos de un banco). Intereses totales = total pagado − capital prestado.
- Carencia **total**: los intereses se capitalizan (amortización negativa en el cuadro).
- TIR: Newton-Raphson (estimación 10 %, tolerancia 1e-10, 100 iteraciones); si falla,
  bisección entre −99,99 % y 10.000 %. Con más de un cambio de signo se avisa de posibles TIR múltiples.
- Varianza y desviación **muestrales** (n − 1). Volatilidad anualizada por √252 / √52 / √12.
- Coste efectivo de descuento/confirming: compuesto en base 365, $(N/E)^{365/d} − 1$.
- TAE con comisiones: TIR del préstamo con periodos iguales de 1/m año. ⚠️ Pendiente de
  verificar frente al cómputo en días/365 de la normativa del Banco de España.
- Hipoteca: TIN mínimo 0 % por defecto (⚠️ Pendiente de verificar el alcance de la Ley 5/2019).
- Bases del forward por divisa: USD y CHF Act/360; GBP y JPY Act/365 (⚠️ Pendiente de verificar).
- CSV: separador ";", coma decimal, sin miles, BOM UTF-8, porcentajes como número (columna "(%)").

## D-013 · 2026-11-24 · Fase 1 · Flechas ▲ ▼ indican dirección, no "bueno/malo"
- **Decisión inicial:** verde ▲ = el valor sube, rojo ▼ = baja, también en costes.
- **Revisada (2026-11-24, Aritz):** en los **costes** se invierte el color: subir = ▲ rojo,
  bajar = ▼ verde. La flecha sigue indicando siempre la dirección y el color pasa a indicar si
  es favorable. Los resultados de coste llevan `variacion: 'coste'` (hoy: variación de la cuota
  y de los intereses en «Hipoteca variable» y «Escenario de Euribor»). Los datos de mercado
  (divisas, tipos, series históricas) siguen con el color por dirección: no son un coste en sí.

## D-014 · 2026-11-24 · Fase 1 · Fórmulas en la web
- **Decisión:** el visor de fichas muestra las fórmulas en texto LaTeX (sin librería de
  renderizado: no hay CDN ni dependencias). GitHub sí las renderiza al ver la ficha en el repo.

## D-015 · 2026-11-24 · Fase 1 (revisión) · Uso de material de estudio de terceros
- **Decisión:** Aritz aportó apuntes de un curso (material con derechos de autor). No se
  copia su texto ni se cita por nombre en el repositorio (es público y lo identificaría).
  Se usaron solo para **contrastar** y se escribieron fichas propias:
  `fx/mercado-de-divisas.md`, `empresas/tipos-de-referencia-del-euro.md` y
  `bolsa-inversion/deuda-publica-espanola.md`; además, se ampliaron `seguro-de-cambio` e
  `hipoteca-variable`.
- **Contraste numérico:** los dos ejemplos de forward del material (1,1065 y 1,1186) se
  reproducen con la operación `fx-forward` (test en `operativa/tests/operaciones.test.js`).
- **Información del material que estaba desactualizada y se ha corregido en las fichas:**
  EONIA → €STR (2019/2022); LIBOR en euros desaparecido (2021); TARGET/TARGET2 → T2 (2023);
  Euribor administrado por EMMI con metodología híbrida y plazos 1s, 1m, 3m, 6m y 12m;
  objetivo del BCE simétrico del 2 % (2021); señal de política a través de la facilidad de
  depósito y diferencial MRO−DFR de 15 pb (2024); "Pagarés del Tesoro" → Letras del Tesoro.
- **Fichas sin operación:** se permiten (`operaciones: []`) cuando el contenido es de
  conocimiento; sus ejemplos se calculan en LibreOffice (referencias en `referencias.fods`).
- **Propuesta pendiente para Aritz:** añadir una categoría "Fundamentos" (macroeconomía,
  sistema financiero, supervisión) para conocimiento que no encaja en las cuatro categorías.
  → Resuelta en D-016.

## D-016 · 2026-11-24 · Fase 1 (revisión) · Categoría Macroeconomía
- **Decisión:** Aritz pide la categoría `macroeconomia` ("Macroeconomía") en lugar de
  "Fundamentos". Cubre política monetaria, indicadores (PIB, inflación, M3) y sistema
  financiero. Color fijo `--cat-macroeconomia`: #B5CF5A (oscuro) y #5C7A00 (claro), ambos
  ≥ 4,5:1 sobre los tres fondos (test de contraste).
- **Cambios:** `tipos-de-referencia-del-euro.md` pasa de `empresas/` a `macroeconomia/`;
  nueva ficha `macroeconomia/indicadores-macroeconomicos.md` (ejemplos calculados en
  LibreOffice: referencias `macro_*`).
- **Pendiente:** las noticias de la fase 3 también usarán esta categoría (palabras clave por definir).

## D-017 · 2026-11-24 · Fase 1 (revisión) · Sistemas de amortización y sistema americano
- **Decisión:** a petición de Aritz se añade el sistema **americano (bullet)** al cuadro de
  amortización (P-005): solo intereses y todo el capital en la última cuota.
- La operación pasa a llamarse «Préstamo: cuadro de amortización (francés, alemán,
  americano)» (id `prestamo-amortizacion`, antes `prestamo-frances-aleman`) y la ficha a
  `empresas/prestamos-sistemas-de-amortizacion.md`. Motivo: "francés/alemán/americano" son
  nombres de método, no de país; la interfaz los muestra como «Cuota constante (francés)»,
  «Amortización constante (alemán)» y «Todo al vencimiento (americano / bullet)».
- El cambio de id no rompe enlaces publicados: la fase 1 aún no estaba en `main`.
- Referencias LibreOffice nuevas: `am_cuota`, `am_ultima`, `am_int`, `am_cart_int`.

## D-018 · 2026-11-24 · Fase 2 · Tipos BCE: se generan al publicar, no se versionan
- **Decisión:** la tarea diaria es el propio workflow de publicación (`pages.yml`, con
  `schedule` en días hábiles a las 16:17 UTC, después de que el BCE publique hacia las 16:00
  CET). Descarga `eurofxref-hist-90d.xml` (público, sin clave), lo convierte con
  `scripts/descargar-bce.js` y escribe `datos/tipos-bce.json` **dentro del sitio publicado**.
- **Motivo:** un bot que hiciera commits diarios a `main` chocaría con la protección de la
  rama (PR + tests obligatorios) y llenaría el historial de commits de datos.
- **Respaldo:** si el BCE no responde, se reutiliza el último archivo publicado en Pages; si
  tampoco existe, se publica sin él y la web muestra "no disponible".
- **Variación ▲▼:** frente al día hábil anterior publicado por el BCE (P-010).
- **Actualización (D-022):** la tarea pasa a ser horaria.
- **Riesgo:** GitHub desactiva los `schedule` de repositorios sin actividad durante 60 días;
  en ese caso hay que volver a activarlo en Actions (o hacer cualquier commit).

## D-019 · 2026-11-24 · Fase 2 · TradingView en iframes con sandbox, sin script
- **Decisión:** en vez de cargar los scripts de inserción de TradingView en la web, cada
  widget (cotizaciones, majors, calendario) es un `<iframe>` a `www.tradingview-widget.com`,
  con `sandbox` y `referrerpolicy="no-referrer"`. La configuración viaja en el fragmento `#`.
- **Motivo:** aislamiento real: ningún código de terceros se ejecuta en el origen de la web, ni
  puede leer lo que el usuario escribe. La CSP sigue con `script-src 'self'`.
- **⚠️ Pendiente de verificar (Aritz, en Pages):** la ruta `/embed-widget/<tipo>/` es la que
  generan los scripts oficiales, pero no es una API documentada; los símbolos son `FX_IDC:<par>`.
  Desde el entorno de desarrollo no hay red hacia TradingView, así que no se ha podido ver el
  widget cargado. Si aparece en blanco, la alternativa es una página propia aislada que cargue
  el script oficial (con su propia CSP) dentro del iframe.
- **Calendario:** el widget filtra por país, no por divisa: EUR = zona euro (`eu`) + Alemania,
  Francia, Italia y España; USD = EE. UU.; GBP = Reino Unido; JPY = Japón. Importancia media y alta.
- **Etiquetas:** cotizaciones y calendario → "tiempo real (indicativo)"; tipos del BCE →
  "referencia BCE". Aviso CNY ≠ CNH en el panel.

## D-020 · 2026-11-24 · Fase 2 · Operaciones FX con el tipo BCE
- La conversión (operación 2) rellena el tipo con la referencia BCE del día y lo actualiza al
  cambiar de divisa; si no hay tipo para la divisa, el campo se vacía (nunca queda el de otra).
- El forward (operación 1) acepta las 9 divisas del panel. Bases añadidas (⚠️ pendiente de
  verificar, como las anteriores): CNY Act/360; AUD, CAD, HKD y NZD Act/365. Se abre desde el
  panel con el par y la referencia BCE como spot, avisando de que no es un precio negociable.
- Mecanismo genérico: un campo con `rellenarCon: { fuente: 'bce', divisa: <campo> }`; la
  función `calcular` sigue siendo pura (el relleno lo hace la interfaz).

## D-021 · 2026-11-24 · Fase 2 (revisión) · Bases del forward verificadas y tipo de la divisa
- **Verificadas con fuentes públicas** (se quita el ⚠️):
  - AUD Act/365: metodología del AONIA realizado (ASX) y convenciones del mercado monetario (AFMA).
  - CAD Act/365: Banco de Canadá / CARR (metodología del CORRA y convenciones recomendadas).
  - HKD Act/365: convención del HONIA (fuente secundaria; coherente con el mercado de Hong Kong).
  - USD (SOFR) Act/360, GBP (SONIA) Act/365, JPY (TONA) Act/365 y CHF (SARON) Act/360:
    convenciones estándar de los tipos libres de riesgo de cada divisa.
- **Siguen "⚠️ Pendiente de verificar"** y la operación lo avisa en el resultado:
  - NZD Act/365: las fuentes consultadas se contradicen (360 frente a 365 para el BKBM).
  - CNY Act/360: solo se deduce indirectamente (regla de CFETS que convierte SHIBOR × 365/360);
    falta el reglamento del SHIBOR.
- **Tipo de la divisa:** al abrir el forward desde el panel, el campo llega vacío y se pide
  ("Obligatorio: introduce un valor"); el 4,50 % de ejemplo solo tiene sentido para USD.
- **Widgets de TradingView:** no se pueden comprobar desde el entorno de desarrollo (el dominio
  no es accesible ni desde la búsqueda web). Se comprobarán en Pages tras fusionar (D-019).

## D-022 · 2026-11-24 · Fase 3 · Noticias: tarea horaria, feeds y etiquetado
- **Tarea:** el mismo workflow de publicación (`pages.yml`) pasa a ejecutarse **cada hora**
  (minuto 17). Descarga los feeds (`scripts/descargar-noticias.js`) y vuelve a comprobar los
  tipos del BCE. Igual que en D-018, `datos/noticias.json` se genera al publicar y no se versiona.
- **Feeds** (`scripts/fuentes-noticias.js`; elEconomista sustituido en D-026): elEconomista (mercados, economía, empresas,
  vivienda), Financial Times (mercados, empresas, economía global, divisas; **de pago**), BCE
  (notas de prensa) y Banco de España (noticias). ⚠️ Pendiente de verificar: desde el entorno de
  desarrollo no hay red, y las búsquedas no confirman direcciones oficiales de elEconomista
  ni de las secciones del FT. Por eso cada ejecución comprueba cada feed y publica su estado
  (activo / error / sin noticias en 30 días), visible en «Ver todas → Estado de las fuentes»
  y como avisos en el registro de Actions.
- **Si un feed falla:** se registra y se sigue con el resto; los titulares del último archivo
  publicado se conservan hasta 7 días (máximo 200 titulares).
- **Etiquetado:** 1) sección del feed; 2) "Institucional" para BCE y Banco de España (solo
  ellos); 3) palabras clave (tabla siguiente), sobre titular y categorías del feed, en
  minúsculas, sin tildes y por palabra completa. Varias etiquetas por titular.
- **Derechos:** solo titular, enlace, fuente, hora y etiquetas; el texto no se guarda (test).
- **Seguridad:** solo enlaces http(s), comprobados en la tarea y otra vez en la web; los
  titulares se pintan como texto (nunca HTML) y se abren con `rel="noopener noreferrer"`.
- **Etiqueta del dato:** "con retraso" (hasta ~1 h más el retraso de cada feed).

## D-023 · 2026-11-24 · Fase 4 · Históricos: series oficiales, CSV propio y estadísticos
- **Series oficiales** (`scripts/series-oficiales.js`), tarea diaria dentro del workflow
  horario: solo descarga una vez al día (reutiliza el archivo publicado si es de hoy y no hubo
  errores). Como en D-018, `datos/historicos.json` se genera al publicar y no se versiona.
  - BCE, API del Portal de Datos (`format=csvdata`, documentado): DFR, MRO, MLF, €STR y tipos
    de referencia EUR/USD, EUR/GBP y EUR/JPY; últimas 780 observaciones (~3 años hábiles).
  - Banco de España, API BIEST: Euribor a un año, media mensual (índice oficial), 60 meses.
    Código `D_1NBAF472`, host `app.bde.es` y formato JSON comprobados el 2026-11-24 (D-026). El lector acepta las dos formas descritas y la tabla
    de Históricos muestra ⚠️ con el error si la serie falla (conserva los datos anteriores).
  - El Euribor diario no se usa (licencia de EMMI), como fija el plan.
- **CSV propio**: se lee en el navegador con `FileReader`/`File.text()`, nunca sale de él.
  Formatos: `fecha;valor` (coma decimal), `fecha,valor` (punto decimal) o exportaciones con
  cabecera `Date … Close / Adj Close`. Validación con número de línea, máximo 5 MB y 20.000 filas.
- **Estadísticos**: precios → rentabilidades simples y log, varianza, volatilidad histórica
  y EWMA (λ = 0,94), máximo drawdown; tipos de interés → variaciones en pb (no hay
  "rentabilidad" de un tipo). Correlación de Pearson sobre las variaciones en fechas comunes.
  Patrones nuevos P-011 a P-014 con referencias de LibreOffice.
- **Gráfica**: SVG propio con un solo eje, medias móviles (20/50 sesiones o 3/12 meses),
  leyenda + etiquetas directas, cruceta y tooltip (también con teclado) y tabla de datos.
  Colores `--serie-1…3`: paleta categórica validada (CVD ΔE ≥ 8 y contraste ≥ 3:1 en oscuro;
  en claro la tercera tiene 2,8:1 y por eso lleva etiqueta directa y tabla).
- **Pantalla grande**: botón en la zona Históricos (la misma mecánica que en Operativa).

## D-024 · 2026-11-24 · Fase 5 · Proyecciones y escenarios
- **Escenarios** como operaciones declarativas (reutilizan formulario, tests y fichas):
  `escenario-tipo-cambio` (FX, P-017: contravalor = importe / tipo; impacto con signo según
  cobro o pago; tabla de ±1, ±2, ±5 y ±10 %) y `escenario-euribor` (Real Estate, P-005: cuota
  francesa con el nuevo TIN en todo el plazo restante; tabla de ±50, ±100 y ±200 pb; suelo del
  TIN en 0 % opcional). Aparecen en Operativa y en la zona nueva. El escenario de Euribor parte
  de la última media mensual del Banco de España si está en Históricos.
- **Montecarlo** (P-015): paseo aleatorio sobre el logaritmo (precios) o sobre el nivel (tipos),
  μ y σ de las últimas 250 variaciones, **μ = 0 por defecto** (la tendencia histórica es
  ruidosa; se puede activar), 2.000 trayectorias con semilla fija (reproducible). Se dibujan
  bandas 5–95 % y 25–75 % y la mediana, **nunca una sola línea**. Test: los percentiles
  simulados coinciden con la banda analítica calculada en LibreOffice (error < 0,5 %).
- **Validación** (P-016): origen móvil sin solapes (cada *h* periodos), μ y σ con la ventana
  anterior a cada origen; se compara la mediana del modelo con el **paseo aleatorio** (último
  valor): MAE, RMSE, U de Theil y cobertura de la banda (ideal ≈ 90 %), con gráfica de reales
  frente a proyecciones. Para la banda se usa su expresión analítica (la misma distribución que
  simula el Montecarlo) para que sea rápido.
- **Vocabulario**: "Proyecciones y escenarios", nunca "predicciones" (test en
  `tests/proyecciones.test.js`).
- Los formularios admiten un prefijo de id (`pintarOperacion(…, { prefijo })`) para poder mostrar
  la misma operación en Operativa y en Proyecciones sin id repetidos.

## D-025 · 2026-11-24 · Fase 6 · Aprendizaje continuo y mapa de conocimiento
- **Revisión mensual**: issue automático el día 1 (`revision-mensual.yml`, solo `GITHUB_TOKEN`
  con `issues: write`, sin secretos) con PR fusionadas, decisiones del mes, «⚠️ Pendiente de
  verificar» por archivo (sin contar las normas y plantillas que definen la marca) y huecos del
  mapa. La revisión la pide Aritz en el chat y se entrega en una PR (`revisiones/AAAA-MM.md`).
  No es una fase: no requiere «Autorizo la fase N».
- **Mapa**: SVG propio en tres columnas (fichas · patrones · operaciones) en vez de un grafo de
  fuerzas: es determinista, legible y no necesita librerías. El orden de patrones y operaciones
  se calcula por baricentro (Sugiyama) y las fichas se ordenan dentro de su categoría: los
  cruces bajan de 257 a 113 con el contenido actual (test). Formas distintas por tipo y color
  por categoría; resaltado de conexiones con ratón o teclado; clic abre la ficha o la operación.
- **Índice**: `conocimiento/indice.json` incluye ahora el catálogo de patrones (id, nombre,
  funciones, operaciones que lo usan y otras zonas).
- Hueco cerrado al crear el mapa: P-010 se enlaza desde la ficha de tipos de referencia del BCE.

## Palabras clave para etiquetar noticias
Editable por Aritz. La tarea de noticias (`scripts/descargar-noticias.js`) lee esta tabla en
cada ejecución: una fila por categoría (slug entre comillas invertidas) y las palabras o
expresiones separadas por comas. Se comparan en minúsculas, sin tildes y como palabras
completas sobre el titular (y las categorías que trae el feed). Un titular puede llevar
varias etiquetas. "Institucional" solo se aplica a noticias del BCE y del Banco de España.

| Categoría | Palabras clave (español e inglés) |
| --- | --- |
| `fx` | divisa, divisas, tipo de cambio, tipos de cambio, euro dólar, eurodólar, dólar, libra esterlina, yen, franco suizo, yuan, renminbi, forex, currency, currencies, dollar, sterling, exchange rate, fx |
| `empresas` | empresa, empresas, resultados, beneficio, beneficios, facturación, fusión, adquisición, opa, financiación empresarial, pyme, pymes, confirming, factoring, préstamo, préstamos, crédito empresarial, earnings, profit, merger, acquisition, takeover, company, companies |
| `bolsa-inversion` | bolsa, ibex, ibex 35, acciones, cotización, dividendo, dividendos, bono, bonos, renta fija, renta variable, fondos de inversión, etf, wall street, s&p 500, nasdaq, stocks, shares, equities, bonds, yields, investors |
| `real-estate` | vivienda, viviendas, hipoteca, hipotecas, inmobiliario, inmobiliaria, alquiler, euríbor, euribor, promotora, socimi, housing, mortgage, mortgages, property, real estate |
| `macroeconomia` | inflación, ipc, ipca, pib, paro, desempleo, empleo, déficit, deuda pública, prima de riesgo, tipos de interés, política monetaria, recesión, crecimiento económico, inflation, gdp, unemployment, interest rates, monetary policy, recession, central bank |
| `tipos-interes` | tipos de interés, tipo de interés, euríbor, euribor, €str, estr, subida de tipos, bajada de tipos, recorte de tipos, sube los tipos, baja los tipos, depósitos, depósito, interest rates, interest rate, rate cut, rate cuts, rate hike, rate hikes, deposit rate |
| `institucional` | bce, banco central europeo, banco de españa, eurosistema, supervisión bancaria, ecb, eurosystem, banking supervision |

## D-026 · 2026-11-24 · Ajuste · Verificación de fuentes en la web publicada
- **Noticias:** elEconomista responde HTTP 403 a GitHub Actions (bloqueo de servidores; no se
  disfraza la petición). Se sustituye por prensa española en abierto: Cinco Días (portada y
  compañías), El Confidencial (economía, empresas, mercados y vivienda) y Expansión (portada,
  mercados, economía y empresas). Probado con una ejecución manual del workflow en la rama:
  16 de 17 candidatas responden; la sección de mercados de Cinco Días (HTTP 370) se descarta.
- **Históricos:** las 8 series se descargan. El Euribor a un año del Banco de España
  (`D_1NBAF472`) da 3,239 % en octubre de 2026, igual que el dato oficial publicado; se
  quita la marca ⚠️ de la serie. El registro de Actions muestra ahora el último dato de
  cada serie para repetir este contraste.
- **TradingView:** Aritz comprueba en la web que los widgets cargan (dirección
  `/embed-widget/` y símbolos `FX_IDC` correctos). Salían con fondo blanco: el iframe heredaba
  `color-scheme: dark` de la página y el documento del widget no declara ninguno; cuando no
  coinciden, el navegador pinta un fondo opaco. Se fija `color-scheme: normal` en `.tv-widget`.
  Las flechas y colores dentro del widget son de TradingView y no siguen D-013.

## D-027 · 2026-11-24 · Ajuste · La web no aparece en buscadores
- **Decisión (Aritz):** `<meta name="robots" content="noindex, nofollow">` en `web/index.html`
  y en la página de redirección. La web sigue abierta para quien tenga el enlace.
- **Límites:** es una petición que respetan los buscadores principales, no un control de
  acceso. No se puede usar `robots.txt` (en un sitio de proyecto de GitHub Pages solo cuenta el
  de la raíz del dominio, que no es nuestro) ni la cabecera `X-Robots-Tag` (Pages no permite
  cabeceras propias), así que los `.md` y `.json` servidos sueltos no llevan la marca; no
  están enlazados desde fuera. El repositorio de GitHub es público e indexable aparte.

## D-028 · 2026-11-25 · Ajuste · Widgets de TradingView con fondo propio en tema oscuro
- **Problema:** Aritz vuelve a ver en blanco el panel de Divisas en la web publicada pese al
  ajuste de `color-scheme` de D-026. Con el widget transparente, lo que se ve detrás es el
  fondo que pinta el navegador bajo el iframe, y ese fondo depende del esquema de color que
  declare el documento de TradingView, que no controlamos.
- **Decisión:** en tema oscuro el widget se pide con `isTransparent: false`, de modo que pinta
  su propio fondo oscuro y no depende del navegador. En tema claro sigue transparente. Se
  mantiene `color-scheme: normal` en `.tv-widget`.
- **Límite:** el oscuro de TradingView no es exactamente el de la web. Desde el entorno de
  desarrollo no se llega a TradingView; la comprobación final es de Aritz en la web publicada.

## D-029 · 2026-11-25 · Fase 7 · Operaciones de empresas y patrones P-018 a P-022
- **Decisión:** seis operaciones nuevas (`analisis-estados-financieros`, `circulante-nof`,
  `poliza-credito`, `factoring`, `confirming`, `avales`) y `prestamo-amortizacion` ampliada con
  comisiones de apertura y estudio, gastos iniciales, coste financiero total y TAE con comisiones.
  Todas en la categoría `empresas`: son operativa de banca de empresas; ninguna encaja mejor en
  otra (los avales y el factoring no son FX ni inversión).
- **Préstamo:** se amplía la operación existente en lugar de crear `prestamo-coste-total`, porque
  el cuadro (P-005) ya da las cuotas; la TAE con comisiones es la TIR de esas cuotas (P-004)
  anualizada (P-003), así que vale para francés, alemán, americano y carencias. Se mantiene el
  aviso de periodos iguales frente a días/365.
- **Patrones nuevos:** P-018 ratios, P-019 semáforo, P-020 periodos medios y NOF, P-021 póliza de
  crédito, P-022 comisiones periódicas con mínimo. Factoring y confirming reutilizan P-001,
  P-002 y P-009.
- **Semáforo (P-019):** DFN/EBITDA < 3x cómodo, 3x–5x zona de vigilancia, ≥ 5x elevado; con
  EBITDA ≤ 0 no significativo; con DFN < 0, "caja neta positiva". DSCR ≥ 1,20x aceptable,
  < 1,00x no cubre, entre medias ajustado. Son **referencias generales de mercado, no criterios
  de ningún banco** (lo dicen la ficha y la interfaz). Siempre icono + texto.
- **Divisiones por cero:** ventas y activo total deben ser > 0 (sin ellos no hay análisis). Con
  PC, cuotas o gastos financieros en 0, el ratio afectado sale "no calculable" con un aviso; con
  EBITDA ≤ 0 o FP ≤ 0, DFN/EBITDA y ROE salen "no significativo". Así no se pierden el resto de
  ratios.
- **Referencias:** todas las fórmulas, en `generar_fods.py` (prefijos `rat_`, `circ_`, `pol_`,
  `pre_com_`, `fac_`, `cnf_`, `ava_`), calculadas por LibreOffice Calc (TASA, PAGO,
  PAGO.INT.ENTRE, MAX, MULTIPLO.SUPERIOR).

## D-030 · 2026-11-25 · Fase 7 · Confirming del cliente pagador en una operación aparte
- **Decisión:** `descuento-comercial` mantiene la modalidad confirming (anticipo del proveedor) y se
  crea `confirming` para el cliente pagador: comisión del servicio, gastos, intereses del
  aplazamiento y coste efectivo del aplazamiento. Las dos las genera la misma ficha
  (`descuento-comercial-confirming.md`).
- **Motivo:** son dos empresas distintas con datos distintos (el proveedor anticipa un cobro; el
  pagador aplaza un pago). Meterlo en el mismo formulario obligaba a campos que no se usan según
  la modalidad y mezclaba "efectivo recibido" con "pago aplazado".
- **Descartado:** un único formulario con tres modalidades.

## D-031 · 2026-11-25 · Fase 7 · `variacion: 'coste'` en los sobrecostes
- **Decisión:** en las operaciones de coste, `variacion: 'coste'` se pone en el resultado
  **sobrecoste** (coste efectivo − tipo nominal; en avales, % anual − comisión de riesgo; en el
  préstamo, TAE con comisiones − TAE sin comisiones), que sale con ▲ en rojo.
- **Motivo:** según D-013, la flecha indica dirección. Marcar un importe de coste (que no es una
  variación) mostraría "▲ sube" sin que nada suba. El sobrecoste sí es una diferencia, y es la
  que interesa: cuánto encarecen las comisiones.

## D-032 · 2026-11-25 · Fase 7 · Convenciones de cálculo (⚠️ Pendiente de verificar)
- **Póliza:** cada liquidación dura 365/m días (año de 365 días) y el saldo dispuesto es constante
  e igual al saldo medio. Apertura y estudio, sobre el límite y al inicio. La no disponibilidad se
  liquida con los intereses, con la misma base. Coste efectivo: TIR de los flujos sobre el saldo
  medio (+ excedido), no comparable con la TAE normalizada que publican las entidades.
- **Factoring:** intereses sobre lo anticipado y cobrados por anticipado; comisión de factoring
  sobre el nominal; IVA de las comisiones no incluido.
- **Confirming del pagador:** comisión y gastos en la fecha original; intereses en la fecha
  aplazada.
- **Avales:** cada periodo iniciado se cobra entero (sin prorrata), por anticipado, con mínimo
  por periodo; % anual equivalente simple sobre el importe (no hay financiación).
- **Circulante:** un único tipo de IVA para homogeneizar clientes y proveedores.
- **Ratios:** variantes de autonomía financiera, EBITDA y flujo del DSCR (explicadas en la ficha).

## D-033 · 2026-11-25 · Fase 7 · Interfaz genérica de operaciones ampliada
- **Decisión:** campos con `grupo`, `opcional`, `visibleSi` y tipo `casilla`; resultados con
  `grupo` (bloques desplegables: divulgación progresiva), `estado` (semáforo) y `anterior`;
  formatos `veces:N` y `dias:N`. Documentado en AGENTS.md §14.
- **Motivo:** el análisis de estados financieros tiene 28 campos y 16 resultados; sin bloques no
  se puede leer. Sigue sin haber lógica financiera en la interfaz.
- **Nota:** Aritz ha comprobado en la web publicada que el panel de Divisas se ve bien tras D-028.

## D-034 · 2026-11-25 · Ajuste · Actualización horaria más fiable
- **Problema:** `pages.yml` tiene un horario cada hora, pero GitHub no garantiza los horarios
  programados y se salta muchos en repositorios con poca actividad: del 24 al 25 de noviembre
  solo hubo una ejecución programada en unas 17 horas.
- **Decisión (Aritz):** las dos medidas a la vez.
  1. Segundo horario en `pages.yml` (minutos 17 y 47), para dar a GitHub más ocasiones.
  2. Una tarea programada de Claude en la cuenta de Aritz que cada hora lanza `pages.yml`
     con `workflow_dispatch` sobre `main`. No necesita claves nuevas ni guarda nada en la web.
- **Notas:** `concurrency: pages` encola las ejecuciones que coincidan, sin cancelar ninguna.
  Los históricos siguen descargándose una vez al día y el BCE publica una vez al día, así que
  ejecutar de más no cambia los datos; solo renueva las noticias.
- **Descartado:** un servicio de cron externo con un token de GitHub guardado fuera de los
  secretos de Actions (choca con AGENTS §6).

## D-035 · 2026-11-25 · Fase 8 · Datos históricos de índices y acciones: ninguna fuente válida
- **Pregunta:** ¿hay una fuente gratuita, sin clave y cuyas condiciones permitan descargar y
  **publicar** en una web pública (GitHub Pages) cierres diarios de índices y acciones?
- **Fuentes evaluadas:**
  - **Yahoo Finance:** solo API no oficial; sus condiciones no permiten redistribuir los datos.
    Descartada (además sería *scraping*).
  - **Stooq:** descarga CSV sin clave, pero sin API oficial; los datos son de stooq.com o de sus
    proveedores (bolsas con licencia) y sus condiciones no autorizan publicarlos. Descartada.
  - **FRED** (Fed de San Luis): `fredgraph.csv` sin clave incluye S&P 500, Nasdaq 100 y Dow
    Jones, pero con copyright de S&P Dow Jones Indices y Nasdaq: la reproducción está prohibida
    sin permiso escrito. Descartada para índices (sí se usa para los Treasury, dato público).
  - **BCE, conjunto FM:** publica el Euro Stoxx 50 (y otros) en frecuencia mensual con origen en
    Refinitiv Datastream (datos de terceros, sin condiciones de reutilización claras). Descartada.
  - **Alpha Vantage, Twelve Data, Marketstack, EOD, Finnhub, Nasdaq Data Link:** exigen clave
    (prohibido en la web por AGENTS §6) y sus planes gratuitos no permiten redistribuir.
  - **BME, Euronext, Deutsche Börse, LSE:** los datos de mercado se licencian; las webs no
    ofrecen una descarga reutilizable.
- **Decisión:** no se genera `datos/renta-variable.json`. Índices y valores se ven solo con los
  widgets de TradingView; su histórico y su proyección se hacen con un **CSV subido por el
  usuario** (ya existía; no sale del navegador). La renta fija usa datos oficiales (D-036).
- **Alternativas para el futuro:** (1) que Aritz descargue sus CSV desde su banco o bróker y los
  suba; (2) pedir permiso a un proveedor (p. ej. BME) para un uso de estudio; (3) un servicio de
  pago con licencia de redistribución, con la clave como secreto de Actions.

## D-036 · 2026-11-25 · Fase 8 · Renta fija soberana: fuentes oficiales y categoría
- **Fuentes** (oficiales, gratuitas, sin clave; comprobadas desde GitHub Actions el 2026-11-25:
  26 series con datos):
  - **Bundesbank** (API SDMX, `BBSIS/D.I.ZST.ZI.EUR.S1311.B.A604.R{02,05,10,30}XX.R.A.A._Z._Z.A`):
    Bund a 2, 5, 10 y 30 años de vencimiento residual, diaria. Su SDMX-CSV va separado por «;».
  - **Banco de Inglaterra** (IADB, `IUDSNPY` 5 años e `IUDMNPY` 10 años, par yields), diaria.
  - **Reserva Federal (FRED)** (`DGS2`, `DGS5`, `DGS10`, `DGS30`; dato del Tesoro), diaria.
  - **BCE:** curva AAA del área del euro (`YC/B.U2.EUR.4F.G_N_A.SV_C_YM.SR_{2,5,10,30}Y`),
    diaria; y tipos a largo plazo por país (`IRS/M.{ES,DE,FR,IT}.L.L40.CI.0000.EUR.N.Z`),
    media mensual del bono a 10 años.
- **Fuera:** curva diaria de España, Francia e Italia (no hay serie oficial sin clave localizada;
  ⚠️ Pendiente de verificar el código BIEST de la rentabilidad diaria del 10 años del Banco de
  España); 2 y 30 años del Reino Unido (códigos IADB no confirmados).
- **Primas de riesgo** (España, Italia y Francia frente al Bund): con la media mensual del BCE
  para los dos países (misma fuente y fecha), calculadas con P-023 en la tarea diaria.
- **Etiqueta nueva:** "referencia oficial (organismo)" (AGENTS §7).
- **Categoría:** `bolsa-inversion`, como la ficha de deuda pública española: son activos de
  inversión; `macroeconomia` queda para la política monetaria y los indicadores.
- **Siempre rentabilidad (%) y no precio; diferenciales en pb.** Las series son de tipo `tipo`:
  Históricos las analiza en variaciones en pb y Proyecciones usa el modelo aditivo.
- En la zona de Históricos se pliegan bajo «Renta fija soberana» para no alargar la portada.

## D-037 · 2026-11-25 · Fase 8 · Widgets de TradingView de índices (⚠️ Pendiente de verificar)
- **Decisión:** todos los símbolos están en `web/js/lib/mercados.js` (único módulo editable). Los
  widgets nuevos (`stock-heatmap` y `symbol-overview`) usan el mismo componente aislado
  (`iframe` con `sandbox`; CSP solo `frame-src`).
- **Símbolos elegidos** (los oficiales de algunas bolsas no se muestran en los widgets gratuitos):
  - S&P 500 `FOREXCOM:SPXUSD`, Nasdaq 100 `FOREXCOM:NSXUSD`, Dow Jones `FOREXCOM:DJI` y
    FTSE 100 `FOREXCOM:UKXGBP`: CFD sobre el índice, "tiempo real (indicativo)". Son los que
    usan los ejemplos oficiales de los widgets.
  - DAX 40 `INDEX:DEU40` y Nikkei 225 `INDEX:NKY`: índices de TradingView que replican el
    oficial, "tiempo real (indicativo)".
  - IBEX 35 `BME:IBC` y CAC 40 `EURONEXT:PX1`: índices oficiales, "con retraso"
    (alternativas: `TVC:IBEX35` y `TVC:CAC40`). Euro Stoxx 50 `TVC:SX5E`, "con retraso".
- **Mapa de calor** (`dataSource`): `SPX500` está documentado; `NASDAQ100`, `DJDJI`, `IBEX35`,
  `UK100`, `DAX`, `SX5E` y `CAC40` no se han podido confirmar. Si alguno sale vacío, se quita
  (`mapaCalor: null`) o se cambia en el módulo.
- Desde el entorno de desarrollo no se llega a TradingView: la comprobación es de Aritz en la web
  publicada.

## D-038 · 2026-11-25 · Fase 8 · Composición de índices versionada
- **Decisión:** `conocimiento/mercados/composicion-indices.json` con nombre, ticker, sector y
  símbolo de TradingView de cada valor, y por índice `fecha_composicion`, `fuente`,
  `fuente_url`, `completa` y `verificada`. Listas completas de IBEX 35, DAX 40, Euro Stoxx 50,
  CAC 40 y Dow Jones (30); los 30 mayores por peso (aproximado) de S&P 500, Nasdaq 100 y FTSE 100.
- **⚠️ Pendiente de verificar:** las listas se han preparado a partir de conocimiento general
  hasta mediados de 2026 (`fecha_composicion` 2026-06-30, `verificada: false`) y no se han
  contrastado con las fuentes (no accesibles desde el entorno). La web lo avisa.
- **Revisión:** paso mensual en `revisiones/README.md`; el resumen mensual avisa de los índices
  con la composición de hace más de 3 meses (hoy, todos: obliga a revisarlos).

## D-039 · 2026-11-25 · Fase 8 · Patrones P-023 a P-025 y operaciones
- **P-023** diferencial en pb (prima de riesgo, pendiente 10a–2a); **P-024** precio de un bono a
  partir de su TIR y TIR a partir del precio (reutiliza P-004); **P-025** rentabilidad acumulada y
  anualizada entre dos fechas. Referencias de LibreOffice (`rf_`, `bono_`, `ind_`: VA, TASA).
- **Operaciones** (categoría `bolsa-inversion`): `bono-precio-rentabilidad` (precio ↔
  rentabilidad y escenario de subida en pb) y `rentabilidad-indice` (precio y aproximación de
  rentabilidad total con dividendos).
- **Convenciones ⚠️:** el bono se valora en fecha de cupón (sin cupón corrido, periodos enteros);
  la rentabilidad total del índice supone dividendos constantes reinvertidos.

## D-040 · 2026-11-25 · Fase 8 · Situación de la zona y navegación
- **Decisión:** la zona va en la columna derecha, justo debajo de Divisas (Noticias ocupa las
  dos filas a la izquierda); en móvil, apilada tras Divisas. El panel es un `<dialog>` como el de
  Divisas, con cuatro pestañas.
- **Rutas:** `#rv`, `#rv=IBEX35`, `#rv=IBEX35&valor=SAN`, `#rf=ES10Y`, `#rf=PRIMA-ES`.
- **Barra «/»:** busca también índices, valores (de la composición) y bonos.
- **Reutilización:** «Ver en Históricos» y «Proyectar» abren esas zonas con la serie cargada
  (sin duplicar código); «Subir CSV» lleva a la subida de Históricos.

## D-041 · 2026-11-26 · Ajuste · Reloj cada 15 minutos y datos diarios a las 08:00 (sustituye a D-034)
- **Decisión (Aritz):** las noticias se actualizan cada 15 minutos (en punto, y cuarto, y media
  y menos cuarto); los datos que se publican una vez al día (tipos de referencia del BCE, series
  de Históricos y de renta fija) se descargan a las 08:00 de Madrid. Mecanismo gratuito.
- **Cómo:** `.github/workflows/reloj.yml` espera hasta el siguiente cuarto de hora, lanza
  `pages.yml` y se vuelve a lanzar a sí mismo (los `workflow_dispatch` creados con `GITHUB_TOKEN`
  sí inician workflows). Gratis en un repositorio público; sin claves. Una sola cadena
  (`concurrency` sin cancelar). Un horario cada 3 horas intenta rearrancarla si se corta,
  aunque en este repositorio los horarios de GitHub casi nunca saltan (D-034).
- **Datos diarios:** `scripts/horario.js` calcula el último corte de las 08:00 de Madrid (con
  horario de verano); `descargar-bce.js` y `descargar-historicos.js` reutilizan lo publicado
  si se descargó después de ese corte.
- **Consecuencia:** el BCE publica hacia las 16:00; sus tipos del día aparecen en la web a las
  08:00 del día siguiente.
- **Descartado:** tarea programada de Claude cada 15 minutos (unas 96 sesiones al día, del orden
  de 10 $ diarios; y la sesión creada sin conector no tenía la herramienta de GitHub). La tarea
  horaria de D-034 se ha borrado.
- **Riesgos:** si una vuelta del reloj falla, la cadena se corta hasta que se relance (Actions →
  «Reloj» → Run workflow, o pidiéndoselo a Claude). GitHub puede limitar el uso continuo de
  Actions si lo considera abusivo.

## D-042 · 2026-11-27 · Ajuste · Análisis de estados financieros: ratios nuevos, rangos, comparación e informe
- **Decisión (Aritz):** se añaden tesorería ((disponible + inversiones financieras a corto) / PC),
  endeudamiento (pasivo / patrimonio neto), solvencia (activo / pasivo) y deuda financiera /
  EBITDA. Liquidez, ROA, ROE y margen neto ya existían y se mantienen. Cada ratio muestra su
  nombre con la fórmula, el **rango recomendado**, la valoración y un comentario.
- **Rangos (P-026):** referencias generales de manuales de análisis financiero, con la tabla de
  la ficha `ratios-analisis-financiero.md`. Dependen del sector y del tamaño y **no son
  criterios de ningún banco**. ⚠️ Pendiente de verificar con medias sectoriales (Central de
  Balances del Banco de España).
- **Pasivo** = activo total − patrimonio neto (pasivo exigible). El campo «Fondos propios» pasa a
  llamarse «Patrimonio neto», el dato que piden los ratios nuevos.
- **Comparación entre años:** cada ratio muestra los dos años, la evolución (p. p. en los
  porcentajes) con ▲▼ y un comentario. En endeudamiento, DFN/EBITDA y deuda/EBITDA, bajar es
  mejorar (color invertido, como los costes, D-013). Los comentarios y el informe se generan con
  reglas fijas a partir de los cálculos; no los redacta una IA.
- **Informe:** resumen (cuántos ratios están dentro, en vigilancia y fuera de rango; puntos
  fuertes y débiles; evolución), conclusión, tablas por bloque con rango y valoración, y aviso.
  Se descarga en Markdown o se imprime (también como PDF) desde el navegador; no sale de él.

## D-043 · 2026-11-27 · Ajuste · Buscador de empresas en fuentes externas
- **Decisión (Aritz):** en Operativa (y en la barra «/») hay un «Buscador de empresas» que, a partir
  del nombre o el NIF, abre la búsqueda en **eInforma, Axesor, BORME (BOE), CNMV y Registradores**
  en una pestaña nueva.
- **Sin integración de datos:** eInforma y Axesor son servicios de pago con contrato; su API
  necesita credenciales (no pueden ir en una web estática, AGENTS §6) y sus condiciones no
  permiten republicar sus datos en una web pública. Tampoco se hace *scraping*. La web no
  descarga ni guarda nada: solo prepara enlaces.
- **Cómo:** como no se han encontrado documentados los parámetros de búsqueda por URL de estas
  webs, el botón abre el buscador de la fuente y copia el término al portapapeles para pegarlo.
  Con un CIF válido (dígito de control comprobado) se añade el enlace directo a la ficha de
  eInforma por NIF. ⚠️ Pendiente de verificar en el navegador cada dirección y la de la ficha.
- **Privacidad:** lo escrito solo sale del navegador al pulsar un enlace y llega a la web
  elegida. La interfaz avisa de no buscar empresas clientes de la entidad: para eso están los
  accesos corporativos del banco.


## D-044 · 2026-11-27 · Ajuste · Zona «Tipos de interés» y sección de operativa de tipos
- **Decisión (Aritz):** nueva zona de portada «Tipos de interés (Interest rates)» **debajo de
  Noticias**, de modo que Noticias, Tipos de interés, Divisas y Renta variable y renta fija forman
  un bloque de dos columnas (en móvil: Noticias, Tipos de interés, Divisas, Renta variable y renta fija).
  Y una sección nueva en Operativa con los cálculos de tipos de interés.
- **Zona (solo fuentes oficiales, sin claves):**
  - Bancos centrales: BCE (DFR, MRO, MLF), Reserva Federal (objetivo de fondos federales, límites
    inferior y superior, FRED DFEDTARL/DFEDTARU) y Banco de Inglaterra (Bank Rate, IADB IUDBEDR),
    con el último cambio en pb y la fecha desde la que está vigente.
  - Mercado monetario: €STR, Euribor 1, 3, 6 y 12 meses (media mensual, BCE FM), Euribor 12 meses
    del Banco de España (índice hipotecario oficial), SOFR (FRED) y SONIA (IADB IUDSOIA), con el
    cambio en pb frente al dato anterior.
  - Cada bloque muestra la etiqueta de cada fuente; cada nombre abre la serie en Históricos.
  - El **Euribor diario no se publica**: es un dato con licencia de EMMI. Se usa la media mensual oficial.
  - Comprobado el 2026-11-27 desde Actions: las 10 series nuevas descargan; el Euribor 12 meses del
    BCE de octubre de 2026 (3,2386 %) coincide con el del Banco de España (3,239 %).
- **Categoría nueva `tipos-interes`** («Tipos de interés»), con color fijo `--cat-tipos-interes`:
  #E3B98C (oscuro) y #87501C (claro), ambos ≥ 4,5:1 sobre los fondos (test de contraste). También
  etiqueta noticias (palabras clave en la tabla de abajo).
- **Operaciones nuevas** (patrones P-027 a P-031, referencias de LibreOffice):
  - Saldo medio y liquidación de una cuenta: método hamburgués por fecha valor, con números
    comerciales, intereses acreedores y deudores y retención.
  - Depósito a plazo fijo: pago al vencimiento o liquidación periódica, con TAE.
  - Interés simple, compuesto y continuo.
  - Equivalencia de tipos: Act/360 ↔ Act/365, descuento ↔ interés, TIN ↔ TAE.
  - Tipo de interés real (Fisher).
  - Tipo forward implícito y FRA.
  - Intereses de demora: legal del dinero, Ley 3/2004 (MRO + 8 p. p.) o pactado.
- **Campos nuevos de la interfaz:** `fecha` (dd/mm/aaaa) y `lineas` (texto de varias líneas; lo
  interpreta la operación, p. ej. los movimientos «fecha; importe; concepto»).
- ⚠️ **Pendiente de verificar:**
  - el interés legal del dinero de 2026 (3,25 % por defecto);
  - el tipo de retención (19 % por defecto).
  Los dos son editables. El MRO por defecto de la demora comercial (2,15 %) es un ejemplo: el
  vigente está en la zona.

## D-045 · 2026-11-27 · Ajuste · Saldo medio: revisión del cálculo e importación de extractos
- **Decisión (Aritz):** revisar los cálculos del saldo medio y poder cargar los datos desde un
  Excel o un CSV, en vez de escribirlos a mano. Los archivos no llevan número de cuenta ni titular.
- **Revisión del cálculo** (P-027, sin cambios en la fórmula):
  - Se mantiene la definición: saldo medio = Σ(saldo × días) / días del periodo; días naturales
    con inicio y fin incluidos; cada dato cuenta desde su fecha valor.
  - Cambios:
    - la liquidación se redondea al céntimo como en un extracto (P-008): brutos, retención sobre
      los brutos redondeados e intereses deudores (referencias con `REDONDEAR` en LibreOffice);
    - lo anterior al inicio forma el saldo de apertura y lo posterior se ignora, con aviso (antes daba error);
    - el orden de las líneas ya no importa (orden estable por fecha);
    - nuevo resultado «Días en descubierto».
  - Datos **por saldos** («fecha; saldo desde ese día»), además de por movimientos; los dos
    caminos dan lo mismo (test).
- **Importación** (`web/js/lib/extracto.js`, sin dependencias):
  - Formatos:
    - .xlsx: es un ZIP que se abre con `DecompressionStream` del navegador; se lee la primera hoja
      y las fechas como número de serie de Excel;
    - .csv: «;», «,» o tabulador, con UTF-8 o Windows-1252;
    - el .xls antiguo no se admite (se pide guardarlo como .xlsx o .csv).
  - Lectura de la tabla:
    - se busca la cabecera (se saltan las filas de preámbulo);
    - columnas «Fecha valor» o «Fecha», «Importe» o «Cargo»/«Abono», y «Saldo»;
    - un extracto en orden descendente se ordena por fecha;
    - las filas de totales se ignoran;
    - con saldos, se deduce el saldo inicial y se comprueba que cuadren;
    - se propone un periodo de meses completos.
  - Plantilla CSV descargable con el ejemplo de la ficha.
- **Privacidad:** solo se leen fecha, importe y saldo. El concepto, el preámbulo (donde suelen ir
  la cuenta o el titular) y cualquier otra columna nunca llegan al formulario. El archivo se lee
  en el navegador y no se envía ni se guarda.

## D-046 · 2026-11-27 · Ajuste · Las operaciones se piden con la versión publicada (sin caché vieja)
- **Problema:** tras publicar la importación de extractos (D-045), Aritz no la veía.
  - El código estaba publicado, pero cada operación se carga al abrirla, después de la página.
  - GitHub Pages deja que el navegador guarde los archivos 10 minutos, y Ctrl+F5 no renueva lo
    que se carga más tarde.
  - El navegador seguía usando la versión anterior de la operación.
- **Solución:**
  - La publicación escribe el commit en `<meta name="version">` de `web/index.html`.
  - La interfaz pide cada operación con `?v=<commit>`; cada publicación nueva usa una dirección
    nueva y el navegador no puede servir la antigua.
  - En local y en los tests no hay versión.
- **Tras publicar:** basta con recargar la página (Ctrl+F5) para ver los cambios de las operaciones.

## D-047 · 2026-11-27 · Ajuste · Saldo medio: casillas para elegir qué tipos y retención se aplican
- **Decisión (Aritz):** poder decidir qué se tiene en cuenta en la liquidación. Hay tres casillas,
  marcadas por defecto: intereses acreedores, intereses deudores y retención. Cada una muestra su
  tipo solo si está marcada; lo desmarcado cuenta como 0 y su línea desaparece del resultado.
- La retención solo se aplica si también se aplican intereses acreedores. Sin ningún tipo, la
  operación da el saldo medio y los números comerciales, sin liquidación.

## D-048 · 2026-11-30 · Ajuste · El reloj no se corta por un error puntual de GitHub
- **Problema:** las noticias se quedaron sin actualizar desde las 05:00 (hora de Madrid) del 30 de
  noviembre.
  - A las 04:15 UTC, GitHub respondió «HTTP 502» al lanzar la publicación.
  - El paso falló y el siguiente tic no llegó a programarse, así que la cadena del reloj (D-041)
    se paró.
  - El horario de rearranque (cada 3 horas) no saltó, como ya pasaba antes (D-034).
- **Solución:**
  - Cada lanzamiento se reintenta (6 y 8 intentos, con espera creciente).
  - El siguiente tic se programa siempre (`if: always()`), aunque falle la publicación.
  - El horario de rearranque pasa a cada hora.
  - Cada publicación de `pages.yml` comprueba si hay algún tic en marcha o en cola y, si no,
    vuelve a lanzar el reloj (trabajo `vigilar-reloj`). Así, cualquier fusión a `main` lo rearranca.
- El 30 de noviembre se relanzaron a mano la publicación y el reloj.

## D-049 · 2026-11-30 · Ajuste · Fuera Noticias; Divisas a todo el ancho con más contenido
- **Decisión (Aritz):** quitar las noticias de la terminal y hacer más grande Divisas. Lo que se
  muestra en la portada de Divisas lo elige Claude.
- **Portada nueva:**
  - Divisas a todo el ancho arriba.
  - Debajo, Renta variable y renta fija (sigue justo bajo Divisas, D-040) y Tipos de interés.
  - En móvil: Divisas, Renta variable, Tipos de interés.
- **Contenido de Divisas:**
  - Cinta de cotizaciones contra el euro: USD, GBP, JPY, CHF, CNY, AUD y CAD.
  - Gráfica del par elegido (EUR/USD, EUR/GBP, EUR/JPY, EUR/CHF y EUR/CNY) con el widget
    `symbol-overview` de TradingView, con la etiqueta «tiempo real (indicativo)».
  - Tabla de tipos de referencia del BCE (9 divisas) con la variación diaria.
  - Conversor rápido con el tipo BCE (P-008).
  - Accesos a Conversión BCE, Seguro de cambio, Escenario de tipo de cambio y al panel completo
    (majors y calendario).
- **Noticias:**
  - Se retiran la zona, el panel y la descarga en la publicación.
  - `scripts/descargar-noticias.js`, sus fuentes y sus tests se conservan por si se recuperan.
  - El etiquetado de categorías sigue en `decisiones.md`.

## D-050 · 2026-12-01 · Ajuste · Importar todos los datos de cualquier operación desde Excel o CSV
- **Decisión (Aritz):** en Operativa, poder cargar un fichero externo que rellene TODOS los datos
  de la operación.
- **Cómo:** todas las operaciones (no solo el saldo medio) tienen «Importar datos (Excel o CSV)».
  - **Plantilla:** CSV con «;» y una fila por campo («Campo; Descripción; Valor»), generada con los
    valores actuales del formulario. Sirve para rellenarla en Excel y también para guardar y
    recuperar un caso.
    - La descripción indica la unidad, las opciones válidas, el formato de fecha o «sí | no».
    - Los campos de varias líneas (movimientos, series) van en una fila por línea.
  - **Hojas propias:**
    - dos columnas «nombre del campo; valor», con el nombre como id o como etiqueta del formulario,
      sin tildes, mayúsculas ni lo que va entre paréntesis;
    - o los nombres en una fila y los valores debajo.
    - Lo que no corresponde a ningún campo se ignora, con aviso. Los campos que no vienen conservan
      su valor.
  - **Balances:** en el análisis de estados financieros, «concepto; año actual; año anterior»
    rellena los dos ejercicios y marca la comparación (`dosAnios`).
  - **Excel:** se reconocen las celdas con formato de fecha y de porcentaje (un 5 % no se lee como
    0,05). Las selecciones admiten el valor o la etiqueta, y las casillas «sí/no».
  - **Saldo medio:** si el archivo no trae nombres de campo, se lee como extracto de cuenta (D-045).
- **Privacidad:** todo ocurre en el navegador. No se envía ni se guarda nada, y solo se leen las
  filas cuyo nombre coincide con un campo (p. ej., el nombre de la empresa de una hoja se ignora).
- Proyecciones, que reutiliza el formulario de las operaciones, no muestra el importador.

## D-051 · 2026-12-01 · Ajuste · Todos los archivos de la web se piden con la versión publicada
- **Problema:** tras publicar el importador (D-050), Aritz no lo veía en Operativa hasta pasados
  unos minutos.
  - El navegador guarda hasta 10 minutos los scripts de la página (no solo los de las
    operaciones, que ya se versionaban, D-046).
  - En el móvil no hay recarga forzada.
- **Solución:** al publicar, `pages.yml` añade `?v=<commit>` a las hojas de estilo y scripts de
  `index.html` y a todas las importaciones relativas entre módulos. Cada publicación nueva usa
  direcciones nuevas: basta con una recarga normal.
  - Comprobado en local con el sitio compuesto: ningún .js ni .css se pide sin versión y el
    importador funciona.

## D-052 · 2026-12-01 · Ajuste · Operación «Coberturas por tramo: garantías y riesgo de cambio»
- **Decisión (Aritz):** nueva operación en Empresas para el análisis de riesgos. Por cada tramo de
  una operación, calcula qué cobertura de garantías tiene y qué colchón por tipo de cambio necesita.
  Aritz eligió las dos cosas y el colchón calculado con la volatilidad histórica.
- **Cálculo (P-032, referencias de LibreOffice):**
  - Exposición en EUR al tipo de referencia.
  - Movimiento adverso lognormal exp(z·σ·√T): z al 99 % (o al 95 %), σ es la volatilidad anual
    del par y T el plazo del tramo, con un horizonte máximo (12 meses por defecto).
  - Garantía admisible = valor × (1 − recorte). Si está en la misma divisa que el tramo se mueve
    con él; si está en otra divisa distinta del euro se estresa a la baja.
  - Resultados: cobertura, descubierto y garantía adicional del mismo tipo para el objetivo, con
    semáforo frente al objetivo que elige el usuario (no un criterio de ninguna entidad).
- **Datos:** la operación carga los tipos BCE del día y la volatilidad del último año (P-006,
  Históricos) para USD, GBP y JPY. Se pueden cambiar y añadir otras divisas.
- **Recortes por defecto** (⚠️ Pendiente de verificar; orientativos y editables):
  - efectivo 0 %, deuda pública 2 % y acciones de índice principal 15 %: CRR art. 224;
  - hipoteca 30 % y garantía personal 100 %: convenciones generales.
  - No son criterios internos de ninguna entidad (AGENTS §2).
- Ficha `empresas/coberturas-garantias-y-tipo-de-cambio.md`. Los tramos también se importan con la
  plantilla de la operación (D-050).

## D-053 · 2026-12-01 · Ajuste · Buscador de empresas: explorar por sector (CNAE), provincia y segmento
- **Decisión (Aritz):** en el buscador de empresas, elegir sector (CNAE), provincia y segmento
  (por facturación) y ver un listado de hasta 100 empresas, actualizado cada día. Al pulsar el
  nombre hay dos opciones: su web y una página con sus datos de contacto.
- **Fuente (elegida por Aritz: las dos opciones):**
  - Ninguna fuente gratuita y abierta da nombres de empresas por CNAE, provincia y facturación. Las
    que lo hacen (eInforma, Axesor, SABI, Registradores) son de pago y no permiten publicar sus
    listados en una web pública, y raspar sus webs va contra AGENTS §3 y D-043.
  - **Listado diario de Wikidata** (CC0), descargado a partir de las 08:00 de Madrid (D-041):
    empresas con sede en España con sector (P452 → código NACE P4496 = CNAE a nivel de sección y
    división), facturación en euros (P2139), empleados (P1128) o web (P856). La provincia sale
    del código INE del municipio de la sede (P159 → P772). Se descartan las empresas disueltas
    (P576).
    - Sondeo del 2026-12-01 desde Actions: unas 38.900 empresas españolas; 2.321 con sector,
      13.479 con web, solo 132 con facturación y 363 con empleados.
    - Primera descarga real (2026-12-01): 1.876 empresas utilizables (1.204 con sector, 976 con
      provincia, 433 con facturación, 639 con empleados y 1.286 con web).
    - Por eso el filtro de segmento apenas tiene datos en este listado, y Wikidata cubre sobre
      todo empresas conocidas. La interfaz lo advierte.
  - **Tu archivo (.xlsx o .csv):** columnas Nombre/Razón social, CNAE, Provincia, Facturación
    (o «Importe neto de la cifra de negocios»; si viene «en miles», se multiplica), Empleados y
    Web. Se lee y se filtra en el navegador; no se envía ni se guarda.
- **Segmentos:** umbrales de la Recomendación 2003/361/CE por facturación: micro < 2 M€,
  pequeña 2–10 M€, mediana 10–50 M€, grande 50–250 M€ y gran corporación > 250 M€ (más allá de
  la recomendación). Sin facturación, se usan los empleados con los umbrales de la UE (< 10, < 50,
  < 250) y 1.000 para gran corporación. Es un criterio público, no el de ninguna entidad.
- **Listado:** hasta 100 empresas, de mayor a menor facturación, con el total que cumple el filtro.
  - El nombre despliega dos opciones: «Ir a su página web» (P856 o la columna Web, solo
    http/https) y «Datos de contacto (eInforma)», que abre su buscador y copia el nombre, como en
    D-043.
- **Etiquetas (AGENTS §7):**
  - «datos abiertos (Wikidata, CC0)» y «tu archivo: <nombre>»;
  - Wikidata no es un organismo oficial, por eso no se usa «referencia oficial».

## D-054 · 2026-12-01 · Ajuste · Buscador de empresas: tercera fuente, los actos inscritos del BORME
- **Decisión (Aritz: «pues vamos con borme»):** añadir al explorador de D-053 las sociedades con
  actos inscritos en el BORME, la única fuente oficial, gratuita y abierta con nombres de empresas
  por provincia.
- **Formato (sondeo del 2026-12-01 desde Actions):** la API de datos abiertos del BOE
  (`/datosabiertos/api/borme/sumario/AAAAMMDD`, JSON) da cada día hábil un item por provincia del
  Registro Mercantil en la Sección Primera, con su XML estructurado: un `<p class="articulo">` por
  anuncio («número - NOMBRE SOCIEDAD.») y un `<p class="parrafo">` con los actos.
- **Qué se guarda (datos/borme.json):** nombre de la sociedad, provincia del registro, fecha, tipo
  de acto (constitución, cambio de cargos, de domicilio, de capital, de objeto, fusión, disolución,
  concurso) y el CNAE solo si el anuncio lo escribe. Enlace al boletín de la provincia en el BOE.
  - **Nunca se guardan nombres de personas** (administradores, socios, apoderados): están en el
    texto, pero no se copian. Solo se guardan nombres que terminan en una forma de sociedad (SL,
    SA, cooperativa…), y así se excluyen los empresarios individuales.
  - Las sociedades con «Extinción» se quitan del listado.
- **Ventana:** tres semanas (21 días naturales, unos 15 boletines), móvil. Primera descarga real
  (8 boletines): unos 2.000–2.800 anuncios de sociedades por boletín, 15.945 sociedades (3.867
  constituciones, 848 con CNAE en el anuncio) y 3,3 MB; con 30 días pasaría de 6 MB, por eso
  se acorta la ventana y se publica en formato compacto (sin campos vacíos; del boletín solo su
  identificador). En la primera publicación a partir de las 08:00 (D-041) se revisan
  hoy y ayer; el resto del día solo se completan los días que falten (12 como mucho por
  publicación, con pausas entre peticiones). Si el BOE falla, se reutiliza lo publicado; nunca
  para la publicación.
- **Límites:**
  - El BORME no publica la facturación: con esta fuente no se filtra por segmento y el orden es
    del acto más reciente al más antiguo.
  - El sector solo aparece si el anuncio cita el CNAE: en la primera descarga, el 5 % de las
    sociedades (848 de 15.945). Filtrar por sector con esta fuente deja fuera a casi todas.
  - La provincia es la del Registro Mercantil, que coincide con la del domicilio social. Los
    títulos con artículo al final («PALMAS (LAS)») se ponen en su forma corriente.
- **Interfaz:** fuente «Altas y cambios en el BORME (3 semanas)», casilla «Solo sociedades nuevas
  (constituciones)» y, por empresa, «Anuncio en el BORME» además de las dos acciones de D-053.
- **Reutilización:** condiciones del aviso legal del BOE (citar la fuente, no alterar el
  contenido). Etiqueta (AGENTS §7): «datos abiertos (BOE – BORME)» con el rango de fechas.

## D-055 · 2026-12-04 · Ajuste · Informe en todas las operaciones de Operativa
- **Decisión (Aritz):** todas las operaciones de Operativa pueden sacar un informe.
- **Qué lleva** (se construye solo, con lo que hay en pantalla al pulsar «Generar informe»):
  - título, categoría, fecha y hora, etiqueta del dato si la hay (p. ej. referencia BCE) y la
    descripción de la operación;
  - **datos de entrada** visibles, por grupo, tal como se interpretan (porcentajes, importes con
    su unidad, opciones con su texto, casillas Sí/No); los campos de varias líneas (movimientos,
    tramos, divisas) van completos en un anexo;
  - **resultados**, por grupo, con su valoración (semáforo en texto) y sus notas (rango, año
    anterior, comentario) solo si alguna fila las tiene;
  - convenciones (base, periodicidad, nominal/efectivo, comisiones), avisos, la tabla completa
    (cuadro de amortización, tramos…) y, en Estados financieros, su análisis por reglas (D-042),
    que pasa a formar parte de este informe único;
  - aviso «Herramienta de estudio; resultados orientativos» y que se genera en el navegador.
- **Formato:** el de D-042: en pantalla, «Imprimir o guardar en PDF» (texto oscuro sobre
  blanco, tablas sin cortar filas) y «Descargar informe (.md)». Nada sale del navegador.
- **Cálculo:** el informe no calcula nada: reúne lo que ya calcula y prueba cada operación. Hay
  un test por operación con sus valores por defecto que comprueba que aparecen todos los campos
  visibles y todos los resultados.

## D-056 · 2026-12-04 · Ajuste · Estructurador de financiación (Operativa → Empresas)
- **Decisión (Aritz):** calculadora nueva «Estructurador de financiación: tramos, coberturas y
  rentabilidad»: dimensiona los tramos, comprueba los covenants con semáforos, pone precio con
  margin ratchet, añade el IRS y calcula la TIR y el RAROC del banco. Patrón P-033
  (`operativa/lib/estructuracion.js`), operación `estructurador-financiacion` y ficha ES/EN
  `conocimiento/empresas/estructuracion-financiaciones(.en).md`.
- **Interfaz propia** (`web/js/ui/estructurador.js`, `interfaz: 'estructurador'`): flujo guiado
  en 4 pasos con barra de progreso (① Empresa → ② Tramos → ③ Precio y coberturas → ④ Resultado),
  recálculo en vivo, alerta roja en lenguaje natural, «✨ Proponer estructura», escenarios Base /
  Pesimista / Optimista con ajustes editables, deslizador + número + ↺ + punto de «cambiado» en
  cada dato, series «Igual todos los años / Año a año» con acciones rápidas, presets y curva del
  Euríbor, tramos dinámicos (➕ tramo, ➕ RCF), rejilla editable, guardar en localStorage,
  comparar dos escenarios, exportar/importar JSON, CSV e informe (D-055). En vista normal se ven
  los 4 KPIs y el paso; en pantalla grande, además, el calendario con semáforos y 3 gráficas SVG.
  La operación mantiene campos de formulario con los datos principales para la plantilla (D-050),
  el informe (D-055) y los tests comunes.
- **Decisiones de modelo** (todas editables en `defaults`):
  - Importes en M€; tipos nominales anuales; interés sobre el saldo al inicio de cada periodo;
    base 30/360 por defecto (Act/360 y Act/365 con días reales); periodicidad anual por defecto.
  - **EBITDA:** el año 1 de la financiación usa el EBITDA del último cierre (10) y la proyección
    10,5…13 cubre los años 2 a 7. Es la lectura que reproduce los números del enunciado (DSCR año
    1 = 1,26x, margen 2,75 % / 2,50 % / 2,00 % en los años 1, 3 y 5). Se puede cambiar año a año.
  - **Ratchet:** margen del año t con el DFN/EBITDA al cierre de t − 1 (año 1: deuda inicial menos
    caja sobre EBITDA año 0); retardo 0 opcional. Con la rejilla por DSCR, siempre retardo 1.
  - **DSCR** = CFADS / (intereses + principal sin el bullet): el bullet se refinancia; ese año se
    muestra el DFN/EBITDA al vencimiento. Impuestos = t × (EBITDA − D&A − intereses), mínimo 0.
  - **Deuda máxima** = mín(múltiplo × EBITDA año 0 + caja; VA de CFADS / DSCR mínimo − VA de los
    intereses de los bullet + bullets), descontando al tipo medio de la estructura (37 M€ en el
    ejemplo, limita el múltiplo).
  - **Semáforos:** 🟢 holgura de más del 10 % sobre el límite, 🟡 cumple justo, 🔴 incumple.
  - **TIR del banco:** flujos −entregado y servicio + comisiones periódicas; efectiva anual.
  - **RAROC** = (intereses + comisión de apertura / plazo + comisiones periódicas − (Euríbor +
    diferencial) × deuda − PD × LGD × deuda − opex × deuda) × (1 − impuesto) / (% capital × deuda
    al inicio del año). El ingreso del swap (spread × nocional) se muestra aparte y no entra.
  - **IRS:** nocional = % cubierto × deuda viva (o fijo); coste neto para el cliente = nocional ×
    (tipo swap − Euríbor).
  - **Proponer estructura:** alarga el plazo del primer tramo amortizable hasta el vencimiento del
    bullet (o 15 años); si no basta, pasa importe del A al B de 0,5 en 0,5 M€.
- **Parámetros del banco** (coste de fondos, PD, LGD, opex, capital, coste de capital): de ejemplo
  y orientativos, no son los de ninguna entidad. ⚠️ Pendiente de verificar con la metodología de
  cada banco.
- **Verificación:** calendario y TIR en LibreOffice (`referencias.fods`, bloque `estr_*`):
  entregado 34,65; devuelto 43,83; DSCR1 1,26x; ICR1 5,6x; TIR 5,02 %; RAROC1 15,4 %; con A a 6
  años, DSCR1 1,14x.
- **Idiomas:** la web no tiene conmutador ES/EN; la ficha tiene versión inglesa y la interfaz va
  en español con el término inglés en las etiquetas clave (AGENTS §9).
- **Privacidad:** los escenarios se guardan solo en el navegador (localStorage, con try/catch);
  el JSON se exporta e importa en local. Nada se envía.

## D-057 · 2026-12-07 · Ajuste · Análisis de sensibilidad en el estructurador
- **Decisión (Aritz):** el estructurador (D-056) incluye las tres herramientas de sensibilidad:
  tornado, tabla de dos variables y punto de ruptura.
- **Cálculo:** no hay fórmulas nuevas. Cada punto es un `calcularEstructura` con un supuesto
  movido (`aplicarChoque`, P-033), encima del escenario elegido (Base, Pesimista u Optimista).
  - Variables: EBITDA (± % de los años de la financiación; el año 0, último cierre, no cambia),
    Euríbor (± pb, antes del suelo), capex (± %), margen de la rejilla (± pb en todas las filas),
    plazo del primer tramo amortizable (± años), coste de fondos (± pb) y PD (± %).
  - Resultados: DSCR mínimo e ICR mínimo (semáforo = el peor año), TIR del banco y RAROC del año
    1 (semáforo frente al coste de capital).
  - **Tornado:** −paso y +paso de cada variable, ordenado por la distancia entre el valor más alto
    y el más bajo de {bajada, base, subida}. Pasos por defecto: EBITDA ±10 %, Euríbor ±100 pb,
    capex ±20 %, margen ±25 pb, plazo ±1 año, coste de fondos ±25 pb, PD ±50 %; editables (0 =
    fuera del tornado).
  - **Tabla de dos variables:** por defecto EBITDA (−20 %…+10 %) × Euríbor (−100…+200 pb) con el
    DSCR mínimo; variables, valores (hasta 12 por eje) y resultado editables; exportable a CSV.
  - **Punto de ruptura:** bisección sobre el choque hasta que algún covenant activo incumple
    (EBITDA a la baja hasta −99 %; Euríbor al alza hasta +20 p.p.; capex al alza hasta +1.000 %).
    Da el último choque que todavía cumple y el covenant y año que fallan primero.
- **Dónde se ve:** el punto de ruptura, en ④ Resultado; las tres herramientas, en pantalla grande
  (sección «🎯 Análisis de sensibilidad»). Se recalcula con 150 ms de retardo para no frenar los
  deslizadores. Los ajustes viven en `defaults.sensibilidad` y se guardan con el escenario.
- **Verificación:** LibreOffice (`referencias.fods`): bloque con EBITDA −10 % y Euríbor +1 p.p.
  (DSCR mínimo 1,035x, TIR y RAROC) y el punto de ruptura despejado del DSCR del año 1 = 1,20x
  (EBITDA −3,5007 %, Euríbor +0,7896 p.p., capex +13,128 %). El motor coincide a 1e-5.

## D-058 · 2026-12-07 · Ajuste · Análisis de sensibilidad como operación propia
- **Decisión (Aritz):** el análisis de sensibilidad del estructurador (D-057) tiene también su
  propio apartado en Operativa → Empresas, donde se introducen los datos y solo se hace el
  análisis: «Análisis de sensibilidad de una financiación: tornado, tabla y punto de ruptura»
  (`sensibilidad-financiacion`, ficha ES/EN `conocimiento/empresas/sensibilidad-financiaciones(.en).md`).
- **Se mantiene en el estructurador**, porque allí se ve junto al calendario y las gráficas. Los
  dos se enlazan: «🎯 Abrir solo el análisis de sensibilidad con estos datos» y «📐 Abrir en el
  estructurador completo» pasan la configuración por `sessionStorage` (misma pestaña, con
  try/catch; si no se puede, se abre con el ejemplo).
- **Interfaz:** `interfaz: 'sensibilidad'` reutiliza `web/js/ui/estructurador.js` en modo «solo
  sensibilidad»: sin pasos ni KPIs; los datos de la financiación en tres bloques plegables
  (Empresa, Tramos y covenants, Precio y banco), el escenario y la alerta del caso base arriba, y
  el análisis (punto de ruptura, tornado, tabla) siempre a la vista, con informe (D-055).
- **Cálculo:** el mismo motor (P-033, D-057); no hay fórmulas nuevas. La operación tiene los
  campos de datos del estructurador más los de la sensibilidad (resultado del tornado, pasos de
  cada variable, variables y valores de la tabla en la unidad de cada variable: %, pb o años),
  para la plantilla (D-050), el informe y los tests comunes. Test: los campos por defecto dan el
  punto de ruptura y la celda EBITDA −10 % × Euríbor +100 pb de LibreOffice.
- **Corrección:** la sección de sensibilidad pintaba «null» bajo el informe (append de un
  elemento vacío); ahora se filtran los vacíos.

## D-059 · 2026-12-07 · Ajuste · Importar datos desde un archivo en el estructurador y en la sensibilidad

- **Qué:** las dos interfaces propias (D-056, D-058) tienen arriba un bloque plegable «📥 Importar
  datos desde un archivo (Excel, CSV o JSON)», con «Descargar plantilla con los datos actuales
  (CSV)» y «Exportar todo (JSON)».
- **Excel/CSV:** se lee con el importador genérico (D-050): la plantilla «Campo;Descripción;Valor»
  o una hoja propia con el nombre de cada campo. **Solo se aplican los campos que trae el
  archivo** sobre la configuración actual (`op.aplicarCampos(cfg, valores, ids)`). Así no se
  pierden tramos extra, series año a año ni el IRS, que los campos del adaptador no recogen. Un
  campo con un valor no válido se avisa y conserva el valor actual. En la sensibilidad, los pasos
  y los valores de la tabla se leen en la unidad de cada variable (%, pb, años).
- **JSON:** la exportación del estructurador trae la configuración completa y la sustituye entera.
- **Privacidad:** el archivo se lee en el navegador (máx. 5 MB) y no se envía ni se guarda.
- **Tests:** la plantilla con los datos actuales devuelve los mismos KPIs; importar `importeA` y el
  DSCR conserva un tramo C y un capex año a año; en la sensibilidad, los pb y los % se convierten.

## D-060 · 2026-12-07 · Ajuste · Importar en el estructurador: ver qué cambia y no servir copias viejas

- **Problema:** Aritz importó un archivo y no vio cambiar los datos. En local el importador
  aplicaba bien CSV y .xlsx, así que se atacan las causas probables.
- **Caché:** `estructurador.js` se cargaba sin la versión publicada (D-046); tras una publicación,
  el navegador podía servir una copia vieja de la interfaz junto a la operación nueva. Ahora se
  importa con `?v=<versión>`, como la operación.
- **Mensaje:** antes decía «30 de 30 campos leídos» aunque el archivo trajera los mismos valores
  (por ejemplo, si se sube sin guardar los cambios de Excel). Ahora lista cada dato cambiado,
  «Tramo A: importe: 20 → 30». Si no cambia nada, lo dice y recuerda guardar el archivo antes de
  subirlo.
- **Excel en inglés:** abre la plantilla «;» con cada fila en una sola celda; al guardarla como
  .xlsx, esas filas se vuelven a separar por «;» (`separarCeldasUnicas`, sirve para todas las
  operaciones).

## D-061 · 2026-12-09 · Ajuste · Gráfico avanzado de TradingView y «Mis líneas» que se guardan

- **Qué:** el panel de Renta variable y renta fija tiene dos pestañas nuevas, con botones en la
  portada.
  - **Gráfico avanzado:** el widget `advanced-chart` de TradingView, en el mismo iframe aislado
    (D-019). Tiene velas, temporalidades, barra de dibujo, indicadores, buscador de símbolos y
    hora de Madrid. Los símbolos están en `lib/mercados.js` (`SIMBOLOS_GRAFICO`): los índices,
    los bonos a 10 años de EE. UU., Alemania y España, y el EUR/USD. ⚠️ Pendiente de verificar
    en la web publicada que el widget carga (desde el entorno de desarrollo no se llega a
    TradingView).
  - **Mis líneas:** gráfico SVG propio con línea de tendencia, horizontal, vertical, canal
    paralelo, retroceso de Fibonacci, rectángulo, medir y texto. Cada línea tiene opciones de
    color, grosor, estilo, extender, mostrar valores, nombre, ocultar y borrar. Hay imán,
    deshacer, «ocultar todas» y ajuste fino de cada punto.
- **Por qué dos:** el widget de TradingView no guarda dibujos y lo que pasa dentro de su
  iframe no se puede leer desde la web. Además, no hay cotizaciones de acciones publicables
  gratis (D-035). Por eso las líneas que se guardan van en un gráfico propio. Sus datos son las
  series oficiales de `historicos.json` (bonos, tipos, divisas) o un CSV del usuario.
- **Guardado:** las líneas se guardan en `localStorage` (`mis-lineas:v1`) por fecha y valor, no
  por píxeles, así que no se mueven con el zoom. Los CSV subidos también se guardan para que el
  gráfico reaparezca. Hay copia de seguridad en JSON: exportar, e importar fusionando sin
  duplicar. Nada sale del navegador. Si no se puede guardar (modo privado, sin espacio), se
  avisa y se recomienda exportar.
- **Cálculos:** P-034 (`operativa/lib/tecnico.js`): recta y pendiente, canal paralelo,
  Fibonacci, medir e imán. Los tests comparan con LibreOffice (`tec_*`).
- **Explicado para tontos:** `web/js/lib/guia-graficos.js` tiene 64 explicaciones (qué es, para
  qué sirve, cómo se usa y ejemplo inventado), en seis bloques:
  - lo básico del gráfico;
  - cada botón de la barra de TradingView;
  - cada tipo de línea;
  - cada opción de línea;
  - los indicadores;
  - los conceptos (soporte, resistencia…).

  Cada herramienta y cada opción de «Mis líneas» lleva además su ayuda junto al botón. Hay una
  ficha nueva: `conocimiento/bolsa-inversion/graficos-y-lineas.md`.
- **Retrasos:** cada símbolo lleva su etiqueta («tiempo real (indicativo)» o «con retraso»);
  las bolsas europeas suelen ir con unos 15 minutos.

## D-062 · 2026-12-11 · Ajuste · SOFR y SONIA cada 15 minutos; el Euribor diario sigue fuera

- **Qué:** SOFR y SONIA ya no esperan a la descarga diaria de las 08:00 (D-041). En cada
  publicación (cada 15 minutos) se piden a la fuente oficial que las publica primero y los datos
  nuevos se añaden a la serie (`intradia` en `scripts/series-oficiales.js`, `aplicarIntradia` en
  `scripts/historicos.js`):
  - SOFR: API de mercados de la Fed de Nueva York (`/api/rates/secured/sofr/last/10.json`, sin
    clave). La historia sigue llegando de FRED una vez al día.
  - SONIA: IADB del Banco de Inglaterra, últimos 15 días.
- **Retraso:** como mucho unos 15 minutos (el reloj de D-041) más el medio minuto de la
  publicación desde que la fuente lo publica. Son tipos a un día que se fijan una vez al día con
  el dato del día hábil anterior: no hay un valor «en directo» que seguir durante la sesión.
  ⚠️ Pendiente de verificar los horarios: SOFR hacia las 08:00 de Nueva York (14:00 de Madrid);
  SONIA hacia las 09:00 de Londres (10:00 de Madrid).
- **Seguridad:** si la fuente intradía falla, se avisa en el registro y se sigue con lo que
  había; no toca `generado` ni `estado`, así que la descarga diaria no cambia. ⚠️ Pendiente de
  verificar con la respuesta real los campos del JSON de la Fed de Nueva York (`refRates`,
  `effectiveDate`, `percentRate`) y las condiciones de uso de ambas fuentes: desde el entorno de
  desarrollo no se llega a esos sitios; el registro de Actions muestra cada comprobación.
- **Web:** `historicos.json` se pide con `cache: 'no-cache'`. La zona «Tipos de interés» muestra
  «comprobado a las HH:MM» (hora de Madrid) en SOFR y SONIA.
- **Euribor:** no cambia. El Euribor diario es de EMMI y su uso necesita licencia (como fija el
  plan y D-044): se sigue usando la media mensual oficial del BCE y del Banco de España, y la
  zona enlaza a la web de EMMI para consultarlo. No hay Euribor a 2 meses: los plazos son 1
  semana, 1, 3, 6 y 12 meses.

## D-063 · 2026-12-11 · Ajuste · Advertencias que se cierran sin red externa

- **Decisión (Aritz):** cerrar las advertencias que no necesitan consultar fuentes externas.
- **Zona «Tipos de interés» que se actualiza sola:** cada 15 minutos con la página visible, y al
  volver a la pestaña si ya tocaba (`tocaRefrescar` en `web/js/lib/tipos.js`; un solo
  temporizador). Pide `historicos.json` revalidando con el servidor (`cargarHistoricos({ recargar:
  true })`); si falla, se queda lo que había. El pie dice a qué hora se comprobó.
- **GitHub Actions en Node 24** (fuera el aviso «Node.js 20 is deprecated» y los de `punycode` y
  `url.parse`, que venían de las propias acciones): `checkout@v6`, `setup-node@v6` (con
  `package-manager-cache: false`, no hay dependencias), `configure-pages@v6`,
  `upload-pages-artifact@v5` y `deploy-pages@v5`. Comprobado en el `action.yml` de cada versión
  que usan `node24`.
- **Se quita el ⚠️ del JSON del Banco de España:** la respuesta real se lee bien en cada descarga
  diaria desde el 2026-11-24 (D-026).
- **«Supuesto» en vez de «Pendiente de verificar»:** lo que depende de cada entidad no se puede
  verificar con una fuente; se mantiene el aviso, ahora como «ℹ️ Supuesto:» o «ℹ️ Valores de
  ejemplo». Afecta a póliza, factoring, confirming, avales, IVA del circulante, bono en fecha de
  cupón, rentabilidad total del índice y parámetros del banco del estructurador y de la
  sensibilidad (D-032, D-039, D-056 y D-058 quedan como supuestos). Así la lista de pendientes
  solo tiene lo que se puede cerrar con una fuente.
- **Siguen pendientes** (necesitan red externa o la web publicada): normativa (TAE en días/365,
  Ley 5/2019, interés legal 2026, CRR art. 224), bases del CNY y el NZD, Letras a interés simple,
  rangos de los ratios, composición de índices, bonos del Reino Unido, serie diaria del bono
  español, encuesta del BIS y los widgets de TradingView y enlaces de empresas en Pages.

## D-064 · 2026-12-11 · Ajuste · Advertencias comprobadas en las fuentes oficiales

- **Decisión (Aritz):** cerrar las advertencias que se pueden comprobar con fuentes oficiales.
  Para ello, esta sesión usa un entorno propio («Plataforma-Finanzas») con acceso a BOE, EUR-Lex,
  BIS, Banco de España, Tesoro, Banco de Inglaterra, Fed de Nueva York, EMMI, NZFMA, STOXX y BME.
- **Cerradas (se quita el ⚠️):**
  - **TAE con periodos iguales (1/m de año):** la Circular 5/2012 del Banco de España (anejo 7)
    admite expresar el año en «doce meses normalizados» de 365/12 días. Es conforme.
  - **Ley 5/2019:** art. 21.3 (sin suelo en tipo variable) y 21.4 (el interés remuneratorio no
    puede ser negativo). Ámbito (art. 2): préstamos a personas físicas con garantía sobre vivienda
    o para comprarla. El aviso de la hipoteca lo dice así.
  - **Retención del 19 %:** Ley 35/2006 del IRPF, art. 101.4 (capital mobiliario).
  - **Letras del Tesoro:** base 360; simple hasta un año natural, P = 100 / (1 + d·i/360);
    compuesta a más de un año, P = 100 / (1 + i)^(d/360) (Orden ETD/18/2022, art. 14). **Se
    corrige** la ficha, que decía base 365 para los plazos largos.
  - **NZD Act/365 fijo:** convenios de la NZFMA (mercado monetario y BKBM). Ya no avisa.
  - **Gilt:** IUDSNPY e IUDMNPY son las rentabilidades nominales a la par a 5 y 10 años (IADB).
  - **BIS 2025:** 9,6 billones de dólares diarios en abril de 2025 (+28 % frente a 2022).
  - **SOFR:** se publica hacia las 8:00 de Nueva York (14:00 de Madrid) con el dato del día
    hábil anterior. Sus condiciones de uso exigen un aviso fijo junto a los datos (`AVISO_SOFR`).
  - **SONIA (corrige D-062):** se publica a las 9:00 de Londres del día hábil siguiente solo
    para licenciatarios; gratis, en la IADB, «por las 10:00 del día hábil siguiente a su primera
    publicación». En la web se ve el dato de dos días hábiles antes y se dice así. Los datos de la
    IADB llevan la atribución de la Open Government Licence v3.0 (`AVISO_OGL`).
  - **Euribor:** EMMI lo publica hacia las 11:00; gratis solo con 24 horas de retraso, con
    registro y para uso no comercial; publicarlo exige licencia. Se mantiene fuera (D-062).
  - **Curva diaria española:** el Banco de España publica en BIEST la rentabilidad diaria del
    mercado secundario a 3, 5 y 10 años (`D_G0B1F0ZN`, `D_G0B1F0ZO`, `D_G0B1F0ZP`, tabla ti_1_3).
    Se añaden como `es3y`, `es5y` y `es10y`; la portada usa el 10 años diario. La prima de riesgo
    sigue con la media mensual del BCE (misma fuente para los dos países): el dato español es la
    media de las operaciones y el del Bundesbank una curva ajustada, no son comparables.
  - **Rangos y variantes de los ratios:** la Central de Balances publica medias por sector, no
    rangos recomendados; pasan a «ℹ️ Supuesto» con la sugerencia de comparar con ella.
- **Avisos de licencia en la web:** `aviso` en la serie → `historicos.json` → se muestra (en
  inglés, como lo piden las fuentes) en Tipos de interés, Históricos, Renta fija y Mis líneas.
- **Siguen pendientes:**
  - **Interés legal del dinero de 2026:** la última fijación en el BOE es la Ley 31/2022 (DA
    42.ª: 3,25 % para 2023) y los presupuestos están prorrogados; no se ha encontrado en la
    legislación consolidada una norma posterior. La tabla del Banco de España está en
    `clientebancario.bde.es`, fuera del acceso de este entorno.
  - **CRR art. 224:** EUR-Lex exige un desafío de AWS que el entorno no permite.
  - **CNY (SHIBOR):** la web del SHIBOR no responde desde el entorno.
  - **Composición de índices:** pendiente de una revisión propia con STOXX, BME y los demás
    proveedores.
  - **Pages:** widgets de TradingView y enlaces del buscador de empresas.

## D-065 · 2026-12-11 · Ajuste · Operativa plegable y paneles a pantalla completa

- **Decisión (Aritz):** ahorrar espacio en la portada.
- **Operativa:** cada categoría (FX, Empresas, Bolsa e Inversión, Real Estate, Tipos de interés…)
  es un grupo plegable (`<details>`). Al pulsar su nombre se despliegan sus operaciones; el título
  muestra cuántas tiene. Empiezan cerrados, salvo:
  - al filtrar, que se abren todos los grupos con resultados;
  - el de la operación abierta (por enlace, por la barra de búsqueda o desde Tipos de interés).
  Los grupos que abre el usuario se recuerdan mientras la página está abierta (no se guardan).
- **Divisas y Renta variable y fija:** el panel (`<dialog>`) ocupa ya toda la ventana en vez de
  una hoja centrada; el contenido se limita al ancho máximo de la web. Además del título, cada
  zona tiene un botón «Pantalla grande» que abre el panel.
- **Tipos de interés:** botón «Pantalla grande» con la misma mecánica que Operativa, Históricos y
  Proyecciones (Esc cierra). A pantalla grande los bloques se colocan en columnas.
- **Corrección:** `notaAvisos` devolvía `null` sin avisos y `Element.append` lo pintaba como texto
  «null»; ahora devuelve una cadena vacía.

## D-066 · 2026-12-14 · Ajuste · Modo pantalla completa del navegador

- **Decisión (Aritz):** además de ocupar toda la ventana (D-065), poder usar el modo pantalla
  completa del navegador, que oculta sus barras.
- **Dónde:** botón «Pantalla completa» en la cabecera de los paneles de Divisas y de Renta
  variable y fija, y en la zona de Tipos de interés (que se abre además a pantalla grande).
- **Cómo:** Fullscreen API sobre toda la página (`<html>`), no sobre el panel, para que los
  `<dialog>` y las zonas a pantalla grande se vean igual. Esc sale (lo gestiona el navegador);
  al cerrar el panel o la pantalla grande también se sale. El botón pasa a «Salir de pantalla
  completa» y lleva `aria-pressed` según el estado real.
- **Sin soporte** (p. ej. Safari en iPhone, que solo lo permite en vídeos): el botón no aparece y
  sigue funcionando la pantalla grande de D-065.

## D-067 · 2026-12-14 · Ajuste · Pantalla completa también en Operativa e Históricos

- **Decisión (Aritz):** el botón «Pantalla completa» de D-066 también en Operativa e Históricos.
- Mismo comportamiento que en Tipos de interés: abre la zona a pantalla grande y activa el modo
  del navegador. Esc o el mismo botón salen del modo (la zona sigue a pantalla grande); cerrar la
  pantalla grande sale de los dos.

## D-068 · 2026-12-14 · Ajuste · Pantalla completa también en Proyecciones

- **Decisión (Aritz):** el botón «Pantalla completa» de D-066 y D-067 también en Proyecciones y
  escenarios, con el mismo comportamiento (abre la zona a pantalla grande y activa el modo del
  navegador).

## D-069 · 2026-12-14 · Ajuste · Plantillas de importación con explicación de cada dato

- **Decisión (Aritz):** que las plantillas de todas las operaciones que admiten importar datos
  sean muy claras, con tres columnas: 1. **Dato a incluir**; 2. **Explicación del dato**;
  3. **Importe / dato**.
- **Dato a incluir:** la etiqueta del formulario con su unidad. Si dos datos se llaman igual (año
  actual y anterior, plazo en días o en meses), se añade lo que los distingue.
- **Explicación del dato:** qué es, de dónde sale y, si hace falta, un ejemplo
  (`operativa/operaciones/_explicaciones.js`, una por cada uno de los 281 campos; un test exige
  que no falte ni sobre ninguna). Debajo, el formato, generado según el tipo: importe en euros,
  porcentaje sin «%», fecha dd/mm/aaaa, opciones válidas, «sí»/«no», una fila por línea… En los
  datos que solo se usan con cierta opción, se dice cuándo. Las notas «⚠️ Pendiente de verificar»
  de la ayuda se copian.
- **Excel (.xlsx) además del CSV:** botón principal «Descargar plantilla … (Excel)», con cabecera
  fija en negrita, columnas anchas, texto ajustado, la columna del dato en amarillo y formato de
  texto (Excel no cambia «3,00» ni las fechas), apaisada y ajustada al ancho al imprimir. Se
  genera sin librerías (`web/js/lib/xlsx.js`: ZIP sin comprimir + XML) y se ha comprobado que la
  abren LibreOffice y openpyxl. El CSV sigue disponible; en él, las partes de la explicación van
  separadas por espacios (no todos los programas leen bien los saltos de línea dentro de una celda).
- **Compatibilidad:** se siguen leyendo las plantillas anteriores («Campo;Descripción;Valor» con
  el código del campo) y las hojas propias.
- Solo conocimiento general en las explicaciones; ninguna condición de una entidad concreta.

## D-070 · 2026-12-14 · Fase · RAROC de un préstamo, crédito o aval (Empresas)

- **Decisión (Aritz):** añadir en Operativa › Empresas el cálculo del RAROC de una operación de
  crédito.
- **Operación `raroc-operacion`** con un año tipo (importes anuales estables) para tres
  productos:
  - **préstamo:** todo dispuesto;
  - **póliza o línea de crédito:** saldo medio dispuesto, comisión de no disponibilidad y CCF
    sobre el no dispuesto;
  - **aval:** sin intereses, comisión de riesgo y CCF sobre el importe avalado.
- **Cálculo (P-035, `rarocOperacion`):** EAD; margen ordinario (intereses − coste de fondos +
  comisiones, con la apertura repartida entre los años del plazo); pérdida esperada PD × LGD ×
  EAD; capital = EAD × ponderación × ratio de capital (método estándar simplificado, ℹ️
  supuesto); remuneración opcional del capital al tipo sin riesgo; RAROC = beneficio después de
  impuestos / capital. Misma definición de beneficio que el RAROC del Estructurador (P-033).
- **Resultados:** RAROC con semáforo frente al coste de capital, valor añadido, y el tipo mínimo
  al cliente (o la comisión de riesgo mínima en un aval) con el que el RAROC iguala el coste de
  capital, más la cuenta de resultados y la exposición desglosadas.
- **Verificación:** referencias `rar_*` calculadas en LibreOffice Calc (préstamo, póliza, aval,
  tipo y comisión mínimos, capital remunerado); el test comprueba además que con el tipo mínimo
  el RAROC es exactamente el coste de capital.
- **Interfaz genérica:** `visibleSi.valor` admite ahora una lista de valores (p. ej. un campo
  que se muestra en préstamo y en póliza).
- Todos los parámetros son supuestos de estudio con ejemplos inventados; ninguno es de una
  entidad concreta.

## D-071 · 2026-12-14 · Corrección · Acciones en el gráfico avanzado de Mercados

- **Problema (Aritz):** en Mercados › Gráfico avanzado no se podían abrir los gráficos de las
  acciones.
- **Causa:** el selector del gráfico avanzado solo ofrecía índices, divisas y materias primas;
  las acciones de la composición de cada índice no estaban en él ni se podían enviar al gráfico
  desde Componentes. Comprobado con un navegador contra el widget de TradingView: con el símbolo
  de una acción (BME:SAN, NASDAQ:AAPL, XETR:SAP) el gráfico se pinta con normalidad, así que el
  fallo estaba en la web y no en el widget.
- **Corrección:**
  - el selector añade un grupo «Acciones · <índice>» por cada índice de
    `conocimiento/mercados/composicion-indices.json`, con todos sus valores;
  - en Componentes, cada fila tiene un botón «Velas» que abre ese valor en el gráfico avanzado,
    y el índice tiene «Abrir en el gráfico avanzado» y un enlace «Ver en TradingView ↗»;
  - bajo el gráfico, un enlace abre el mismo símbolo en tradingview.com por si el widget
    embebido no muestra algún mercado.
- ⚠️ Pendiente de verificar en la web publicada qué mercados carga el widget embebido para
  todos los valores (algunos datos llegan con retraso de 15 min o al cierre, según la bolsa).

## D-072 · 2026-12-15 · Fase · Botón «Preguntar a Claude»

- **Decisión (Aritz):** poder preguntar a Claude desde la plataforma con el plan de claude.ai que
  ya tiene, sin pagar la API. Acepta una excepción a «ningún dato sale del navegador».
- **Cómo funciona:**
  - hay un botón «Preguntar a Claude» en la barra superior, en cada apartado y en los paneles
    de Divisas y de Renta variable y fija;
  - abre un diálogo con la pregunta, el apartado cuyos datos de pantalla se incluyen y el texto
    exacto que se copiará, editable para que el usuario borre lo que no quiera compartir;
  - «Copiar y abrir Claude» copia el texto al portapapeles y abre `claude.ai/new` en una pestaña
    nueva con la pregunta precargada (`?q=`). Si el texto es largo, solo se copia y el usuario lo
    pega. «Solo copiar» no abre nada.
- **Qué se incluye:** el texto visible del apartado (o del panel o la operación abiertos), con
  el valor de cada campo y las tablas fila a fila. Lo plegado u oculto no se incluye.
- **Privacidad:** la plataforma no envía nada: sin `fetch`, sin claves y con la CSP sin cambios
  (`connect-src 'self'`). Un test lo comprueba. El texto solo sale cuando el usuario pulsa el
  botón y va a su propia cuenta de Claude. El diálogo recuerda no incluir datos de clientes ni
  condiciones internas de ningún banco. AGENTS.md §2 recoge la excepción.
- **Ninguna IA calcula:** el mensaje avisa de que los importes los ha calculado la plataforma y
  pide a Claude que explique el razonamiento.
- ⚠️ Pendiente de verificar que claude.ai sigue precargando la pregunta con `?q=`. Si no lo
  hace, el texto ya está copiado y basta con pegarlo.

## D-073 · 2026-12-18 · Fase · Resumen de fórmulas de asesoramiento en la Operativa

- **Decisión (Aritz):** añadir a la Operativa las 29 fórmulas del resumen de asesoramiento
  financiero, sin duplicar calculadoras: se amplían las que ya existían y se crean las que faltan.
- **Ampliadas (5):** Capitalización (A1-A2, fórmula visible); Equivalencia de tipos (A3-A5,
  nueva conversión ik ↔ TIN ↔ TAE con cualquier k); Tipo real (A8, Fisher despejando cualquiera de
  las tres variables); Seguro de cambio (D15, A = divisa cotizada y B = divisa base, más F − Tc);
  Bono precio ↔ rentabilidad (F20, modo curva r1…rN, nominal y tabla de flujos descontados).
- **Nuevas (12):** rentabilidad efectiva y TGR; varianza y desviación típica; esperanza de
  escenarios; distribución normal con campana (SVG propio, sin librerías); PIB por el gasto;
  fixing y diferenciales; ratios bursátiles; cupón corrido; Letras del Tesoro; rentabilidad de
  un fondo; cartera de dos activos; evaluador de fondos (Sharpe, Treynor, información).
- **Cómo se ven:** cada calculadora muestra nombre ES/EN, la fórmula, su tema (A-G) y dos
  enlaces: su ficha y la ficha «Resumen de fórmulas de asesoramiento» (ES y EN), que enlaza
  todas las calculadoras. Fichas nuevas: estadística, ratios bursátiles y fondos.
- **Pruebas:** `operativa/tests/resumen-formulas.test.js` con los casos del listado (tolerancia:
  una unidad de la última cifra mostrada) y contraste con LibreOffice Calc (filas `rf_*`).
  Patrones P-036 a P-047.
- **Convenciones elegidas (a confirmar por Aritz):**
  - Letras: base 365 por defecto (como el resumen) con opción 360 (la del Tesoro).
  - Varianza: con n como principal y n − 1 como dato secundario.
  - Divisas: cotización indirecta (divisa por 1 EUR); comprador C > vendedor V y diferenciales
    positivos; si C < V se avisa.
  - Normal: se muestran el 99 % de los apuntes y el 99,73 % exacto para μ ± 3σ.
- Las fichas citan «apuntes propios» sin nombrar el centro de estudios.

## D-074 · 2026-12-18 · Fase · «Trasladar información» entre calculadoras de la Operativa

- **Decisión (Aritz):** cada calculadora tiene un botón «Trasladar información» con un
  desplegable de las operaciones a las que se pueden llevar sus datos y resultados.
- **Cómo funciona:** el desplegable lista solo los destinos que reciben algo con los datos
  actuales, agrupados por segmento, y dice qué campos lleva y cuáles se quedan con el valor de
  ejemplo. Al elegir uno se abre en la misma pestaña con los campos traídos resaltados y un aviso
  del origen; con «Atrás» se vuelve al origen con sus datos (se guardan en el historial antes de
  salir). Los datos viajan en el fragmento `#…` de la dirección: no salen del navegador.
- **Tabla explícita** (`operativa/operaciones/_traslados.js`, 38 traslados): no se emparejan
  campos por nombre porque engaña («tipo» es un tipo de interés o un tipo de cambio). Las
  conversiones (años ↔ meses, días → años, M€ → €, cupón % → € por periodo) las hace el código.
- **Traslados:** préstamo ↔ TIN/TAE; préstamo, póliza, avales y estructurador → RAROC; hipoteca ↔
  escenario Euríbor; hipoteca → préstamo; depósito → capitalización, tipo real y equivalencia;
  capitalización ↔ rentabilidad efectiva; capitalización y rentabilidad efectiva → tipo real; bono
  → cupón corrido; Letra → equivalencia de tipos; descuento ↔ factoring ↔ confirming; forward,
  conversión BCE y escenario de tipo de cambio entre sí; fondo, índice, cartera y
  rentabilidad-volatilidad → evaluador de fondos; cartera, estadística, escenarios y
  rentabilidad-volatilidad → distribución normal. En el estructurador el desplegable está en el
  paso ④ e incluye la sensibilidad (que recibe toda la estructura, como su botón).
- **Pruebas:** `operativa/tests/traslados.test.js`: cada fuente existe, las unidades casan
  (porcentaje con porcentaje, importe con número), el destino calcula sin errores en cada modo del
  origen, y casos de ida y vuelta (la TAE del préstamo es la del conversor, la RE de la
  capitalización es su TAE, la cuota de la hipoteca es la del préstamo).
- **Convenciones elegidas (a confirmar por Aritz):**
  - Estadística descriptiva y escenarios → normal: los datos se entienden en % y se usa la
    desviación típica con n.
  - Rentabilidad-volatilidad → normal y evaluador: media logarítmica × periodos al año y
    volatilidad logarítmica anualizada.
  - Estructurador → RAROC: tipo al cliente = Euríbor + margen del año 1; coste de fondos =
    Euríbor + diferencial; importe = tramo A + tramo B.
  - Bono → cupón corrido: periodo de 365 días (anual) o 182 (semestral).
- No aparece en Proyecciones (allí el formulario es parte del escenario).
