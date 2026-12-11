---
titulo: "Estructuración de financiaciones: tramos, coberturas y rentabilidad"
idioma: es
traduccion: "estructuracion-financiaciones.en.md"
categoria: empresas
etiquetas: [estructuracion, financiacion-corporativa, tramos, bullet, covenants, dscr, icr, dfn-ebitda, cfads, margin-ratchet, irs, swap, raroc, tir, deuda-maxima, sensibilidad, tornado, punto-de-ruptura]
operaciones: [estructurador-financiacion]
patrones: [P-004, P-033]
fecha_creacion: 2026-12-04
ultima_revision: 2026-12-07
fuentes: ["Manuales generales de financiación corporativa y project finance (capacidad de deuda, DSCR, CFADS)", "Comité de Supervisión Bancaria de Basilea: marco de capital y pérdida esperada (PD × LGD × EAD)", "Documentación pública de la Loan Market Association sobre préstamos sindicados (estructura de tramos y covenants), sin copiar texto"]
---

# Estructuración de financiaciones: tramos, coberturas y rentabilidad

## Qué es
**Estructurar** una financiación es decidir cuánta deuda puede pagar una empresa, en qué
**tramos** se reparte (plazos y formas de devolver), qué **coberturas** (*covenants*) tiene que
cumplir, a qué **precio** (Euríbor + margen) y si se cubre el tipo de interés con un **swap
(IRS)**. Por último, el banco comprueba si la operación le es **rentable** (TIR y RAROC).

Términos clave:
- **CFADS** (*cash flow available for debt service*): caja que genera la empresa para pagar la
  deuda, después de impuestos, inversiones (capex) y circulante.
- **DSCR** (*debt service coverage ratio*): cuántas veces cubre el CFADS el servicio de la deuda
  del año (intereses + principal).
- **ICR** (*interest coverage ratio*): cuántas veces cubre el EBITDA los intereses.
- **DFN/EBITDA**: años de EBITDA que hacen falta para pagar la deuda financiera neta.
- **Bullet**: tramo que se devuelve entero al vencimiento (normalmente se **refinancia**).
- **Margin ratchet**: rejilla que baja (o sube) el margen según un ratio (DFN/EBITDA o DSCR).
- **IRS** (*interest rate swap*): la empresa paga un tipo fijo (tipo swap) y recibe Euríbor sobre
  un nocional; así fija el coste de esa parte de la deuda.
- **TIR (IRR)** del banco: rentabilidad de los flujos del banco (lo que entrega y lo que cobra).
- **RAROC** (*risk-adjusted return on capital*): beneficio después de costes, pérdida esperada e
  impuestos sobre el capital que el banco tiene que dedicar a la operación.

## Para qué se usa
- Dimensionar la deuda de una adquisición, una inversión o una refinanciación.
- Repartir la deuda entre un tramo amortizable (A) y uno bullet (B), o añadir una línea
  revolving (RCF).
- Fijar los covenants del contrato y comprobar que no se incumplen en los escenarios.
- Poner precio a la operación y decidir si compensa al banco frente a su coste de capital.

## Cómo funciona
1. **Empresa.** Se proyecta el EBITDA y se calcula el CFADS de cada año. La **deuda máxima**
   es la menor de dos: el múltiplo máximo de DFN/EBITDA aplicado al EBITDA del año 0 (más la
   caja), y la deuda que se puede pagar respetando el DSCR mínimo (valor actual de CFADS / DSCR
   mínimo, más los tramos bullet, que se refinancian).
2. **Tramos.** Cada tramo tiene importe, plazo, perfil (lineal, francés, bullet o porcentajes
   por año), carencia de principal, margen adicional y comisión de apertura.
3. **Precio y coberturas.** El margen del año sale de la rejilla con el ratio **del cierre del
   año anterior** (retardo de un año, como en los contratos). El interés se calcula sobre el
   saldo al inicio de cada periodo con Euríbor + margen (con suelo del índice si se pacta).
4. **Resultado.** Calendario año a año, semáforos de los covenants (verde: holgura de más del
   10 % sobre el límite; amarillo: cumple justo; rojo: incumple), TIR y RAROC del banco.

5. **Sensibilidad.** Se recalcula toda la estructura moviendo un supuesto cada vez:
   - **Tornado:** cuánto cambia un resultado (DSCR mínimo, ICR mínimo, TIR o RAROC del año 1) al
     bajar y subir cada variable un paso (EBITDA, Euríbor, capex, margen, plazo del tramo A,
     coste de fondos y PD), ordenado de más a menos impacto.
   - **Tabla de dos variables:** el resultado con su semáforo en cada combinación (por ejemplo,
     EBITDA × Euríbor), para ver dónde empieza a incumplir.
   - **Punto de ruptura:** cuánto puede caer el EBITDA, o subir el Euríbor o el capex, antes de
     incumplir algún covenant (se busca por bisección).

   El EBITDA se mueve en los años de la financiación; el del año 0 (último cierre) no cambia.

Convenciones del estructurador: periodos anuales por defecto (también semestral o trimestral),
base 30/360 por defecto (también Act/360 y Act/365 con días reales), tipos nominales anuales,
TIR efectiva anual, comisión de apertura descontada del importe entregado y repartida entre los
años del plazo en el RAROC.

## Fórmulas
$$
\text{Entregado} = \sum_j \text{Importe}_j \times (1 - \text{comisión}_j)
$$
$$
\text{Ratio}_t = \frac{\text{Deuda viva al cierre de } t-1 - \text{caja}}{\text{EBITDA}_{t-1}} \quad (\text{año 1: deuda inicial y EBITDA año 0})
$$
$$
\text{Intereses}_t = \sum_j \text{Saldo}_{j,t} \times (\text{Euríbor}_t + \text{margen}_t + \text{margen adicional}_j)
$$
$$
\text{Impuestos}_t = t \times (\text{EBITDA}_t - \text{D\&A}_t - \text{Intereses}_t) \qquad \text{CFADS}_t = \text{EBITDA}_t - \text{capex}_t - \Delta\text{NOF}_t - \text{Impuestos}_t
$$
$$
\text{DSCR}_t = \frac{\text{CFADS}_t}{\text{Intereses}_t + \text{Principal}_t \ (\text{sin el bullet})} \qquad \text{ICR}_t = \frac{\text{EBITDA}_t}{\text{Intereses}_t}
$$
$$
\text{Nocional IRS}_t = \%\text{cubierto} \times \text{Deuda viva}_t \qquad \text{Coste neto swap}_t = \text{Nocional}_t \times (\text{swap} - \text{Euríbor}_t)
$$
$$
\text{RAROC}_t = \frac{\left[\text{Intereses}_t + \frac{\text{comisión}}{\text{plazo}} - (\text{Euríbor}_t + \text{dif.}) D_t - PD \cdot LGD \cdot D_t - \text{opex} \cdot D_t\right](1 - t_{banco})}{\%\text{capital} \times D_t}
$$

Donde: $D_t$ = deuda viva al inicio del año $t$. La **TIR** es la tasa que hace cero el valor
actual de los flujos del banco: $-\text{Entregado}$ en $t_0$ y el servicio de la deuda en cada
periodo (Newton-Raphson con respaldo por bisección, patrón P-004).

En el año de un bullet el DSCR se calcula **sin** el bullet (se refinancia) y se muestra el
DFN/EBITDA al vencimiento como indicador de si se puede refinanciar.

## Ejemplo resuelto
Con el [Estructurador de financiación](#op=estructurador-financiacion), caso inventado (escenario
Base): EBITDA año 0 de 10 M€ y proyección 10 / 10,5 / 11 / 11,5 / 12 / 12,5 / 13 M€ para los años
1 a 7; capex 2; ΔNOF 0,5; D&A 1,5; impuesto 25 %; caja 2. Tramo A 20 M€ lineal a 7 años, tramo B
15 M€ bullet a 7 años con +0,50 %; comisión de apertura 1 %; Euríbor 2,10 % plano; rejilla
>3,0x 2,75 % · 2,5–3,0x 2,50 % · 2,0–2,5x 2,25 % · ≤2,0x 2,00 %.

| Año | Ratio | Margen A | Deuda viva | Intereses | Principal | Servicio | CFADS | DSCR | ICR | RAROC |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 3,30x | 2,75 % | 35,00 | 1,77 | 2,86 | 4,63 | 5,82 | 1,26x | 5,6x | 15,4 % |
| 2 | 3,01x | 2,75 % | 32,14 | 1,63 | 2,86 | 4,49 | 6,16 | 1,37x | 6,4x | 15,7 % |
| 3 | 2,60x | 2,50 % | 29,29 | 1,42 | 2,86 | 4,28 | 6,48 | 1,51x | 7,7x | 14,1 % |
| 4 | 2,22x | 2,25 % | 26,43 | 1,22 | 2,86 | 4,08 | 6,81 | 1,67x | 9,4x | 12,5 % |
| 5 | 1,88x | 2,00 % | 23,57 | 1,04 | 2,86 | 3,90 | 7,14 | 1,83x | 11,5x | 11,1 % |
| 6 | 1,56x | 2,00 % | 20,71 | 0,92 | 2,86 | 3,78 | 7,48 | 1,98x | 13,5x | 11,7 % |
| 7 | 1,27x | 2,00 % | 17,86 | 0,81 | 17,86 | 18,66 | 7,83 | 2,14x (sin bullet) | 16,1x | 12,4 % |

La empresa recibe **34,65 M€** y devuelve **43,83 M€** (8,83 M€ de intereses). Cumple todos los
covenants; el más ajustado es el DSCR del año 1 (1,26x frente a 1,20x). El banco obtiene una
**TIR del 5,02 %** y un **RAROC del 15,4 %** el año 1, por encima del coste de capital del 11 %.
Si el tramo A se acorta a 6 años, el DSCR del año 1 baja a **1,14x** e incumple: la amortización
es demasiado rápida para el CFADS de ese año.

**Sensibilidad del ejemplo.** El EBITDA puede caer un **3,5 %**, el Euríbor subir **0,79 p.p.
(79 pb)** o el capex subir un **13,1 %** antes de incumplir: en los tres casos falla primero el
DSCR del año 1. En el tornado del DSCR mínimo, lo que más pesa es el EBITDA (±10 % → 1,09x /
1,42x), luego el plazo del tramo A y el capex; el coste de fondos y la PD no lo mueven (son del
banco). Con el EBITDA −10 % y el Euríbor +1 p.p., el DSCR mínimo baja a **1,04x**.

Verificado con LibreOffice Calc (calendario con sus fórmulas y `IRR` en `referencias.fods`; el
punto de ruptura, despejado del DSCR del año 1 = 1,20x).

## Ventajas e inconvenientes
| Ventajas | Inconvenientes |
| --- | --- |
| Muestra de un vistazo si la deuda se puede pagar cada año | Depende de una proyección de EBITDA que puede no cumplirse |
| El bullet alivia el servicio de los primeros años | El bullet traslada el riesgo al vencimiento (refinanciación) |
| El margin ratchet premia el desapalancamiento | El retardo de un año hace que el margen reaccione tarde |
| El IRS fija el coste de la parte cubierta | El swap tiene coste si el Euríbor baja y riesgo de cancelación |

## Riesgos
- Proyecciones de EBITDA optimistas: conviene mirar siempre el escenario pesimista y el punto de
  ruptura.
- La sensibilidad mueve un supuesto (o dos) cada vez: en la realidad suelen moverse varios a la
  vez y no siempre en la misma dirección.
- Riesgo de refinanciación del bullet si al vencimiento el DFN/EBITDA es alto o el mercado está
  cerrado.
- Subida del Euríbor en la parte no cubierta por el swap.
- Los parámetros del banco (PD, LGD, % de capital, costes) son **orientativos** y no son los de
  ninguna entidad: ℹ️ valores de ejemplo, ajústalos a la metodología de la tuya.
- Introducir datos reales de clientes: la herramienta es de estudio; usa ejemplos inventados.

## Operaciones relacionadas
- [Estructurador de financiación: tramos, coberturas y rentabilidad](#op=estructurador-financiacion)
- [Análisis de sensibilidad de una financiación](#op=sensibilidad-financiacion) (solo la sensibilidad, como operación propia)
- [Préstamo: cuadro de amortización](#op=prestamo-amortizacion)
- [Análisis de estados financieros](#op=analisis-estados-financieros)
- [Escenario de Euríbor](#op=escenario-euribor)
- [VAN y TIR](#op=van-tir)

## Fuentes
- Manuales generales de financiación corporativa y *project finance* (capacidad de deuda, DSCR,
  CFADS, perfiles de amortización).
- Comité de Supervisión Bancaria de Basilea: marco de capital y pérdida esperada.
- Documentación pública de la Loan Market Association sobre préstamos sindicados (sin copiar
  texto).
