---
titulo: "Resumen de fórmulas de asesoramiento financiero"
idioma: es
traduccion: "resumen-formulas-asesoramiento.en.md"
categoria: tipos-interes
etiquetas: [resumen-de-formulas, asesoramiento-financiero, tipos-de-interes, estadistica, macroeconomia, divisas, renta-variable, renta-fija, fondos-de-inversion]
operaciones: []
patrones: [P-001, P-036, P-037, P-031, P-038, P-039, P-040, P-041, P-042, P-043, P-044, P-045, P-046, P-047]
fecha_creacion: 2026-12-18
ultima_revision: 2026-12-18
fuentes: ["Resumen de fórmulas de asesoramiento financiero (apuntes propios de Aritz)", "Manuales generales de matemática financiera, estadística, renta fija y gestión de carteras"]
---

# Resumen de fórmulas de asesoramiento financiero

## Qué es
Una chuleta con las **29 fórmulas básicas** del asesoramiento financiero, ordenadas por temas (A a G).
Cada fórmula enlaza con la calculadora de la Operativa que la aplica; las calculadoras muestran la fórmula,
validan los datos y tienen tests con los ejemplos de esta ficha.

## Para qué se usa
- Repasar de un vistazo las fórmulas antes de un examen o de una reunión.
- Saltar directamente a la calculadora de cada fórmula y comprobar un ejercicio.
- Ver qué convención usa cada cálculo (base 360 o 365, varianza con $n$ o $n - 1$, etc.).

## Cómo funciona
Los temas son: **A** Fundamentos financieros y tipos de interés · **B** Estadística y riesgo ·
**C** Macroeconomía · **D** Mercado de divisas · **E** Renta variable · **F** Renta fija · **G** Fondos y
carteras. Los porcentajes se escriben en % en las calculadoras y se pasan a decimal por dentro. Cuando una
fórmula tiene varias convenciones posibles, la calculadora deja elegir y lo indica en «Convenciones».

## Fórmulas
| Nº | Fórmula | Calculadora |
| --- | --- | --- |
| A1 | $C_n = C_0 (1 + i)^n$ | [Capitalización simple y compuesta](#op=capitalizacion) |
| A2 | $C_n = C_0 (1 + i \cdot n)$; $I = C_n - C_0$ | [Capitalización simple y compuesta](#op=capitalizacion) |
| A3 | $TIN = i_k \cdot k$ | [Equivalencia de tipos](#op=equivalencia-tipos) |
| A4 | $TAE = (1 + i_k)^k - 1$ | [Equivalencia de tipos](#op=equivalencia-tipos) |
| A5 | $i_k = (1 + TAE)^{1/k} - 1$ | [Equivalencia de tipos](#op=equivalencia-tipos) |
| A6 | $RE = (C_f / C_0)^{1/n} - 1$ | [Rentabilidad efectiva y TGR](#op=rentabilidad-efectiva) |
| A7 | $TGR = \left[\prod (1 + r_i)\right]^{1/n} - 1$ | [Rentabilidad efectiva y TGR](#op=rentabilidad-efectiva) |
| A8 | $1 + i_{nominal} = (1 + i_{real})(1 + \pi)$ | [Tipo de interés real (Fisher)](#op=tipo-real) |
| B9 | $S^2 = \sum (X_i - \bar X)^2 / n$; $S = \sqrt{S^2}$ | [Varianza y desviación típica](#op=estadistica-descriptiva) |
| B10 | $E(x) = \sum x_i \cdot P(x_i)$, con $\sum P(x_i) = 1$ | [Esperanza matemática de escenarios](#op=esperanza-escenarios) |
| B11 | $\mu \pm k\sigma$: 68 %, 95 % y 99,7 % | [Distribución normal](#op=distribucion-normal) |
| C12 | $PIB = C + I + G + X - M$; balanza comercial $= X - M$ | [PIB por el lado del gasto](#op=pib-gasto) |
| D13 | $Fixing = (C + V) / 2$ | [Fixing y diferenciales](#op=fx-fixing-diferenciales) |
| D14 | $Dif_C = (C - F) / F$; $Dif_V = (F - V) / F$ | [Fixing y diferenciales](#op=fx-fixing-diferenciales) |
| D15 | $F = T_c \cdot \dfrac{1 + i_A \cdot n / 360}{1 + i_B \cdot n / 360}$; puntos swap $= F - T_c$ | [Seguro de cambio (forward)](#op=fx-forward) |
| E16 | $BPA = \text{Beneficio neto} / N^{\text{o}}\ \text{acciones}$ | [Ratios bursátiles](#op=ratios-bursatiles) |
| E17 | $\text{Pay-out} = \text{Dividendo por acción} / BPA$ | [Ratios bursátiles](#op=ratios-bursatiles) |
| E18 | $PER = \text{Precio} / BPA$ | [Ratios bursátiles](#op=ratios-bursatiles) |
| E19 | $\text{Earnings yield} = 1 / PER$ | [Ratios bursátiles](#op=ratios-bursatiles) |
| F20 | $P = \sum C / (1 + r_t)^t + N / (1 + r_n)^n$ | [Bono: precio ↔ rentabilidad](#op=bono-precio-rentabilidad) |
| F21 | $CC = \text{Cupón} \cdot d / D$; precio sucio $=$ limpio $+ CC$ | [Cupón corrido](#op=cupon-corrido) |
| F22 | $P_0 = V_n / (1 + i \cdot t / 365)$ | [Letras del Tesoro](#op=letra-tesoro) |
| F23 | $i = (P_v - P_a) / P_a \cdot 365 / t$ | [Letras del Tesoro](#op=letra-tesoro) |
| G24 | $R = (VL_r - VL_s) / VL_s$ | [Rentabilidad de un fondo](#op=fondo-rentabilidad) |
| G25 | $R_a = (1 + R)^{365/n} - 1$ | [Rentabilidad de un fondo](#op=fondo-rentabilidad) |
| G26 | $\sigma_c = \sqrt{w_1^2\sigma_1^2 + w_2^2\sigma_2^2 + 2 w_1 w_2 Cov_{12}}$ | [Cartera de dos activos](#op=cartera-dos-activos) |
| G27 | $\text{Sharpe} = (R_F - R_{LR}) / \sigma_F$ | [Evaluador de fondos](#op=evaluador-fondos) |
| G28 | $\text{Treynor} = (R_F - R_{LR}) / \beta_F$ | [Evaluador de fondos](#op=evaluador-fondos) |
| G29 | $\text{Información} = (R_F - \beta_F R_{IM}) / TE$ | [Evaluador de fondos](#op=evaluador-fondos) |

Donde: $k$ = periodos al año; $\pi$ = inflación; $C$ y $V$ = cambios comprador y vendedor; $T_c$ = cambio
de contado; $A$ = divisa cotizada (numerador) y $B$ = divisa base; $d / D$ = días desde el último cupón /
días entre cupones; $VL$ = valor liquidativo; $TE$ = tracking error.

## Ejemplo resuelto
Datos inventados; cada resultado lo calcula su operación y lo comprueba un test:

| Nº | Datos | Resultado |
| --- | --- | --- |
| A1-A2 | 1.000 € al 5 % durante 3 años | compuesta 1.157,63 €; simple 1.150 € (intereses 150 €) |
| A3-A5 | $i_{12} = 0,5\ \%$ | TIN 6 %; TAE 6,1678 %; con TAE 6 %, $i_{12} = 0,4868\ \%$ |
| A6-A7 | 1.000 → 1.500 en 5 años; rentabilidades 10 %, −5 %, 8 % | RE 8,4472 %; TGR 4,11 % |
| A8 | nominal 5 %, inflación 2 % | real 2,941 % |
| B9 | datos 2, 4 y 6 | $S^2 = 2,6667$; $S = 1,6330$ |
| B10 | 10 (60 %) y −5 (40 %) | $E(x) = 4$ |
| B11 | $\mu = 8\ \%$, $\sigma = 15\ \%$ | [−7 %, 23 %], [−22 %, 38 %], [−37 %, 53 %] |
| C12 | C 800, I 250, G 300, X 450, M 400 (millones de €) | PIB 1.400; balanza comercial +50 |
| D13-D14 | C = 1,0950, V = 1,0850 | fixing 1,0900; diferenciales 0,4587 % |
| D15 | $T_c = 1,10$; $i_A = 4\ \%$; $i_B = 3\ \%$; 90 días | F = 1,1027 |
| E16-E19 | beneficio 10 M€, 2 M acciones, precio 60 €, dividendo 2 € | BPA 5; pay-out 40 %; PER 12; EY 8,333 % |
| F20 | nominal 100, cupón 5 %, 3 años, r = 4 % | precio 102,77 |
| F21 | cupón 5 €, 73 / 365 días | CC = 1,00 € |
| F22-F23 | 1.000 € al 3 % a 180 días | precio 985,42 €; de 985,42 a 1.000 → 3,00 % |
| G24-G25 | VL 10 → 12; 5 % en 180 días | 20 %; 10,40 % anual |
| G26 | 60 / 40, σ 20 % y 10 %, ρ = 0,3 | $\sigma_c = 13,74\ \%$ |
| G27-G29 | RF 9 %, RLR 3 %, σ 12 %, β 1,2, RIM 7 %, TE 4 % | Sharpe 0,50; Treynor 0,05; información 0,15 |

## Ventajas e inconvenientes
| Ventajas | Inconvenientes |
| --- | --- |
| Todas las fórmulas en un solo sitio, enlazadas a su calculadora | Una chuleta no explica cuándo usar cada fórmula: para eso están las fichas de cada tema |
| Los ejemplos están comprobados por tests | Algunas fórmulas tienen varias convenciones (base 360 o 365, $n$ o $n - 1$) |

## Riesgos
- Mezclar convenciones: el Tesoro usa base 360 para las Letras, mientras que este resumen usa 365; la
  calculadora permite elegir.
- La varianza con $n$ (poblacional) es menor que con $n - 1$ (muestral); con pocos datos la diferencia importa.
- En la normal, el resumen redondea $\mu \pm 3\sigma$ al 99 %; el valor exacto es 99,73 %.
- Resultados orientativos, para estudio: no son una recomendación de inversión.

## Operaciones relacionadas
- Fichas por tema: [Estadística para la inversión](#ficha=conocimiento/bolsa-inversion/estadistica-y-riesgo.md),
  [Ratios bursátiles](#ficha=conocimiento/bolsa-inversion/ratios-bursatiles.md),
  [Fondos de inversión y carteras](#ficha=conocimiento/bolsa-inversion/fondos-de-inversion.md),
  [Mercado de divisas](#ficha=conocimiento/fx/mercado-de-divisas.md) y
  [Deuda pública española](#ficha=conocimiento/bolsa-inversion/deuda-publica-espanola.md).

## Fuentes
- Resumen de fórmulas de asesoramiento financiero (apuntes propios de Aritz).
- Manuales generales de matemática financiera, estadística, renta fija y gestión de carteras.
