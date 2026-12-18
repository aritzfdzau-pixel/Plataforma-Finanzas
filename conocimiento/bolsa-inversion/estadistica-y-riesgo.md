---
titulo: "Estadística para la inversión: varianza, esperanza y distribución normal"
idioma: es
traduccion: ""
categoria: bolsa-inversion
etiquetas: [estadistica, varianza, desviacion-tipica, esperanza-matematica, escenarios, distribucion-normal, campana-de-gauss, riesgo]
operaciones: [estadistica-descriptiva, esperanza-escenarios, distribucion-normal]
patrones: [P-038, P-039, P-040]
fecha_creacion: 2026-12-18
ultima_revision: 2026-12-18
fuentes: ["Manuales generales de estadística descriptiva y probabilidad", "Funciones VAR.P, VAR.S, DESVEST.P y DISTR.NORM.ESTAND de LibreOffice Calc (definiciones)", "Resumen de fórmulas de asesoramiento financiero (apuntes propios de Aritz)"]
---

# Estadística para la inversión: varianza, esperanza y distribución normal

## Qué es
Tres herramientas básicas para medir el **riesgo** de una inversión:
- **Varianza y desviación típica:** cuánto se separan los datos (p. ej. rentabilidades anuales) de su media. La
  desviación típica de las rentabilidades es la **volatilidad**.
- **Esperanza matemática:** el resultado medio de una inversión con varios escenarios, cada uno con su
  probabilidad.
- **Distribución normal (campana de Gauss):** el modelo que supone que las rentabilidades se reparten de
  forma simétrica alrededor de la media; permite decir entre qué valores estará la rentabilidad con una
  probabilidad dada.

## Para qué se usa
- Comparar el riesgo de dos fondos o acciones con la misma rentabilidad media.
- Valorar una decisión con escenarios (optimista, base, pesimista).
- Explicar a un cliente el rango razonable de resultados de una cartera en un año.

## Cómo funciona
- La **varianza** suma los cuadrados de las desviaciones respecto a la media y los divide entre $n$
  (poblacional, la del resumen de fórmulas) o entre $n - 1$ (muestral, la que usan VAR.S y la mayoría de
  programas cuando los datos son una muestra). La desviación típica es su raíz cuadrada y tiene las mismas
  unidades que los datos.
- La **esperanza** pondera cada escenario por su probabilidad; las probabilidades deben sumar 100 %.
- En una **normal**, aproximadamente el 68 % de los resultados cae en $\mu \pm \sigma$, el 95 % en
  $\mu \pm 2\sigma$ y el 99,7 % en $\mu \pm 3\sigma$ (los apuntes redondean este último a 99 %).

## Fórmulas
$$
\bar X = \frac{\sum X_i}{n}, \qquad S^2 = \frac{\sum (X_i - \bar X)^2}{n}, \qquad S = \sqrt{S^2}, \qquad s^2 = \frac{\sum (X_i - \bar X)^2}{n-1}
$$

$$
E(x) = \sum x_i \cdot P(x_i), \qquad \sigma^2 = \sum P(x_i)\,(x_i - E(x))^2, \qquad \sum P(x_i) = 1
$$

$$
P(\mu - k\sigma \le X \le \mu + k\sigma) \approx 68\ \%\ (k = 1),\ 95\ \%\ (k = 2),\ 99{,}7\ \%\ (k = 3)
$$

Donde: $X_i$ = cada dato; $n$ = número de datos; $x_i$ = resultado del escenario $i$; $P(x_i)$ = su
probabilidad; $\mu$ = media; $\sigma$ = desviación típica.

## Ejemplo resuelto
Datos inventados, calculados con las operaciones y verificados por sus tests:
- Con [Varianza y desviación típica](#op=estadistica-descriptiva), los datos 2, 4 y 6: media 4;
  $S^2 = 2,6667$; $S = 1,6330$ (muestral: $s^2 = 4$; $s = 2$).
- Con [Esperanza matemática de escenarios](#op=esperanza-escenarios), un 10 con probabilidad 60 % y un −5 con
  probabilidad 40 %: $E(x) = 4$.
- Con [Distribución normal (campana de Gauss)](#op=distribucion-normal), $\mu = 8\ \%$ y $\sigma = 15\ \%$:
  $[-7\ \%, 23\ \%]$ (68 %), $[-22\ \%, 38\ \%]$ (95 %) y $[-37\ \%, 53\ \%]$ (99,7 %).

## Ventajas e inconvenientes
| Ventajas | Inconvenientes |
| --- | --- |
| Medidas sencillas y universales del riesgo | La desviación típica castiga igual las subidas que las bajadas |
| La esperanza resume escenarios en un solo número | Depende de probabilidades que suelen ser subjetivas |
| La normal da rangos fáciles de explicar | Las rentabilidades reales tienen colas más gruesas que la normal |

## Riesgos
- Confundir varianza poblacional y muestral: con pocos datos la diferencia es grande.
- Usar la volatilidad histórica como si fuera la futura.
- Creer que un resultado fuera de $\mu \pm 3\sigma$ es imposible: en mercados ocurre más de lo que dice la
  normal.

## Operaciones relacionadas
- [Varianza y desviación típica](#op=estadistica-descriptiva)
- [Esperanza matemática de escenarios](#op=esperanza-escenarios)
- [Distribución normal (campana de Gauss)](#op=distribucion-normal)
- [Rentabilidad, varianza y volatilidad anualizada](#op=rentabilidad-volatilidad)

## Fuentes
- Manuales generales de estadística descriptiva y probabilidad.
- Definiciones de VAR.P, VAR.S, DESVEST.P y DISTR.NORM.ESTAND de LibreOffice Calc.
- Resumen de fórmulas de asesoramiento financiero (apuntes propios): ver la
  [ficha del resumen](#ficha=conocimiento/tipos-interes/resumen-formulas-asesoramiento.md).
