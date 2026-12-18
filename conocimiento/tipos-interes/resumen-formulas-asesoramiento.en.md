---
titulo: "Financial advisory formula summary"
idioma: en
traduccion: "resumen-formulas-asesoramiento.md"
categoria: tipos-interes
etiquetas: [formula-summary, financial-advice, interest-rates, statistics, macroeconomics, fx, equities, fixed-income, investment-funds]
operaciones: []
patrones: [P-001, P-036, P-037, P-031, P-038, P-039, P-040, P-041, P-042, P-043, P-044, P-045, P-046, P-047]
fecha_creacion: 2026-12-18
ultima_revision: 2026-12-18
fuentes: ["Financial advisory formula summary (Aritz's own study notes)", "General textbooks on financial mathematics, statistics, fixed income and portfolio management"]
---

# Financial advisory formula summary

## What it is
A cheat sheet with the **29 basic formulas** of financial advice, grouped by topic (A to G). Each formula
links to the Operativa calculator that applies it; the calculators show the formula, validate the inputs and
are tested against the examples in this sheet.

## What it is used for
- Reviewing the formulas at a glance before an exam or a meeting.
- Jumping straight to the calculator for each formula to check an exercise.
- Seeing which convention each calculation uses (360 or 365-day basis, variance over $n$ or $n - 1$, etc.).

## How it works
Topics: **A** Financial basics and interest rates · **B** Statistics and risk · **C** Macroeconomics ·
**D** Foreign exchange · **E** Equities · **F** Fixed income · **G** Funds and portfolios. Percentages are
typed in % in the calculators and converted to decimals internally. Where a formula has several possible
conventions, the calculator lets you choose and states it under «Convenciones».

## Formulas
| No. | Formula | Calculator |
| --- | --- | --- |
| A1 | $C_n = C_0 (1 + i)^n$ (compound) | [Simple and compound interest](#op=capitalizacion) |
| A2 | $C_n = C_0 (1 + i \cdot n)$; $I = C_n - C_0$ (simple) | [Simple and compound interest](#op=capitalizacion) |
| A3 | Nominal rate $= i_k \cdot k$ | [Rate equivalence](#op=equivalencia-tipos) |
| A4 | $APR = (1 + i_k)^k - 1$ | [Rate equivalence](#op=equivalencia-tipos) |
| A5 | $i_k = (1 + APR)^{1/k} - 1$ | [Rate equivalence](#op=equivalencia-tipos) |
| A6 | Effective return $= (C_f / C_0)^{1/n} - 1$ | [Effective return and geometric rate](#op=rentabilidad-efectiva) |
| A7 | Geometric rate $= \left[\prod (1 + r_i)\right]^{1/n} - 1$ | [Effective return and geometric rate](#op=rentabilidad-efectiva) |
| A8 | $1 + i_{nominal} = (1 + i_{real})(1 + \pi)$ | [Real interest rate (Fisher)](#op=tipo-real) |
| B9 | $S^2 = \sum (X_i - \bar X)^2 / n$; $S = \sqrt{S^2}$ | [Variance and standard deviation](#op=estadistica-descriptiva) |
| B10 | $E(x) = \sum x_i \cdot P(x_i)$, with $\sum P(x_i) = 1$ | [Expected value of scenarios](#op=esperanza-escenarios) |
| B11 | $\mu \pm k\sigma$: 68 %, 95 % and 99.7 % | [Normal distribution](#op=distribucion-normal) |
| C12 | $GDP = C + I + G + X - M$; trade balance $= X - M$ | [GDP by expenditure](#op=pib-gasto) |
| D13 | $Fixing = (C + V) / 2$ (C = bank buying rate, V = bank selling rate) | [Fixing and spreads](#op=fx-fixing-diferenciales) |
| D14 | $Spread_C = (C - F) / F$; $Spread_V = (F - V) / F$ | [Fixing and spreads](#op=fx-fixing-diferenciales) |
| D15 | $F = S_0 \cdot \dfrac{1 + i_A \cdot n / 360}{1 + i_B \cdot n / 360}$; swap points $= F - S_0$ | [FX forward](#op=fx-forward) |
| E16 | $EPS = \text{Net profit} / \text{Shares}$ | [Stock ratios](#op=ratios-bursatiles) |
| E17 | $\text{Payout} = \text{DPS} / EPS$ | [Stock ratios](#op=ratios-bursatiles) |
| E18 | $P/E = \text{Price} / EPS$ | [Stock ratios](#op=ratios-bursatiles) |
| E19 | $\text{Earnings yield} = 1 / (P/E)$ | [Stock ratios](#op=ratios-bursatiles) |
| F20 | $P = \sum C / (1 + r_t)^t + N / (1 + r_n)^n$ | [Bond price ↔ yield](#op=bono-precio-rentabilidad) |
| F21 | $AI = \text{Coupon} \cdot d / D$; dirty price $=$ clean $+ AI$ | [Accrued interest](#op=cupon-corrido) |
| F22 | $P_0 = N / (1 + i \cdot t / 365)$ | [Treasury bills](#op=letra-tesoro) |
| F23 | $i = (P_s - P_b) / P_b \cdot 365 / t$ | [Treasury bills](#op=letra-tesoro) |
| G24 | $R = (NAV_r - NAV_s) / NAV_s$ | [Fund return](#op=fondo-rentabilidad) |
| G25 | $R_a = (1 + R)^{365/n} - 1$ | [Fund return](#op=fondo-rentabilidad) |
| G26 | $\sigma_p = \sqrt{w_1^2\sigma_1^2 + w_2^2\sigma_2^2 + 2 w_1 w_2 Cov_{12}}$ | [Two-asset portfolio](#op=cartera-dos-activos) |
| G27 | $\text{Sharpe} = (R_F - R_f) / \sigma_F$ | [Fund evaluator](#op=evaluador-fondos) |
| G28 | $\text{Treynor} = (R_F - R_f) / \beta_F$ | [Fund evaluator](#op=evaluador-fondos) |
| G29 | $\text{Information ratio} = (R_F - \beta_F R_M) / TE$ | [Fund evaluator](#op=evaluador-fondos) |

Where: $k$ = periods per year; $\pi$ = inflation; $S_0$ = spot rate; $A$ = quoted currency (numerator) and
$B$ = base currency; $d / D$ = days since last coupon / days in the coupon period; $NAV$ = net asset value;
$TE$ = tracking error.

## Worked example
Made-up data; each result is computed by its operation and checked by a test:

| No. | Data | Result |
| --- | --- | --- |
| A1-A2 | €1,000 at 5 % for 3 years | compound €1,157.63; simple €1,150 (interest €150) |
| A3-A5 | $i_{12} = 0.5\ \%$ | nominal 6 %; APR 6.1678 %; with APR 6 %, $i_{12} = 0.4868\ \%$ |
| A6-A7 | 1,000 → 1,500 in 5 years; returns 10 %, −5 %, 8 % | effective 8.4472 %; geometric 4.11 % |
| A8 | nominal 5 %, inflation 2 % | real 2.941 % |
| B9 | data 2, 4 and 6 | $S^2 = 2.6667$; $S = 1.6330$ |
| B10 | 10 (60 %) and −5 (40 %) | $E(x) = 4$ |
| B11 | $\mu = 8\ \%$, $\sigma = 15\ \%$ | [−7 %, 23 %], [−22 %, 38 %], [−37 %, 53 %] |
| C12 | C 800, I 250, G 300, X 450, M 400 (€ million) | GDP 1,400; trade balance +50 |
| D13-D14 | C = 1.0950, V = 1.0850 | fixing 1.0900; spreads 0.4587 % |
| D15 | $S_0 = 1.10$; $i_A = 4\ \%$; $i_B = 3\ \%$; 90 days | F = 1.1027 |
| E16-E19 | net profit €10m, 2m shares, price €60, DPS €2 | EPS 5; payout 40 %; P/E 12; EY 8.333 % |
| F20 | face 100, coupon 5 %, 3 years, r = 4 % | price 102.77 |
| F21 | coupon €5, 73 / 365 days | AI = €1.00 |
| F22-F23 | €1,000 at 3 %, 180 days | price €985.42; from 985.42 to 1,000 → 3.00 % |
| G24-G25 | NAV 10 → 12; 5 % in 180 days | 20 %; 10.40 % a year |
| G26 | 60 / 40, σ 20 % and 10 %, ρ = 0.3 | $\sigma_p = 13.74\ \%$ |
| G27-G29 | RF 9 %, Rf 3 %, σ 12 %, β 1.2, RM 7 %, TE 4 % | Sharpe 0.50; Treynor 0.05; information 0.15 |

## Pros and cons
| Pros | Cons |
| --- | --- |
| Every formula in one place, linked to its calculator | A cheat sheet does not say when to use each formula: the topic sheets do |
| The examples are checked by tests | Some formulas have several conventions (360 or 365 days, $n$ or $n - 1$) |

## Risks
- Mixing conventions: the Spanish Treasury uses a 360-day basis for bills, while this summary uses 365; the
  calculator lets you choose.
- Variance over $n$ (population) is smaller than over $n - 1$ (sample); with few data points it matters.
- For the normal distribution the notes round $\mu \pm 3\sigma$ to 99 %; the exact value is 99.73 %.
- Indicative results, for study: not investment advice.

## Related operations
- Topic sheets: [Statistics for investing](#ficha=conocimiento/bolsa-inversion/estadistica-y-riesgo.md),
  [Stock ratios](#ficha=conocimiento/bolsa-inversion/ratios-bursatiles.md),
  [Funds and portfolios](#ficha=conocimiento/bolsa-inversion/fondos-de-inversion.md),
  [Foreign exchange market](#ficha=conocimiento/fx/mercado-de-divisas.md) and
  [Spanish government debt](#ficha=conocimiento/bolsa-inversion/deuda-publica-espanola.md).

## Sources
- Financial advisory formula summary (Aritz's own study notes).
- General textbooks on financial mathematics, statistics, fixed income and portfolio management.
