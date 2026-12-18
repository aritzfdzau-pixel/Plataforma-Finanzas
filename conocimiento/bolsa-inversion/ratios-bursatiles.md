---
titulo: "Ratios bursátiles: BPA, pay-out, PER y earnings yield"
idioma: es
traduccion: ""
categoria: bolsa-inversion
etiquetas: [renta-variable, bpa, per, pay-out, earnings-yield, dividendo, valoracion]
operaciones: [ratios-bursatiles]
patrones: [P-043]
fecha_creacion: 2026-12-18
ultima_revision: 2026-12-18
fuentes: ["Manuales generales de análisis bursátil y valoración de empresas", "Resumen de fórmulas de asesoramiento financiero (apuntes propios de Aritz)"]
---

# Ratios bursátiles: BPA, pay-out, PER y earnings yield

## Qué es
Cuatro ratios básicos para relacionar el **beneficio** de una empresa con su **cotización** y con lo que
reparte a los accionistas:
- **BPA** (beneficio por acción, *EPS*): parte del beneficio neto que corresponde a cada acción.
- **Pay-out:** porcentaje del beneficio que se reparte como dividendo.
- **PER** (*price to earnings ratio*): cuántas veces paga el mercado el beneficio anual.
- **Earnings yield:** la inversa del PER; el beneficio que «rinde» cada euro invertido en la acción.

## Para qué se usa
- Comparar si una acción está cara o barata frente a su sector o a su propia historia.
- Comparar la renta variable con la renta fija: el earnings yield se puede poner al lado de la rentabilidad
  de un bono.
- Ver si la política de dividendos es sostenible (pay-out por debajo del 100 %).

## Cómo funciona
Se divide el beneficio neto entre el número de acciones para obtener el BPA; a partir de ahí, el PER y el
earnings yield relacionan el BPA con el precio, y el pay-out lo relaciona con el dividendo por acción.
Un PER alto indica que el mercado espera crecimiento del beneficio (o que la acción está cara); un PER bajo,
lo contrario.

## Fórmulas
$$
BPA = \frac{\text{Beneficio neto}}{N^{\text{o}}\ \text{de acciones}}, \qquad
\text{Pay-out} = \frac{\text{Dividendo por acción}}{BPA}
$$

$$
PER = \frac{\text{Precio}}{BPA}, \qquad \text{Earnings yield} = \frac{1}{PER} = \frac{BPA}{\text{Precio}}
$$

Donde: el beneficio neto es el del último ejercicio (o el estimado); la rentabilidad por dividendo es
dividendo por acción / precio.

## Ejemplo resuelto
Datos inventados, calculados con [Ratios bursátiles](#op=ratios-bursatiles) y verificados por sus tests:
beneficio neto 10.000.000 €, 2.000.000 de acciones, precio 60 € y dividendo 2 € por acción.
- $BPA = 10.000.000 / 2.000.000 = 5$ €.
- $\text{Pay-out} = 2 / 5 = 40\ \%$.
- $PER = 60 / 5 = 12$ veces.
- $\text{Earnings yield} = 1 / 12 = 8,333\ \%$.

## Ventajas e inconvenientes
| Ventajas | Inconvenientes |
| --- | --- |
| Muy fáciles de calcular y de comparar | Dependen del beneficio contable, que puede tener extraordinarios |
| Permiten comparar con la renta fija (earnings yield) | No sirven con pérdidas (BPA negativo) |
| El pay-out muestra la política de dividendos | No tienen en cuenta la deuda ni el crecimiento |

## Riesgos
- Comparar PER de sectores muy distintos (bancos frente a tecnológicas).
- Usar un beneficio puntual muy alto o muy bajo: el PER resultante engaña.
- Un pay-out superior al 100 % suele no ser sostenible.

## Operaciones relacionadas
- Zona **Renta variable y renta fija** → índices y acciones.

## Fuentes
- Manuales generales de análisis bursátil y valoración de empresas.
- Resumen de fórmulas de asesoramiento financiero (apuntes propios): ver la
  [ficha del resumen](#ficha=conocimiento/tipos-interes/resumen-formulas-asesoramiento.md).
