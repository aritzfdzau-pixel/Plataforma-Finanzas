---
titulo: "Fondos de inversión y carteras: rentabilidad, diversificación y ratios de evaluación"
idioma: es
traduccion: ""
categoria: bolsa-inversion
etiquetas: [fondos-de-inversion, valor-liquidativo, rentabilidad-anualizada, cartera, diversificacion, correlacion, sharpe, treynor, ratio-de-informacion, tracking-error]
operaciones: [fondo-rentabilidad, cartera-dos-activos, evaluador-fondos]
patrones: [P-047]
fecha_creacion: 2026-12-18
ultima_revision: 2026-12-18
fuentes: ["Manuales generales de gestión de carteras y teoría de carteras de Markowitz", "Definiciones habituales de los ratios de Sharpe, Treynor e información", "Resumen de fórmulas de asesoramiento financiero (apuntes propios de Aritz)"]
---

# Fondos de inversión y carteras: rentabilidad, diversificación y ratios de evaluación

## Qué es
Un **fondo de inversión** reúne el dinero de muchos partícipes y lo invierte según una política. Su precio es
el **valor liquidativo** (VL) de cada participación, que ya descuenta las comisiones de gestión y depósito.
Para analizarlo se usan tres herramientas:
- La **rentabilidad acumulada** entre el VL de suscripción y el de reembolso, y su versión **anualizada**.
- El **riesgo de una cartera** de dos activos, que muestra cómo la diversificación reduce la volatilidad.
- Los **ratios de evaluación** (Sharpe, Treynor e información), que relacionan la rentabilidad con el riesgo.

## Para qué se usa
- Comparar fondos con plazos distintos (con la rentabilidad anualizada).
- Explicar por qué mezclar activos poco correlacionados reduce el riesgo.
- Decidir entre dos fondos con rentabilidades parecidas: gana el que asume menos riesgo para obtenerla.

## Cómo funciona
- La rentabilidad acumulada es la variación del VL; la anualizada la convierte a un año con capitalización
  compuesta, usando los días que ha durado la inversión.
- En una cartera de dos activos, la volatilidad es menor que la media ponderada de las volatilidades salvo
  que la correlación sea 1; cuanto más baja la correlación, más se reduce.
- **Sharpe** mide el exceso de rentabilidad sobre el activo sin riesgo por unidad de **riesgo total** (σ);
  **Treynor**, por unidad de **riesgo de mercado** (β); el **ratio de información**, la rentabilidad que el
  gestor añade sobre su índice por unidad de **tracking error**.

## Fórmulas
$$
R = \frac{VL_{reembolso} - VL_{suscripción}}{VL_{suscripción}}, \qquad
R_a = (1 + R)^{365/n} - 1
$$

$$
\sigma_c = \sqrt{w_1^2\sigma_1^2 + w_2^2\sigma_2^2 + 2 w_1 w_2\,Cov_{12}}, \qquad Cov_{12} = \rho_{12}\,\sigma_1\,\sigma_2,
\qquad R_c = w_1 R_1 + w_2 R_2
$$

$$
\text{Sharpe} = \frac{R_F - R_{LR}}{\sigma_F}, \qquad \text{Treynor} = \frac{R_F - R_{LR}}{\beta_F}, \qquad
\text{Ratio de información} = \frac{R_F - \beta_F \cdot R_{IM}}{TE}
$$

Donde: $n$ = días de inversión; $w_i$ = pesos (suman 100 %); $\sigma_i$ = volatilidades; $\rho_{12}$ =
correlación; $R_F$ = rentabilidad del fondo; $R_{LR}$ = rentabilidad del activo libre de riesgo; $\beta_F$ =
beta del fondo; $R_{IM}$ = rentabilidad del índice de referencia; $TE$ = tracking error.

## Ejemplo resuelto
Datos inventados, calculados con las operaciones y verificados por sus tests:
- Con [Fondo de inversión: rentabilidad acumulada y anualizada](#op=fondo-rentabilidad): VL de 10 a 12 →
  acumulada **20 %**; una rentabilidad del 5 % en 180 días equivale a **10,40 %** anual.
- Con [Riesgo de una cartera de dos activos](#op=cartera-dos-activos): $w_1 = 60\ \%$, $w_2 = 40\ \%$,
  $\sigma_1 = 20\ \%$, $\sigma_2 = 10\ \%$, $\rho = 0,3$ → $\sigma_c = 13,74\ \%$ (frente al 16 % sin diversificar).
- Con [Evaluador de fondos](#op=evaluador-fondos): $R_F = 9\ \%$, $R_{LR} = 3\ \%$, $\sigma_F = 12\ \%$,
  $\beta = 1,2$, $R_{IM} = 7\ \%$, $TE = 4\ \%$ → Sharpe **0,50**, Treynor **0,05** e información **0,15**.

## Ventajas e inconvenientes
| Ventajas | Inconvenientes |
| --- | --- |
| La rentabilidad anualizada permite comparar plazos distintos | Anualizar plazos cortos exagera el resultado |
| La fórmula de la cartera cuantifica la diversificación | Las correlaciones cambian, sobre todo en las crisis |
| Los ratios resumen rentabilidad y riesgo en un número | Dependen del periodo elegido y del índice de referencia |

## Riesgos
- Rentabilidades pasadas no garantizan rentabilidades futuras.
- Comparar ratios calculados con periodos o frecuencias distintos.
- Confiar en una correlación baja que desaparece cuando todo cae a la vez.

## Operaciones relacionadas
- [Rentabilidad, varianza y volatilidad anualizada](#op=rentabilidad-volatilidad)

## Fuentes
- Manuales generales de gestión de carteras y teoría de carteras de Markowitz.
- Definiciones habituales de los ratios de Sharpe, Treynor e información.
- Resumen de fórmulas de asesoramiento financiero (apuntes propios): ver la
  [ficha del resumen](#ficha=conocimiento/tipos-interes/resumen-formulas-asesoramiento.md).
