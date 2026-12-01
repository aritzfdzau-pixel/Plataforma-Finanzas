---
titulo: "Coberturas por tramo: garantías y riesgo de cambio"
idioma: es
traduccion: ""
categoria: empresas
etiquetas: [cobertura, garantias, recortes, haircut, riesgo-de-cambio, volatilidad, tramos, analisis-de-riesgos]
operaciones: [coberturas-tramos]
patrones: [P-006, P-032]
fecha_creacion: 2026-12-01
ultima_revision: 2026-12-01
fuentes: ["Reglamento (UE) 575/2013 (CRR), art. 224: recortes supervisores de las garantías financieras", "Comité de Supervisión Bancaria de Basilea: técnicas de reducción del riesgo de crédito (marco estándar)", "BCE — tipos de cambio de referencia del euro (Portal de Datos)"]
---

# Coberturas por tramo: garantías y riesgo de cambio

## Qué es
- **Cobertura de un tramo:** qué parte del riesgo (exposición) queda respaldada por garantías,
  después de aplicarles un **recorte** (*haircut*) que refleja cuánto podría perder su valor.
- **Colchón por tipo de cambio:** si el tramo está en otra divisa, cuánto puede crecer la
  exposición en euros si el tipo de cambio se mueve en contra. Si la garantía está en una divisa
  distinta de la del tramo, cuánto puede perder de valor.
- Se calcula **tramo a tramo** (préstamo, línea de importación, póliza…) y en total.

## Para qué se usa
- En el análisis de riesgos de una empresa, para saber qué garantías hay que pedir en cada tramo.
- Para ver qué tramos quedan descubiertos y cuánta garantía adicional haría falta.
- Para dimensionar el riesgo de cambio, que también puede cubrirse con un seguro de cambio.

## Cómo funciona
- **Exposición en EUR** = importe / tipo de cambio (divisa por 1 EUR, convención BCE).
- **Movimiento adverso del tipo de cambio:** modelo lognormal con la volatilidad histórica del
  par, al plazo del tramo (con un horizonte máximo) y a un nivel de confianza (99 % o 95 %).
  La operación carga el tipo BCE del día y la volatilidad del último año de Históricos.
- **Garantía admisible** = valor × (1 − recorte). Según la divisa de la garantía:
  - si está en la **misma divisa** que el tramo, se mueve con él y no hay descuadre;
  - si está en **otra divisa** distinta del euro, se estresa a la baja con su volatilidad;
  - si está en euros y el tramo en divisa, el riesgo ya está en el colchón de la exposición.
- **Recortes por defecto** (⚠️ Pendiente de verificar, orientativos y editables; no son
  criterios de ninguna entidad):
  - efectivo 0 %, deuda pública de alta calidad 2 % y acciones de índice principal 15 %, que son
    los recortes supervisores del CRR (art. 224) a 10 días;
  - hipoteca 30 % (se computa el 70 % de la tasación) y garantía personal 100 % (no computa como
    garantía real), que son convenciones generales.
- El **objetivo de cobertura** lo fijas tú. El semáforo compara cada tramo con él: verde si lo
  alcanza, ámbar desde el 80 % del objetivo y rojo por debajo.

## Fórmulas
$$
f = e^{\,z\,\sigma\,\sqrt{T}}, \qquad E = \frac{I}{S}, \qquad E^{*} = E \cdot f_{tramo}
$$

$$
G^{*} = \frac{V}{S_G}\,(1 - h)\,g, \qquad \text{Cobertura} = \frac{G^{*}}{E^{*}}, \qquad \text{Descubierto} = \max(E^{*} - G^{*},\,0)
$$

$$
\text{Garantía adicional} = \frac{\max(\text{objetivo}\cdot E^{*} - G^{*},\,0)}{(1-h)\,g}
$$

Donde: $I$ = importe del tramo; $S$ = tipo de cambio (divisa por 1 EUR); $\sigma$ = volatilidad
anual; $T$ = años; $z$ = 2,3263 (99 %) o 1,6449 (95 %); $V$ = valor de la garantía; $h$ = recorte;
$g$ = efecto del tipo de cambio en la garantía ($f_{tramo}$ si va en la misma divisa, $1/f_{garantía}$
si va en otra divisa distinta del euro, 1 si va en euros).

## Ejemplo resuelto
Con la operación [Coberturas por tramo](#op=coberturas-tramos), datos inventados, con un objetivo
del 100 % y un 99 % de confianza (USD a 1,0850 con volatilidad del 8 %; GBP a 0,8500 con 6,5 %):

| Tramo | Exposición con colchón | Garantía admisible | Cobertura | Descubierto |
| --- | --- | --- | --- | --- |
| Préstamo 500.000 EUR; hipoteca 600.000 | 500.000,00 € | 420.000,00 € | 84,00 % | 80.000,00 € |
| Importación 300.000 USD (12 meses); efectivo 100.000 EUR | 333.055,89 € (colchón 56.558,20 €) | 100.000,00 € | 30,02 % | 233.055,89 € |
| Póliza 200.000 EUR; aval 100.000 | 200.000,00 € | 100.000,00 € | 50,00 % | 100.000,00 € |
| 150.000 GBP (6 meses); acciones 50.000 GBP | 196.385,13 € | 55.642,45 € | 28,33 % | 140.742,68 € |
| Préstamo 100.000 EUR; deuda pública 120.000 USD | 100.000,00 € | 89.981,24 € | 89,98 % | 10.018,76 € |
| **Total** | **1.329.441,02 €** | **765.623,70 €** | **57,59 %** | **563.817,33 €** |

En el primer tramo harían falta 114.285,71 € más de valor de tasación para llegar al 100 %.

Verificado con LibreOffice Calc (`EXP`, `RAIZ`, `DISTR.NORM.INV` en `referencias.fods`).

## Ventajas e inconvenientes
| Ventajas | Inconvenientes |
| --- | --- |
| Muestra tramo a tramo qué falta cubrir y por qué | Los recortes son orientativos: dependen de la política de riesgos |
| El colchón por tipo de cambio se basa en datos de mercado | La volatilidad pasada no garantiza la futura |
| Separa el riesgo de cambio del de la garantía | Supone que las divisas distintas no se compensan (prudente) |

## Riesgos
- Usar recortes que no corresponden al tipo o a la calidad real de la garantía (p. ej., deuda de
  baja calidad o acciones fuera de un índice principal).
- Volatilidad estimada en un periodo tranquilo, que subestima el colchón.
- Introducir datos reales de clientes: la herramienta es de estudio y no debe usarse con datos de terceros.

## Operaciones relacionadas
- [Coberturas por tramo: garantías y riesgo de cambio](#op=coberturas-tramos)
- [Seguro de cambio (forward)](#op=fx-forward)
- [Análisis de estados financieros](#op=analisis-estados-financieros)

## Fuentes
- Reglamento (UE) 575/2013 (CRR), art. 224: recortes supervisores de las garantías financieras.
- Comité de Supervisión Bancaria de Basilea: técnicas de reducción del riesgo de crédito.
- BCE: tipos de cambio de referencia del euro (Portal de Datos).
