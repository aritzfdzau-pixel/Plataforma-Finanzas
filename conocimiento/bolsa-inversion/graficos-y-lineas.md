---
titulo: "Gráficos y líneas: cómo leer un gráfico y qué es cada herramienta de dibujo"
idioma: es
traduccion: ""
categoria: bolsa-inversion
etiquetas: [analisis-tecnico, graficos, velas, soporte, resistencia, linea-de-tendencia, fibonacci, indicadores, tradingview]
operaciones: []
patrones: [P-034]
fecha_creacion: 2026-12-09
ultima_revision: 2026-12-09
fuentes: ["Manuales generales de análisis técnico y de mercados financieros", "Documentación pública de uso de los gráficos de TradingView (nombres de las herramientas)"]
---

# Gráficos y líneas: cómo leer un gráfico y qué es cada herramienta de dibujo

## Qué es
Un **gráfico de precios** dibuja cómo ha cambiado el precio de algo (un índice, una acción, un
bono, una divisa) con el tiempo: el tiempo va de izquierda a derecha y el precio, de abajo
arriba. Las **líneas** (tendencia, horizontales, canales, Fibonacci…) son marcas que uno mismo
dibuja encima para ordenar lo que ve. A todo esto se le llama **análisis técnico**.

## Para qué se usa
- Ver de un vistazo si algo sube, baja o va de lado, y desde cuándo.
- Marcar precios donde antes se frenó (soportes y resistencias) y fechas importantes.
- Medir cuánto ha subido o bajado algo entre dos momentos.
- Plantear **escenarios** («si la tendencia siguiera igual, en junio estaría en…»). No son
  predicciones: el gráfico cuenta lo que ya pasó.

En la plataforma, el panel de **Renta variable y renta fija** tiene dos pestañas:
- **Gráfico avanzado**: el gráfico de TradingView, con velas, temporalidades, herramientas de
  dibujo e indicadores. Lo que se dibuja ahí **se borra al recargar** la página.
- **Mis líneas**: un gráfico propio donde las líneas **se guardan** en el navegador (y en un
  archivo de copia, si se exporta). Funciona con las series oficiales de la plataforma o con un
  CSV propio.

Las dos pestañas tienen una guía con más de 60 explicaciones sencillas: cada botón, cada tipo
de línea, cada opción (color, grosor, estilo, extender…) y los indicadores más usados.

## Cómo funciona
**Leer una vela japonesa.** Cada vela resume un periodo (un minuto, un día…). El cuerpo va del
precio de apertura al de cierre; las mechas marcan el máximo y el mínimo. Verde: cerró por
encima de donde abrió; roja: por debajo.

**Temporalidad.** Es cuánto tiempo resume cada vela. Para tendencias de meses se usan velas de
un día o una semana; para el día a día, de minutos.

**Las líneas más útiles:**
- *Línea de tendencia*: una recta entre dos mínimos (o dos máximos). Si sube, la tendencia es
  alcista; si baja, bajista. Alargada hacia la derecha (rayo) dice por dónde pasaría si nada
  cambiase.
- *Línea horizontal*: un precio. Si el precio rebotó varias veces ahí, es un **soporte**; si se
  frenó al subir, una **resistencia**.
- *Canal paralelo*: dos rectas paralelas que encierran el movimiento. Salirse del canal indica
  que el comportamiento ha cambiado.
- *Retroceso de Fibonacci*: tras un movimiento, marca los niveles del 23,6 %, 38,2 %, 50 %,
  61,8 % y 78,6 % de ese movimiento. Sirve para ver cuánto se ha «devuelto».
- *Medir*: diferencia, % y días entre dos puntos.

**Opciones de cada línea:** color, grosor, estilo (continua, discontinua, de puntos), extender a
la derecha o a los dos lados, mostrar valores, texto, ocultar y borrar.

**Dónde se guardan en «Mis líneas».** Cada línea se guarda por su **fecha y valor**, no por su
posición en la pantalla. Así no se mueve al hacer zoom ni al volver otro día. El guardado es
local, en el navegador y en ese ordenador. Si se borran los datos de navegación o se usa otro
ordenador, hace falta la copia exportada (un archivo JSON). Nada se envía a ningún sitio.

## Fórmulas
Recta que pasa por los puntos $(t_1, v_1)$ y $(t_2, v_2)$ (tiempo en días), valor en la fecha $t$:
$$
v(t) = v_1 + (v_2 - v_1)\,\frac{t - t_1}{t_2 - t_1}
$$

Canal paralelo por un tercer punto $(t_3, v_3)$: la paralela está desplazada
$d = v_3 - v(t_3)$.

Retroceso de Fibonacci de un movimiento que va de $A$ (inicio) a $B$ (final), para cada
ratio $r \in \{0;\ 0{,}236;\ 0{,}382;\ 0{,}5;\ 0{,}618;\ 0{,}786;\ 1\}$:
$$
N(r) = B - (B - A)\,r
$$

Medición entre dos puntos: cambio $= v_2 - v_1$; en % $= (v_2 - v_1)/|v_1|$.

## Ejemplo resuelto
Ejemplo inventado. Un índice sube de **7.200** a **7.276** puntos. Con P-034
(`nivelesFibonacci`, comprobado con LibreOffice):

| Nivel | Valor |
| --- | --- |
| 0 % (final) | 7.276,00 |
| 38,2 % | 7.246,97 |
| 61,8 % | 7.229,03 |
| 100 % (inicio) | 7.200,00 |

Si después baja hasta 7.229, ha devuelto el 61,8 % de la subida.

Una línea de tendencia que pasa por 100 el 02/01/2026 y por 112 el 01/04/2026 sube unas
0,1348 unidades por día. Si siguiera igual (escenario), el 15/06/2026 estaría en **122,11**.
Medir de 7.208 a 7.264 da **+56 puntos (+0,78 %)**.

## Ventajas e inconvenientes
- **Ventajas**: es visual y rápido; obliga a ordenar lo que se ve; las líneas guardadas
  permiten volver a un análisis otro día.
- **Inconvenientes**: es subjetivo, porque dos personas dibujan líneas distintas sobre el mismo
  gráfico. No tiene en cuenta los fundamentales (beneficios, tipos de interés, noticias), y lo
  que funcionó en el pasado puede no repetirse.

## Riesgos
- Confundir un **escenario** con una predicción: una línea prolongada no dice qué va a pasar.
- Datos con **retraso**: muchas bolsas europeas llegan con unos 15 minutos de demora en los
  gráficos gratuitos (cada símbolo lleva su etiqueta).
- En el gráfico de TradingView los dibujos se pierden al recargar. Para guardarlos está
  «Mis líneas», y conviene exportar la copia de vez en cuando.
- Nada de esto es una recomendación de compra o venta.

## Operaciones relacionadas
- Panel de Renta variable y renta fija → pestañas «Gráfico avanzado» y «Mis líneas».
- [Índices bursátiles](#ficha=conocimiento%2Fbolsa-inversion%2Findices-bursatiles.md) y
  [Rentabilidad y volatilidad](#ficha=conocimiento%2Fbolsa-inversion%2Frentabilidad-volatilidad.md).

## Fuentes
- Manuales generales de análisis técnico y de mercados financieros (conocimiento general, texto propio).
- Nombres de las herramientas tal como aparecen en los gráficos de TradingView. ⚠️ Pendiente
  de verificar: pueden cambiar con sus versiones.
