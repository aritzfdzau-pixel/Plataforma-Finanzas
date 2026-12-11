---
titulo: "Análisis de sensibilidad de una financiación: tornado, tabla y punto de ruptura"
idioma: es
traduccion: "sensibilidad-financiaciones.en.md"
categoria: empresas
etiquetas: [sensibilidad, tornado, punto-de-ruptura, tabla-de-dos-variables, escenarios, dscr, icr, covenants, raroc, tir, financiacion-corporativa]
operaciones: [sensibilidad-financiacion]
patrones: [P-033]
fecha_creacion: 2026-12-07
ultima_revision: 2026-12-07
fuentes: ["Manuales generales de financiación corporativa y project finance (análisis de sensibilidad y casos de estrés)", "Manuales generales de modelización financiera (tornado, tablas de datos y análisis de punto muerto)", "Comité de Supervisión Bancaria de Basilea: pruebas de resistencia (stress testing), principios generales"]
---

# Análisis de sensibilidad de una financiación: tornado, tabla y punto de ruptura

## Qué es
El **análisis de sensibilidad** mide cuánto cambia el resultado de una financiación (si la deuda
se puede pagar y cuánto gana el banco) cuando se mueve uno de sus supuestos: el EBITDA, el
Euríbor, el capex, el margen… No dice qué va a pasar; dice **qué pasaría si** y **qué supuesto
importa más**.

Tres herramientas:
- **Punto de ruptura:** cuánto puede empeorar una variable (caer el EBITDA, subir el Euríbor o el
  capex) antes de que se incumpla algún covenant.
- **Tornado:** cada variable se baja y se sube un paso, y se ordenan de más a menos impacto en un
  resultado (DSCR mínimo, ICR mínimo, TIR o RAROC del banco). La gráfica tiene forma de tornado.
- **Tabla de dos variables:** el resultado en cada combinación de dos variables (por ejemplo,
  EBITDA × Euríbor), con semáforos, para ver dónde empieza a incumplir.

## Para qué se usa
- Saber cuánto **colchón** tiene una estructura antes de romper los covenants.
- Decidir **qué supuesto** hay que revisar con más cuidado (el que más mueve el tornado).
- Preparar la **negociación**: plazo, reparto entre tramos o nivel de los covenants.
- Comprobar si conviene **cubrir el tipo de interés** (si el Euríbor pesa mucho).

## Cómo funciona
1. Se introducen los datos de la financiación (los mismos que en el estructurador: empresa,
   tramos, covenants, precio, IRS y banco) y se elige el escenario (Base, Pesimista u Optimista).
2. Cada punto del análisis **recalcula toda la estructura** con un supuesto movido. No hay
   atajos ni aproximaciones: se rehace el calendario, los covenants, la TIR y el RAROC.
3. Variables y cómo se mueven:
   - EBITDA, capex y PD: en **% del valor** (−10 % = un 10 % menos). El EBITDA se mueve en los
     años de la financiación; el del año 0 (último cierre) no cambia.
   - Euríbor, margen de la rejilla y coste de fondos: en **puntos básicos** (100 pb = 1 p.p.).
   - Plazo del tramo A (el primero que amortiza): en **años**.
4. **Punto de ruptura:** se busca por bisección el choque en el que deja de cumplirse algún
   covenant activo (EBITDA hasta −99 %, Euríbor hasta +20 p.p., capex hasta +1.000 %).
5. **Semáforos:** 🟢 holgura de más del 10 % sobre el límite, 🟡 cumple justo, 🔴 incumple (en
   DSCR e ICR, el peor año; en el RAROC, frente al coste de capital).

## Fórmulas
$$
\text{Resultado}(x) = f(\text{supuestos con } x \text{ movido}) \qquad \text{Impacto}_x = \max\{R_-, R_0, R_+\} - \min\{R_-, R_0, R_+\}
$$
$$
\text{Choque relativo: } v' = v \times (1 + x) \qquad \text{Choque en puntos: } v' = v + x
$$
$$
\text{Punto de ruptura} = \max\{x \ge 0 : \text{se cumplen todos los covenants con el choque } x\}
$$

Donde $R_-$ y $R_+$ son el resultado con la variable bajada y subida un paso, y $R_0$ el resultado
sin choques. $f$ es el modelo completo del estructurador (patrón P-033; ver la ficha de
[estructuración de financiaciones](#ficha=conocimiento%2Fempresas%2Festructuracion-financiaciones.md)).

## Ejemplo resuelto
Con el [Análisis de sensibilidad de una financiación](#op=sensibilidad-financiacion) y el caso
inventado del estructurador (tramo A 20 M€ lineal a 7 años, tramo B 15 M€ bullet, EBITDA 10 M€,
Euríbor 2,10 %, DSCR mínimo 1,20x; sin choques, el DSCR mínimo es 1,26x):

**Punto de ruptura**
- El EBITDA puede caer un **3,5 %** antes de incumplir.
- El Euríbor puede subir **0,79 p.p. (79 pb)**.
- El capex puede subir un **13,1 %**.

En los tres casos falla primero el DSCR del año 1.

**Tornado del DSCR mínimo**

| Variable (paso) | Con la bajada | Con la subida |
| --- | --- | --- |
| EBITDA (±10 %) | 1,09x 🔴 | 1,42x 🟢 |
| Plazo del tramo A (±1 año) | 1,14x 🔴 | 1,36x 🟢 |
| Capex (±20 %) | 1,34x 🟢 | 1,17x 🔴 |
| Euríbor (±100 pb) | 1,34x 🟢 | 1,19x 🔴 |
| Margen de la rejilla (±25 pb) | 1,28x 🟡 | 1,24x 🟡 |
| Coste de fondos y PD | no afectan | no afectan |

**Tabla EBITDA × Euríbor (DSCR mínimo):** con el EBITDA −10 % y el Euríbor +100 pb, el DSCR
mínimo baja a **1,04x** 🔴.

Verificado con LibreOffice Calc (`referencias.fods`): el bloque con EBITDA −10 % y Euríbor +1 p.p.
y el punto de ruptura despejado del DSCR del año 1 = 1,20x.

## Ventajas e inconvenientes
| Ventajas | Inconvenientes |
| --- | --- |
| Señala qué supuesto importa más | Mueve una o dos variables cada vez; en la realidad se mueven varias |
| El punto de ruptura da un colchón fácil de explicar | No dice la probabilidad de que ocurra |
| La tabla muestra de un vistazo dónde se incumple | Depende de que el modelo base sea correcto |
| Se recalcula todo, sin aproximaciones | Los pasos elegidos condicionan el orden del tornado |

## Riesgos
- Leer el tornado sin mirar los pasos: un paso grande en una variable estable exagera su peso.
- Confundir sensibilidad con proyección: son escenarios, no predicciones.
- Las variables suelen moverse juntas (por ejemplo, Euríbor alto y EBITDA bajo): conviene mirar
  la tabla de dos variables y el escenario pesimista.
- Los parámetros del banco (PD, LGD, capital, costes) son orientativos: ℹ️ valores de ejemplo,
  ajústalos a la metodología de tu entidad.
- Usa ejemplos inventados: la herramienta es de estudio.

## Operaciones relacionadas
- [Análisis de sensibilidad de una financiación](#op=sensibilidad-financiacion)
- [Estructurador de financiación: tramos, coberturas y rentabilidad](#op=estructurador-financiacion)
- [Escenario de Euríbor](#op=escenario-euribor)
- [VAN y TIR](#op=van-tir)

## Fuentes
- Manuales generales de financiación corporativa y *project finance* (análisis de sensibilidad y
  casos de estrés).
- Manuales generales de modelización financiera (tornado, tablas de datos, punto muerto).
- Comité de Supervisión Bancaria de Basilea: principios generales de pruebas de resistencia.
