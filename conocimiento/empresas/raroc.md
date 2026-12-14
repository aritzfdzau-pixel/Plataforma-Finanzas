---
titulo: "RAROC: rentabilidad ajustada al riesgo de un préstamo, crédito o aval"
idioma: es
traduccion: ""
categoria: empresas
etiquetas: [raroc, rentabilidad-ajustada-al-riesgo, perdida-esperada, capital, pd, lgd, ead, pricing, eva]
operaciones: [raroc-operacion]
patrones: [P-035]
fecha_creacion: 2026-12-14
ultima_revision: 2026-12-14
fuentes: ["Manuales generales de gestión del riesgo de crédito y de rentabilidad bancaria"]
---

# RAROC: rentabilidad ajustada al riesgo de un préstamo, crédito o aval

## Qué es
El **RAROC** (*risk-adjusted return on capital*) mide cuánto gana una operación por cada euro de
**capital** que consume. A diferencia del margen, descuenta la **pérdida esperada** por impagos y
compara con el capital que hay que reservar por el riesgo.

Una operación **crea valor** si su RAROC supera el **coste de capital** (*hurdle rate*): la
rentabilidad mínima que se exige a ese capital.

## Para qué se usa
- Fijar el precio mínimo de una operación (tipo de interés o comisión).
- Comparar operaciones distintas (un préstamo frente a un aval) con la misma vara de medir.
- Ver qué palanca mejora más la rentabilidad: precio, comisiones, garantías (menor LGD o
  ponderación) o plazo.

## Cómo funciona
1. **Exposición en caso de impago (EAD):**
   - préstamo: el importe;
   - póliza o línea de crédito: lo dispuesto más una parte del no dispuesto (factor de
     conversión, **CCF**), porque el cliente suele usar más límite antes de impagar;
   - aval: el importe avalado por su CCF (no hay dinero prestado, pero puede acabar habiéndolo).
2. **Margen ordinario:** intereses menos **coste de fondos** (lo que cuesta financiar lo
   dispuesto), más comisiones. La comisión de apertura se reparte entre los años del plazo.
3. **Pérdida esperada:** PD × LGD × EAD. Es un coste más del año, como los gastos.
4. **Capital consumido:** EAD × ponderación por riesgo × ratio de capital.
5. **Beneficio:** margen ordinario − costes operativos − pérdida esperada (+ remuneración del
   capital, si se quiere), después de impuestos.
6. **RAROC** = beneficio / capital. **Valor añadido** = beneficio − coste de capital × capital.

ℹ️ Supuesto: la operación usa un **año tipo** con importes estables y un capital simplificado
(método estándar: EAD × ponderación × ratio). PD, LGD, CCF, costes y coste de capital son
supuestos de estudio, no los parámetros de ninguna entidad. Para una financiación con tramos y
calendario de amortización, el [Estructurador](#op=estructurador-financiacion) calcula el RAROC año
a año.

## Fórmulas
$$
EAD = D + CCF \cdot (L - D), \qquad PE = PD \cdot LGD \cdot EAD, \qquad K = EAD \cdot RW \cdot k
$$

$$
BAI = (i - c_f)\,D + C - O - PE + r_f\,K, \qquad RAROC = \frac{BAI\,(1 - t)}{K}
$$

$$
\text{Valor añadido} = BAI\,(1-t) - h \cdot K, \qquad i_{mín} = i + \frac{\frac{h\,K}{1-t} - BAI}{D}
$$

Donde: $L$ = importe o límite; $D$ = saldo medio dispuesto ($D = L$ en un préstamo, $0$ en un
aval); $i$ = tipo al cliente; $c_f$ = coste de fondos; $C$ = comisiones anuales; $O$ = costes
operativos; $RW$ = ponderación por riesgo; $k$ = ratio de capital; $r_f$ = remuneración del
capital; $t$ = impuesto; $h$ = coste de capital. En un aval, el mínimo se calcula sobre la
comisión de riesgo, dividiendo entre $L$.

## Ejemplo resuelto
Con la operación [RAROC de un préstamo, crédito o aval](#op=raroc-operacion) y datos inventados:
plazo 5 años, coste de fondos 3,00 %, apertura 0,50 %, costes 0,40 %, PD 1 %, LGD 45 %,
ponderación 100 %, ratio de capital 11 %, impuesto 25 % y coste de capital 11 %.

| Concepto | Préstamo 1.000.000 € al 5,50 % | Póliza 500.000 € (300.000 dispuestos) al 5,00 % | Aval 200.000 € al 1 % |
| --- | --- | --- | --- |
| EAD (CCF 50 %) | 1.000.000,00 € | 400.000,00 € | 100.000,00 € |
| Margen ordinario | 26.000,00 € | 6.800,00 € | 2.200,00 € |
| Pérdida esperada | 4.500,00 € | 1.800,00 € | 450,00 € |
| Capital consumido | 110.000,00 € | 44.000,00 € | 11.000,00 € |
| Beneficio después de impuestos | 13.125,00 € | 2.250,00 € | 712,50 € |
| **RAROC** | **11,93 %** | **5,11 %** | **6,48 %** |
| Valor añadido | 1.025,00 € | −2.590,00 € | −497,50 € |
| Mínimo para llegar al 11 % | tipo 5,363 % | tipo 6,151 % | comisión 1,332 % |

El préstamo crea valor; la póliza y el aval no llegan al coste de capital con esos precios. En la
póliza pesa el límite no usado: consume capital (por el CCF) y solo paga la comisión de no
disponibilidad. Verificado con LibreOffice Calc.

## Ventajas e inconvenientes
| Ventajas | Inconvenientes |
| --- | --- |
| Mide la rentabilidad con el riesgo y el capital, no solo con el margen | Depende mucho de supuestos (PD, LGD, CCF, coste de capital) |
| Permite comparar productos distintos y fijar un precio mínimo | Un año tipo no recoge cómo cambian el saldo y el riesgo con el tiempo |

## Riesgos
- Una PD o una LGD demasiado optimistas inflan el RAROC: conviene probar escenarios.
- El RAROC de una sola operación no recoge la vinculación del cliente ni la diversificación de la
  cartera.

## Operaciones relacionadas
- [RAROC de un préstamo, crédito o aval](#op=raroc-operacion)
- [Estructurador de financiación](#op=estructurador-financiacion)
- [Coste de una póliza de crédito](#op=poliza-credito)
- [Coste de avales y garantías](#op=avales)

## Fuentes
- Manuales generales de gestión del riesgo de crédito: pérdida esperada (PD × LGD × EAD),
  capital y rentabilidad ajustada al riesgo.
