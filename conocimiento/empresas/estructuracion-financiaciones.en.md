---
titulo: "Loan structuring: tranches, covenants and bank returns"
idioma: en
traduccion: "estructuracion-financiaciones.md"
categoria: empresas
etiquetas: [structuring, corporate-finance, tranches, bullet, covenants, dscr, icr, net-debt-ebitda, cfads, margin-ratchet, irs, swap, raroc, irr, debt-capacity, sensitivity, tornado, break-even]
operaciones: []
patrones: [P-004, P-033]
fecha_creacion: 2026-12-04
ultima_revision: 2026-12-07
fuentes: ["General corporate finance and project finance textbooks (debt capacity, DSCR, CFADS)", "Basel Committee on Banking Supervision: capital framework and expected loss (PD × LGD × EAD)", "Public Loan Market Association material on syndicated loans (tranches and covenants), not copied"]
---

# Loan structuring: tranches, covenants and bank returns

## What it is
**Structuring** a loan means deciding how much debt a company can repay, how it is split into
**tranches** (tenors and repayment profiles), which **covenants** it must meet, its **price**
(Euribor + margin) and whether the interest rate is hedged with an **interest rate swap (IRS)**.
Finally, the bank checks whether the deal is **profitable** (IRR and RAROC).

Key terms:
- **CFADS** (cash flow available for debt service): cash generated to repay debt, after taxes,
  capex and working capital.
- **DSCR** (debt service coverage ratio): how many times CFADS covers the year's debt service
  (interest + principal).
- **ICR** (interest coverage ratio): how many times EBITDA covers interest.
- **Net debt/EBITDA**: years of EBITDA needed to repay net financial debt.
- **Bullet**: tranche repaid in full at maturity (usually **refinanced**).
- **Margin ratchet**: grid that lowers (or raises) the margin depending on a ratio
  (net debt/EBITDA or DSCR).
- **IRS**: the company pays a fixed swap rate and receives Euribor on a notional, fixing the cost
  of the hedged debt.
- **Bank IRR**: return on the bank's cash flows (amount delivered and amounts collected).
- **RAROC** (risk-adjusted return on capital): profit after costs, expected loss and taxes over
  the capital the bank allocates to the deal.

## What it is used for
- Sizing acquisition, capex or refinancing debt.
- Splitting debt between an amortising tranche (A) and a bullet tranche (B), or adding a
  revolving credit facility (RCF).
- Setting covenants and checking they hold under each scenario.
- Pricing the deal and checking it beats the bank's cost of capital.

## How it works
1. **Company.** EBITDA is projected and CFADS computed for each year. **Maximum debt** is the
   lower of the maximum net debt/EBITDA multiple applied to year-0 EBITDA (plus cash) and the
   debt that can be repaid while keeping the minimum DSCR (present value of CFADS / minimum
   DSCR, plus bullet tranches, which are refinanced).
2. **Tranches.** Each tranche has amount, tenor, profile (linear, annuity, bullet or custom
   percentages per year), principal grace period, extra margin and upfront fee.
3. **Pricing and hedging.** Each year's margin comes from the grid using the ratio **at the
   previous year-end** (one-year lag, as in loan agreements). Interest accrues on the opening
   balance of each period at Euribor + margin (with an index floor if agreed).
4. **Result.** Year-by-year schedule, covenant traffic lights (green: more than 10 % headroom;
   amber: just met; red: breached), bank IRR and RAROC.

5. **Sensitivity.** The whole structure is recalculated moving one assumption at a time: a
   **tornado** chart (impact of each variable on min DSCR, min ICR, IRR or year-1 RAROC), a
   **two-way table** (e.g. EBITDA × Euribor, with traffic lights) and the **break-even point**
   (how far EBITDA can fall, or Euribor or capex rise, before a covenant is breached).

Conventions: annual periods by default (semi-annual or quarterly available), 30/360 by default
(Act/360 and Act/365 with actual days), nominal annual rates, effective annual IRR, upfront fee
deducted from the amount delivered and spread over the tenor in RAROC.

## Formulas
$$
\text{Delivered} = \sum_j \text{Amount}_j \times (1 - \text{fee}_j)
$$
$$
\text{DSCR}_t = \frac{\text{CFADS}_t}{\text{Interest}_t + \text{Principal}_t \ (\text{excluding bullet})} \qquad \text{ICR}_t = \frac{\text{EBITDA}_t}{\text{Interest}_t}
$$
$$
\text{RAROC}_t = \frac{\left[\text{Interest}_t + \frac{\text{fee}}{\text{tenor}} - (\text{Euribor}_t + \text{spread}) D_t - PD \cdot LGD \cdot D_t - \text{opex} \cdot D_t\right](1 - t_{bank})}{\%\text{capital} \times D_t}
$$

Where $D_t$ = outstanding debt at the start of year $t$. The full set of formulas is in the
Spanish version.

## Worked example
With the [Loan structurer](#op=estructurador-financiacion) and the invented base case (A 20 M€
linear over 7 years, B 15 M€ bullet at +0.50 %, 1 % upfront fee, Euribor 2.10 %): the company
receives **34.65 M€** and repays **43.83 M€**; the tightest covenant is the year-1 DSCR
(1.26x vs 1.20x); the bank earns an **IRR of 5.02 %** and a year-1 **RAROC of 15.4 %**. With
tranche A at 6 years the year-1 DSCR falls to **1.14x** (breach). EBITDA can fall **3.5 %**, Euribor rise
**0.79 pp** or capex rise **13.1 %** before the year-1 DSCR breaches. Figures produced by the
calculator and checked against LibreOffice Calc.

## Pros and cons
| Pros | Cons |
| --- | --- |
| Shows at a glance whether debt is serviceable each year | Relies on an EBITDA projection that may not materialise |
| A bullet eases early debt service | A bullet moves risk to maturity (refinancing) |
| A margin ratchet rewards deleveraging | The one-year lag makes the margin react late |
| An IRS fixes the cost of the hedged part | The swap costs money if Euribor falls, and has break costs |

## Risks
- Optimistic EBITDA projections: always check the downside scenario.
- Refinancing risk on the bullet.
- Higher Euribor on the unhedged part.
- Bank parameters (PD, LGD, capital, costs) are **illustrative**, not any bank's methodology.
  ℹ️ Example values: adjust them to your own bank's methodology.

## Related operations
- [Loan structurer](#op=estructurador-financiacion)

## Sources
- General corporate finance and project finance textbooks.
- Basel Committee on Banking Supervision: capital framework and expected loss.
- Public Loan Market Association material (not copied).
