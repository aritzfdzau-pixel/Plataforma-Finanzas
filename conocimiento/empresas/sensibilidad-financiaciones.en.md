---
titulo: "Loan sensitivity analysis: tornado, two-way table and break-even"
idioma: en
traduccion: "sensibilidad-financiaciones.md"
categoria: empresas
etiquetas: [sensitivity, tornado, break-even, two-way-table, scenarios, dscr, icr, covenants, raroc, irr, corporate-finance]
operaciones: []
patrones: [P-033]
fecha_creacion: 2026-12-07
ultima_revision: 2026-12-07
fuentes: ["General corporate finance and project finance textbooks (sensitivity analysis and stress cases)", "General financial modelling textbooks (tornado charts, data tables and break-even analysis)", "Basel Committee on Banking Supervision: general stress testing principles"]
---

# Loan sensitivity analysis: tornado, two-way table and break-even

## What it is
**Sensitivity analysis** measures how much the outcome of a loan (whether the debt can be
serviced and how much the bank earns) changes when one assumption moves: EBITDA, Euribor, capex,
margin… It does not say what will happen; it says **what if** and **which assumption matters
most**. Three tools: the **break-even point** (how far a variable can worsen before a covenant is
breached), the **tornado** chart (each variable down and up one step, ranked by impact) and the
**two-way table** (the outcome for each combination of two variables, with traffic lights).

## What it is used for
- Knowing the **headroom** of a structure before covenants break.
- Finding **which assumption** deserves the closest review.
- Preparing the **negotiation**: tenor, split between tranches or covenant levels.
- Checking whether **hedging the interest rate** is worth it.

## How it works
1. Enter the loan data (the same as in the loan structurer) and choose the scenario.
2. Each point **recalculates the whole structure** with one assumption moved: schedule,
   covenants, IRR and RAROC. No shortcuts.
3. EBITDA, capex and PD move in **% of their value**; Euribor, margin and funding cost in **basis
   points**; tranche A tenor in **years**. Year-0 EBITDA (last close) does not change.
4. The **break-even point** is found by bisection on the shock until an active covenant fails.
5. Traffic lights: green above 10 % headroom, amber just met, red breached.

## Formulas
$$
\text{Impact}_x = \max\{R_-, R_0, R_+\} - \min\{R_-, R_0, R_+\} \qquad \text{Break-even} = \max\{x \ge 0 : \text{all covenants met}\}
$$

$R_-$ and $R_+$ are the outcome with the variable one step down and up; $R_0$ is the base case.
The full set of formulas is in the Spanish version.

## Worked example
With the [Loan sensitivity analysis](#op=sensibilidad-financiacion) and the invented base case of
the loan structurer (base min DSCR 1.26x vs 1.20x): EBITDA can fall **3.5 %**, Euribor rise
**0.79 pp** or capex rise **13.1 %** before the year-1 DSCR breaches. In the min-DSCR tornado,
EBITDA ±10 % matters most (1.09x / 1.42x). With EBITDA −10 % and Euribor +100 bp, min DSCR drops to
**1.04x**. Checked against LibreOffice Calc.

## Pros and cons
| Pros | Cons |
| --- | --- |
| Shows which assumption matters most | Moves one or two variables at a time |
| The break-even point is easy to explain | It says nothing about probability |
| The table shows where covenants break | It relies on the base model being right |

## Risks
- Reading the tornado without looking at the step sizes.
- Confusing sensitivity with forecasting: these are scenarios, not predictions.
- Bank parameters are illustrative. ℹ️ Example values: adjust them to your own bank's methodology.

## Related operations
- [Loan sensitivity analysis](#op=sensibilidad-financiacion)
- [Loan structurer](#op=estructurador-financiacion)

## Sources
- General corporate finance and project finance textbooks.
- General financial modelling textbooks.
- Basel Committee on Banking Supervision: stress testing principles.
