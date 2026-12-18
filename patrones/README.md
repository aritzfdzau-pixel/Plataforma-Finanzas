# Catálogo de patrones

Un **patrón** es un bloque de cálculo reutilizable (p. ej. "descuento de flujos",
"cuadro de amortización", "conversión de tipos entre periodicidades") implementado como
función pura en `operativa/lib/` y cubierto por tests con valores de referencia.

Antes de crear o cambiar una operación, consulta esta tabla. Cambiar un patrón exige que
pasen los tests de todas las operaciones que lo usan.

| ID | Nombre | Función(es) | Tests | Usado por | Estado |
| --- | --- | --- | --- | --- | --- |
| P-001 | Fracción de año según base (Act/360, Act/365) | `fraccionAnio` | `operativa/tests/finanzas.test.js` | fx-forward, descuento-comercial, factoring, confirming, saldos-medios, deposito-plazo, equivalencia-tipos, forward-tipos, intereses-demora | Estable |
| P-002 | Interés simple a corto plazo | `factorSimple`, `interesSimple` | `operativa/tests/finanzas.test.js` | fx-forward, descuento-comercial, factoring, confirming, deposito-plazo, forward-tipos, intereses-demora | Estable |
| P-003 | Conversión de tipos entre periodicidades (TIN ↔ TAE) | `tinATae`, `taeATin`, `periodicoAAnual` | `operativa/tests/finanzas.test.js` | tin-tae, prestamo-amortizacion, poliza-credito, deposito-plazo, capitalizacion, equivalencia-tipos | Estable |
| P-004 | Descuento de flujos (VAN, TIR Newton-Raphson + bisección) | `van`, `tir`, `cambiosDeSigno` | `operativa/tests/finanzas.test.js` | van-tir, tin-tae, prestamo-amortizacion, poliza-credito, bono-precio-rentabilidad | Estable |
| P-005 | Cuadro de amortización (francés / alemán / americano, carencia) | `cuotaFrancesa`, `pendienteFrances`, `cuadroAmortizacion` | `operativa/tests/finanzas.test.js` | prestamo-amortizacion, hipoteca-variable, tin-tae, escenario-euribor | Estable |
| P-006 | Rentabilidades, varianza y volatilidad | `rentabilidadesSimples`, `rentabilidadesLog`, `media`, `varianzaMuestral`, `desviacionMuestral`, `volatilidadAnualizada` | `operativa/tests/finanzas.test.js` | rentabilidad-volatilidad, históricos, coberturas-tramos (volatilidad de los tipos de cambio) | Estable |
| P-007 | Paridad cubierta de tipos (forward) | `forwardParidad` | `operativa/tests/finanzas.test.js` | fx-forward | Estable |
| P-008 | Conversión con tipo de referencia y redondeo | `redondear`, `convertirConReferencia` | `operativa/tests/finanzas.test.js` | fx-conversion-bce | Estable |
| P-009 | Coste efectivo anual de un único flujo | `costeEfectivoAnual` | `operativa/tests/finanzas.test.js` | descuento-comercial, factoring, confirming, deposito-plazo | Estable |
| P-010 | Lectura de tipos BCE y variación relativa (hoy / anterior − 1) | `parsearXmlBce`, `variacionRelativa`, `construirDatosBce` (en `scripts/bce.js`) | `tests/bce.test.js` | panel de divisas, fx-conversion-bce, fx-forward | Estable |
| P-011 | Medias móviles y diferencias | `mediaMovil`, `diferencias` | `operativa/tests/finanzas.test.js` | históricos | Estable |
| P-012 | Volatilidad EWMA (RiskMetrics, λ = 0,94) | `volatilidadEWMA` | `operativa/tests/finanzas.test.js` | históricos | Estable |
| P-013 | Correlación de Pearson | `correlacion` | `operativa/tests/finanzas.test.js` | históricos | Estable |
| P-014 | Máximo drawdown | `maximoDrawdown` | `operativa/tests/finanzas.test.js` | históricos | Estable |
| P-015 | Montecarlo (paseo aleatorio log/aditivo), cuantiles y banda analítica | `cuantil`, `generadorAleatorio`, `generadorNormal`, `simularMontecarlo`, `bandaAnalitica` | `operativa/tests/finanzas.test.js` | proyecciones | Estable |
| P-016 | Errores de proyección y validación frente al paseo aleatorio | `errorMedioAbsoluto`, `raizErrorCuadraticoMedio`, `validarFrenteAPaseoAleatorio` | `operativa/tests/finanzas.test.js` | proyecciones | Estable |
| P-017 | Escenario de tipo de cambio (contravalor con un movimiento relativo) | `escenarioTipoCambio` | `operativa/tests/finanzas.test.js` | escenario-tipo-cambio | Estable |
| P-018 | Ratios de estados financieros (EBITDA, márgenes, DFN, liquidez, DSCR, rentabilidad) | `ratiosFinancieros`, `crecimiento`, `cociente` | `operativa/tests/finanzas.test.js` | analisis-estados-financieros | Estable |
| P-019 | Semáforo orientativo DFN/EBITDA y DSCR (umbrales generales de mercado) | `semaforoDfnEbitda`, `semaforoDscr` | `operativa/tests/finanzas.test.js` | analisis-estados-financieros | Estable |
| P-020 | Periodos medios (PMC, PMP, PMA), ciclo de caja y NOF (ajuste de IVA) | `periodosMedios`, `necesidadesOperativas` | `operativa/tests/finanzas.test.js` | circulante-nof | Estable |
| P-021 | Coste de una póliza de crédito (intereses, comisiones, excedido y coste efectivo por TIR) | `costePolizaCredito` | `operativa/tests/finanzas.test.js` | poliza-credito | Estable |
| P-022 | Comisiones periódicas con mínimo por periodo iniciado | `comisionesPeriodicas` | `operativa/tests/finanzas.test.js` | avales | Estable |
| P-023 | Diferenciales de rentabilidad en pb (prima de riesgo, pendiente 10a–2a) | `diferencialPb`, `serieDiferencial` | `operativa/tests/finanzas.test.js` | bono-precio-rentabilidad, renta fija (primas en la tarea diaria y panel) | Estable |
| P-024 | Precio de un bono a partir de su TIR y TIR a partir del precio | `precioBono`, `tirBono` | `operativa/tests/finanzas.test.js` | bono-precio-rentabilidad | Estable |
| P-025 | Rentabilidad acumulada y anualizada entre dos fechas | `rentabilidadAcumulada` | `operativa/tests/finanzas.test.js` | rentabilidad-indice | Estable |
| P-026 | Valoración de ratios frente a rangos orientativos y evolución entre dos años | `valorarRatio`, `evolucionRatio` | `operativa/tests/finanzas.test.js` | analisis-estados-financieros | Estable |
| P-027 | Liquidación de una cuenta: tramos por fecha valor, números comerciales, saldo medio e intereses (método hamburgués) | `liquidacionCuenta` | `operativa/tests/finanzas.test.js` | saldos-medios | Estable |
| P-028 | Capitalización simple, compuesta y continua | `capitalFinal` | `operativa/tests/finanzas.test.js` | capitalizacion, tipo-real | Estable |
| P-029 | Equivalencias de tipos: cambio de base y descuento ↔ interés | `cambioBase`, `descuentoAInteres`, `interesADescuento` | `operativa/tests/finanzas.test.js` | equivalencia-tipos | Estable |
| P-030 | Tipo forward implícito y liquidación de un FRA | `forwardImplicito`, `liquidacionFra` | `operativa/tests/finanzas.test.js` | forward-tipos | Estable |
| P-031 | Tipo de interés real (ecuación de Fisher), despejando cualquiera de las tres variables | `tipoReal`, `fisher` | `operativa/tests/finanzas.test.js` | tipo-real | Estable |
| P-032 | Cobertura de un tramo: garantía admisible con recorte y colchón por tipo de cambio (lognormal, volatilidad histórica) | `coberturaTramo`, `factorAdversoCambio` | `operativa/tests/finanzas.test.js` | coberturas-tramos | Estable |
| P-033 | Estructuración de una financiación: calendario por tramos (lineal, francés, bullet, personalizado; carencia; RCF), margin ratchet con retardo, CFADS, DSCR/ICR/DFN-EBITDA con semáforos, IRS, TIR y RAROC del banco, deuda máxima y propuesta automática | `calcularEstructura`, `margenRejilla`, `semaforoCovenant`, `calcularDeudaMaxima`, `proponerEstructura`, `valoresSerie` | `operativa/tests/estructuracion.test.js` | estructurador-financiacion | Estable |
| P-034 | Dibujos de un gráfico (análisis técnico): recta entre dos puntos y su pendiente, canal paralelo, retroceso de Fibonacci, medición (cambio, %, días, barras) y punto más cercano (imán) | `valorEnRecta`, `pendientePorDia`, `canalParalelo`, `nivelesFibonacci`, `medir`, `puntoMasCercano` | `operativa/tests/tecnico.test.js` | graficos-y-lineas (Mis líneas, panel de renta variable) | Estable |
| P-035 | RAROC de una operación de crédito (préstamo, póliza o aval) en un año tipo: EAD con CCF, margen, pérdida esperada, capital, RAROC, valor añadido y tipo o comisión mínima | `rarocOperacion` | `operativa/tests/finanzas.test.js` | raroc-operacion | Estable |
| P-036 | Conversor de tipos: subperiodo (ik), nominal (TIN) y efectivo anual (TAE) con cualquier k | `conversorTipos` | `operativa/tests/resumen-formulas.test.js` | equivalencia-tipos | Estable |
| P-037 | Rentabilidad efectiva anual entre dos capitales y tasa geométrica de rentabilidad (TGR) | `rentabilidadEfectiva`, `tasaGeometrica` | `operativa/tests/resumen-formulas.test.js` | rentabilidad-efectiva | Estable |
| P-038 | Estadística descriptiva: media, varianza y desviación típica poblacionales (n) y muestrales (n − 1) | `estadisticaDescriptiva` | `operativa/tests/resumen-formulas.test.js` | estadistica-descriptiva | Estable |
| P-039 | Esperanza matemática, varianza y desviación de escenarios con probabilidad | `esperanzaMatematica` | `operativa/tests/resumen-formulas.test.js` | esperanza-escenarios | Estable |
| P-040 | Distribución normal: intervalos μ ± kσ con su probabilidad y curva de densidad | `intervalosNormal`, `densidadNormal`, `curvaNormal` | `operativa/tests/resumen-formulas.test.js` | distribucion-normal | Estable |
| P-041 | PIB por el lado del gasto y balanza comercial | `pibGasto` | `operativa/tests/resumen-formulas.test.js` | pib-gasto | Estable |
| P-042 | Cambio fixing y diferenciales comprador y vendedor | `fixingDivisa` | `operativa/tests/resumen-formulas.test.js` | fx-fixing-diferenciales | Estable |
| P-043 | Ratios bursátiles: BPA, pay-out, PER, earnings yield y rentabilidad por dividendo | `ratiosBursatiles` | `operativa/tests/resumen-formulas.test.js` | ratios-bursatiles | Estable |
| P-044 | Flujos descontados de un bono con TIR única o curva de tipos por plazo | `flujosBono` | `operativa/tests/resumen-formulas.test.js` | bono-precio-rentabilidad | Estable |
| P-045 | Cupón corrido y precio sucio | `cuponCorrido` | `operativa/tests/resumen-formulas.test.js` | cupon-corrido | Estable |
| P-046 | Precio y rentabilidad de una letra o activo a corto (interés simple, base 365 o 360) | `precioLetra`, `rentabilidadLetra` | `operativa/tests/resumen-formulas.test.js` | letra-tesoro | Estable |
| P-047 | Fondos y carteras: rentabilidad anualizada, riesgo de una cartera de dos activos y ratios de Sharpe, Treynor e información | `anualizarRentabilidad`, `carteraDosActivos`, `evaluacionFondo` | `operativa/tests/resumen-formulas.test.js` | fondo-rentabilidad, cartera-dos-activos, evaluador-fondos | Estable |

Las funciones P-001 a P-009, P-011 a P-032 y P-035 viven en `operativa/lib/finanzas.js`; P-033, en `operativa/lib/estructuracion.js`; P-034, en `operativa/lib/tecnico.js`; P-010, en `scripts/bce.js` (lo usa la tarea programada). Los tests comparan con valores
calculados por **LibreOffice Calc** (`operativa/tests/referencias/referencias.fods`, con las
fórmulas visibles; resultados en `referencias.json`). Cualquier hoja de cálculo (Google Sheets,
Excel) puede abrir el `.fods` para comprobarlos.

Las operaciones se definen en `operativa/operaciones/<id>.js` con: campos del formulario,
función `calcular` pura (sin DOM) y convenciones (base, periodicidad, nominal/efectivo,
comisiones). La interfaz genérica las pinta; no hay lógica financiera en la interfaz.

## Cómo registrar un patrón
1. Implementa la función pura en `operativa/lib/` (sin efectos secundarios, sin DOM).
2. Añade tests en `operativa/tests/` con valores de referencia y su fuente.
3. Añade una fila a la tabla: ID (`P-NNN`), nombre, funciones, archivo de tests,
   operaciones que lo usan y estado.
