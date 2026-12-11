// Guía «explicado para tontos» del gráfico avanzado y de «Mis líneas» (D-061). Solo texto propio
// y ejemplos inventados. Puro (sin DOM): la interfaz lo pinta como desplegables.
//
// Cada entrada: nombre (como sale en pantalla), ingles (nombre en inglés si TradingView lo usa),
// que (qué es, en una frase sencilla), para (para qué sirve), como (cómo se usa, paso a paso) y,
// si ayuda, ejemplo (siempre inventado). Los nombres y la posición de los botones de TradingView
// pueden cambiar con sus versiones: ⚠️ Pendiente de verificar en la web publicada.

export const AVISO_TECNICO = 'Las líneas y los indicadores ayudan a LEER lo que ya ha pasado. No adivinan el futuro: una línea alargada hacia la derecha es un escenario («si siguiera igual…»), no una predicción.';

export const GUIA = Object.freeze([
  {
    id: 'basico',
    titulo: 'Lo básico: cómo leer el gráfico',
    entradas: [
      { nombre: 'El gráfico', que: 'Un dibujo de cómo ha cambiado un precio con el tiempo.', para: 'Ver de un vistazo si algo ha subido, bajado o se ha quedado quieto.', como: 'De izquierda a derecha pasa el tiempo (lo más reciente, a la derecha). De abajo arriba, el precio: cuanto más alto, más caro.' },
      { nombre: 'Eje horizontal (abajo)', ingles: 'Time axis', que: 'La línea de fechas u horas.', para: 'Saber cuándo pasó cada cosa.', como: 'Pon el ratón encima de un punto del gráfico y mira abajo: te dice la fecha y la hora.' },
      { nombre: 'Eje vertical (derecha)', ingles: 'Price scale', que: 'La regla de precios.', para: 'Saber cuánto valía en cada momento.', como: 'La etiqueta de color que sale en esa regla es el último precio.' },
      { nombre: 'Vela japonesa', ingles: 'Candlestick', que: 'Cada «palito con caja» resume un periodo (un minuto, un día…).', para: 'Ver en una sola pieza cómo empezó, cómo acabó y hasta dónde llegó el precio en ese periodo.', como: 'La caja (cuerpo) va del precio de apertura al de cierre. Los pelos de arriba y abajo (mechas) marcan el máximo y el mínimo. Verde (o hueca): cerró más arriba de lo que abrió; roja: cerró más abajo.', ejemplo: 'Una vela diaria con apertura 100, máximo 104, mínimo 98 y cierre 103 es verde: cuerpo de 100 a 103, mecha de arriba hasta 104 y de abajo hasta 98.' },
      { nombre: 'O · H · L · C (arriba a la izquierda)', ingles: 'Open · High · Low · Close', que: 'Apertura, máximo, mínimo y cierre de la vela que señalas con el ratón.', para: 'Leer los números exactos de una vela.', como: 'Mueve el ratón por el gráfico y esos números cambian. A su lado salen el cambio y el % frente a la vela anterior.' },
      { nombre: 'Temporalidad (el «1», «1D»…)', ingles: 'Interval / Timeframe', que: 'Cuánto tiempo resume cada vela: 1 = un minuto, 60 = una hora, 1D = un día, 1S = una semana, 1M = un mes.', para: 'Ver el detalle (minutos) o la película larga (días, semanas).', como: 'Pulsa el número junto al nombre del símbolo y elige otra. Para ver tendencias de meses, usa 1D o 1S; para el día a día, 1 o 5 minutos.' },
      { nombre: 'Rangos (1D, 5D, 1M, 3M, 6M, YTD, 1A, 5A, Todos)', ingles: 'Date ranges', que: 'Botones de abajo para ver de golpe un periodo: un día, cinco días, un mes… YTD = desde el 1 de enero de este año.', para: 'Saltar rápido a un periodo sin hacer zoom a mano.', como: 'Pulsa uno: el gráfico se ajusta y elige solo una temporalidad adecuada.' },
      { nombre: 'Volumen (las barras de abajo)', ingles: 'Volume', que: 'Cuánto se ha negociado en cada vela.', para: 'Saber si un movimiento tiene «fuerza»: una subida con mucho volumen suele contar más que una con poco.', como: 'Barra alta = mucha gente comprando y vendiendo en ese rato. En índices calculados o CFD puede no salir o no ser el volumen real del mercado.' },
      { nombre: 'Vender / Comprar y la diferencia entre ellos', ingles: 'Bid / Ask · Spread', que: 'El precio al que te comprarían (vender) y al que te venderían (comprar). La diferencia entre los dos es el spread.', para: 'Entender que operar tiene un coste: compras un poco más caro y vendes un poco más barato.', como: 'En este widget no se opera: solo se mira. Si ves esos botones, son informativos.', ejemplo: 'Vender 100,0 y comprar 100,2: el spread es 0,2.' },
      { nombre: 'Cerrado / Mercado cerrado', ingles: 'Closed', que: 'La bolsa de ese símbolo no está abierta ahora.', para: 'Saber que el precio no se mueve porque no hay negociación, no porque falle.', como: 'El último precio es el del cierre. Algunos CFD siguen moviéndose fuera de hora.' },
      { nombre: 'La «D» y el «tiempo real»', ingles: 'Delayed / Real-time', que: 'Una D junto al símbolo significa que el dato llega con retraso (unos 15 minutos en muchas bolsas europeas).', para: 'No tomar un precio retrasado por el de ahora mismo.', como: 'En este panel cada índice lleva su etiqueta: «tiempo real (indicativo)» o «con retraso».' },
      { nombre: 'Símbolo y fuente (SPX · TVC, BME:IBC…)', ingles: 'Symbol · Exchange', que: 'El nombre corto del valor y quién da el dato (la bolsa, un bróker o TradingView).', para: 'Saber qué estás mirando: el índice oficial, un CFD que lo copia o un cálculo de TradingView.', como: 'Pulsa el nombre para buscar otro: escribe «IBEX», «AAPL», «SAN»…' },
      { nombre: 'Escala automática, logarítmica y en %', ingles: 'Auto · Log · Percent scale', que: 'Formas de dibujar la regla de precios. Logarítmica: la misma distancia significa el mismo % (de 10 a 20 ocupa lo mismo que de 100 a 200).', para: 'Logarítmica, en periodos largos con subidas grandes; en %, para comparar varios símbolos.', como: 'Botones de abajo a la derecha (A = automática, L = logarítmica, % = porcentaje).' },
      { nombre: 'Zona horaria (UTC+1…)', ingles: 'Time zone', que: 'La hora con la que se dibujan las velas.', para: 'Que las horas cuadren con las tuyas (Madrid es UTC+1 en invierno y UTC+2 en verano).', como: 'Abajo a la derecha; en este panel ya va en hora de Madrid.' },
    ],
  },
  {
    id: 'barra',
    titulo: 'La barra de herramientas de la izquierda (de arriba abajo)',
    entradas: [
      { nombre: 'Cruz / cursor', ingles: 'Cross / Cursor', que: 'El puntero normal; con la cruz ves fecha y precio exactos donde señalas.', para: 'Mirar sin dibujar nada.', como: 'Púlsalo cuando quieras dejar de dibujar. Tecla Esc: cancela el dibujo a medias.' },
      { nombre: 'Líneas de tendencia', ingles: 'Trend line tools', que: 'El grupo de rectas: línea de tendencia, rayo, línea extendida, ángulo, horizontal, rayo horizontal, vertical y cruz.', para: 'Marcar hacia dónde va el precio o niveles importantes.', como: 'Pulsa la flechita junto al icono para ver todas. Detalle de cada una en «Tipos de línea».' },
      { nombre: 'Fibonacci y Gann', ingles: 'Gann and Fibonacci tools', que: 'Herramientas que dibujan varias líneas a la vez según unos porcentajes fijos (23,6 %, 38,2 %, 50 %, 61,8 %…).', para: 'Ver hasta dónde ha «deshecho» el precio una subida o una bajada.', como: 'La más usada es «Retroceso de Fibonacci»: clic en el inicio del movimiento y clic en el final.' },
      { nombre: 'Patrones', ingles: 'Patterns', que: 'Plantillas para dibujar figuras de varios puntos (XABCD, cabeza y hombros, triángulos…).', para: 'Marcar figuras que algunos analistas buscan.', como: 'Avanzado: se van haciendo clics en cada punto. No hace falta para empezar.' },
      { nombre: 'Previsión y medición', ingles: 'Forecasting and measurement', que: 'Herramientas para medir: posición larga/corta (entrada, objetivo y stop), rango de precios, rango de fechas…', para: 'Saber cuánto ha subido o bajado algo entre dos puntos, o cuánto ganarías/perderías con un escenario.', como: '«Rango de fechas y precios»: arrastra de un punto a otro y te dice la diferencia, el % y el número de velas.' },
      { nombre: 'Pincel y formas', ingles: 'Brush / Shapes', que: 'Dibujo libre, rectángulos, círculos, flechas…', para: 'Rodear una zona o señalar algo a mano.', como: 'El rectángulo es el más útil: marca una zona de precios entre dos fechas.' },
      { nombre: 'Texto y notas', ingles: 'Text / Notes', que: 'Escribir encima del gráfico.', para: 'Apuntar por qué has dibujado algo («aquí salió el dato de empleo»).', como: 'Clic donde quieras el texto y escribe.' },
      { nombre: 'Iconos', ingles: 'Icons / Emoji', que: 'Pegatinas (caritas, flechas…).', para: 'Señalar algo de forma visual.', como: 'Elige uno y haz clic en el gráfico.' },
      { nombre: 'Regla (medir)', ingles: 'Measure', que: 'Mide la distancia entre dos puntos sin dejar nada dibujado.', para: 'Una medición rápida de cuánto subió o bajó.', como: 'Clic en el primer punto, clic en el segundo; se borra al hacer otro clic.' },
      { nombre: 'Lupa (zoom)', ingles: 'Zoom in', que: 'Acercar una zona.', para: 'Ver con detalle un trozo.', como: 'Pulsa y arrastra un recuadro sobre la zona. También: rueda del ratón sobre el gráfico.' },
      { nombre: 'Imán', ingles: 'Magnet mode', que: 'Hace que, al dibujar, el punto «se pegue» al precio de la vela más cercana (apertura, máximo, mínimo o cierre).', para: 'Que tus líneas empiecen justo en un máximo o un mínimo, sin pulso perfecto.', como: 'Actívalo y dibuja como siempre. En «Mis líneas» el imán es suave: solo pega el punto si haces clic cerca de la línea del precio.' },
      { nombre: 'Mantener modo dibujo', ingles: 'Stay in drawing mode', que: 'La herramienta sigue elegida después de dibujar.', para: 'Dibujar varias líneas seguidas sin volver a pulsar el icono.', como: 'Actívalo; para salir, pulsa la cruz o Esc.' },
      { nombre: 'Candado (bloquear dibujos)', ingles: 'Lock all drawings', que: 'Impide mover o borrar tus dibujos sin querer.', para: 'Que no se te descoloque nada al mover el gráfico.', como: 'Púlsalo otra vez para desbloquear.' },
      { nombre: 'Ojo (ocultar)', ingles: 'Hide all drawings', que: 'Esconde tus dibujos sin borrarlos.', para: 'Ver el gráfico limpio un momento.', como: 'Púlsalo otra vez para que vuelvan.' },
      { nombre: 'Papelera', ingles: 'Remove drawings', que: 'Borra dibujos (o indicadores).', para: 'Empezar de cero.', como: 'Ojo: en el gráfico de TradingView de esta web los dibujos se borran solos al recargar; si quieres guardarlos, usa «Mis líneas».' },
    ],
  },
  {
    id: 'lineas',
    titulo: 'Tipos de línea: qué es cada una y cuándo usarla',
    entradas: [
      { nombre: 'Línea de tendencia', ingles: 'Trend line', que: 'Una recta entre dos puntos que tú eliges.', para: 'Ver hacia dónde va el precio: si la recta sube, tendencia alcista; si baja, bajista.', como: 'Clic en un mínimo y clic en otro mínimo más a la derecha (en subidas) o en dos máximos (en bajadas).', ejemplo: 'Mínimos de 100 en enero y 112 en abril: la recta sube unas 0,13 unidades por día.' },
      { nombre: 'Rayo', ingles: 'Ray', que: 'Una línea de tendencia que sigue para siempre hacia la derecha.', para: 'Ver dónde estaría la tendencia en el futuro si siguiera igual (escenario, no predicción).', como: 'Igual que la de tendencia: dos clics. En «Mis líneas» es la opción «Extender: a la derecha».' },
      { nombre: 'Línea extendida', ingles: 'Extended line', que: 'Una recta que sigue hacia los dos lados.', para: 'Ver si el precio ya tocó esa misma recta en el pasado.', como: 'Dos clics. En «Mis líneas»: «Extender: a los dos lados».' },
      { nombre: 'Ángulo de tendencia', ingles: 'Trend angle', que: 'Una línea de tendencia que además te dice su inclinación en grados.', para: 'Comparar si una subida es más empinada que otra.', como: 'Dos clics. Ojo: el ángulo cambia si haces zoom, así que compara mejor la pendiente por día.' },
      { nombre: 'Línea horizontal', ingles: 'Horizontal line', que: 'Una raya plana a un precio, de lado a lado.', para: 'Marcar un soporte (precio donde antes dejó de bajar) o una resistencia (donde dejó de subir).', como: 'Un solo clic a la altura del precio.', ejemplo: 'Si el índice rebotó tres veces en 7.200, una horizontal en 7.200 marca ese soporte.' },
      { nombre: 'Rayo horizontal', ingles: 'Horizontal ray', que: 'Una horizontal que empieza en un punto y sigue a la derecha.', para: 'Marcar un nivel desde el momento en que apareció.', como: 'Un clic donde empieza.' },
      { nombre: 'Línea vertical', ingles: 'Vertical line', que: 'Una raya de arriba abajo en una fecha.', para: 'Marcar un día concreto: una noticia, una reunión del banco central, un resultado…', como: 'Un clic en la fecha.' },
      { nombre: 'Canal paralelo', ingles: 'Parallel channel', que: 'Dos rectas paralelas, como los bordes de una carretera.', para: 'Ver el «pasillo» por el que se mueve el precio: si se sale, cambia el comportamiento.', como: 'Clic, clic (la primera recta) y un tercer clic donde va la paralela.' },
      { nombre: 'Retroceso de Fibonacci', ingles: 'Fib retracement', que: 'Varias líneas horizontales a 0 %, 23,6 %, 38,2 %, 50 %, 61,8 %, 78,6 % y 100 % de un movimiento.', para: 'Tras una subida, ver cuánto de esa subida se ha «devuelto» al bajar (y al revés).', como: 'Clic en el inicio del movimiento y clic en el final. El 0 % queda en el final y el 100 % en el inicio.', ejemplo: 'Sube de 7.200 a 7.276: el 61,8 % queda en 7.229,03 (si baja hasta ahí, ha devuelto el 61,8 % de la subida).' },
      { nombre: 'Rectángulo', ingles: 'Rectangle', que: 'Una caja entre dos esquinas.', para: 'Marcar una zona de precios durante un tiempo (por ejemplo, un periodo en que el precio estuvo encerrado).', como: 'Clic en una esquina y clic en la opuesta.' },
      { nombre: 'Texto', ingles: 'Text', que: 'Una nota escrita en el gráfico.', para: 'Acordarte de por qué dibujaste algo.', como: 'Un clic y escribe.' },
      { nombre: 'Medir', ingles: 'Price range / Measure', que: 'Una flecha entre dos puntos con la diferencia, el % y los días.', para: 'Saber cuánto subió o bajó algo entre dos fechas.', como: 'Clic en el primer punto y clic en el segundo.', ejemplo: 'De 7.208 a 7.264: +56 puntos, +0,78 %.' },
    ],
  },
  {
    id: 'opciones',
    titulo: 'Opciones de cada línea (el menú al hacer doble clic o al seleccionarla)',
    entradas: [
      { nombre: 'Color', ingles: 'Color', que: 'El color de la línea.', para: 'Distinguir a simple vista: por ejemplo, verde para soportes y rojo para resistencias.', como: 'Elige uno de la paleta.' },
      { nombre: 'Grosor', ingles: 'Width / Thickness', que: 'Lo gorda que se ve la línea (1, 2, 3, 4).', para: 'Que las importantes se vean más.', como: 'Más grosor = más importante, por costumbre.' },
      { nombre: 'Estilo: continua, discontinua o de puntos', ingles: 'Line style: solid, dashed, dotted', que: 'Cómo se pinta la raya.', para: 'Por costumbre, continua = nivel firme; discontinua o de puntos = nivel dudoso o escenario.', como: 'Elige el estilo en el menú.' },
      { nombre: 'Extender a la izquierda / a la derecha', ingles: 'Extend left / right', que: 'Alargar la línea más allá de los dos puntos.', para: 'A la derecha: ver por dónde pasaría la línea en el futuro (escenario). A la izquierda: ver si ya funcionó en el pasado.', como: 'Marca la casilla del lado que quieras.' },
      { nombre: 'Etiquetas de precio', ingles: 'Price labels', que: 'Escribe el precio de cada extremo de la línea en la regla de la derecha.', para: 'Leer el nivel exacto sin calcularlo.', como: 'Marca la casilla.' },
      { nombre: 'Estadísticas', ingles: 'Stats: price change, percent, bars, angle', que: 'Muestra junto a la línea cuánto cambia el precio, en %, en cuántas velas y su ángulo.', para: 'Medir una tendencia sin otra herramienta.', como: 'Marca lo que quieras ver.' },
      { nombre: 'Texto en la línea', ingles: 'Text', que: 'Una etiqueta escrita en la propia línea.', para: 'Ponerle nombre: «soporte 2025», «máximo del año»…', como: 'Escríbelo en el campo de texto.' },
      { nombre: 'Visibilidad por temporalidad', ingles: 'Visibility', que: 'En qué temporalidades se ve la línea (solo en diario, en todas…).', para: 'Que una línea de largo plazo no te ensucie el gráfico de minutos.', como: 'Pestaña «Visibilidad» del menú.' },
      { nombre: 'Bloquear', ingles: 'Lock', que: 'Esa línea no se puede mover ni borrar sin quitar el candado.', para: 'Proteger las líneas importantes.', como: 'Icono del candado en la barrita que sale al seleccionarla.' },
      { nombre: 'Plantilla', ingles: 'Template', que: 'Guardar tu combinación de color, grosor y estilo para reutilizarla.', para: 'Que todos tus soportes se vean igual sin configurarlos uno a uno.', como: 'Menú de la línea → Plantilla → Guardar como.' },
      { nombre: 'Orden (traer al frente / enviar atrás)', ingles: 'Visual order', que: 'Qué dibujo queda encima cuando se cruzan.', para: 'Que no se tapen entre sí.', como: 'Clic derecho sobre el dibujo → Orden visual.' },
    ],
  },
  {
    id: 'indicadores',
    titulo: 'Indicadores más usados (botón «Indicadores» de arriba)',
    entradas: [
      { nombre: 'Media móvil simple (SMA)', ingles: 'Simple moving average', que: 'La media de los últimos N cierres, recalculada cada día; se dibuja como una línea suave.', para: 'Quitar el «ruido» y ver la dirección de fondo. Si el precio está por encima de su media, el tono reciente es alcista.', como: 'Indicadores → «Moving Average» → elige N (20, 50 o 200 son habituales).', ejemplo: 'Media de 5 días con cierres 10, 11, 12, 11 y 13: (10 + 11 + 12 + 11 + 13) / 5 = 11,4.' },
      { nombre: 'Media móvil exponencial (EMA)', ingles: 'Exponential moving average', que: 'Una media que da más peso a los días recientes.', para: 'Reaccionar antes a los cambios que la simple.', como: 'Indicadores → «EMA».' },
      { nombre: 'RSI (índice de fuerza relativa)', ingles: 'Relative Strength Index', que: 'Un número de 0 a 100 que compara las subidas recientes con las bajadas recientes (normalmente de 14 velas).', para: 'Ver si un movimiento ha sido muy fuerte: por encima de 70 se suele decir «sobrecomprado»; por debajo de 30, «sobrevendido».', como: 'Sale en un panel debajo del gráfico. No es una orden de comprar o vender: un mercado fuerte puede seguir mucho tiempo por encima de 70.' },
      { nombre: 'MACD', ingles: 'Moving Average Convergence Divergence', que: 'La diferencia entre dos medias exponenciales (12 y 26) y una media de esa diferencia (9).', para: 'Ver cambios de ritmo: cuando la línea MACD cruza su media, el impulso cambia.', como: 'Sale debajo del gráfico con dos líneas y unas barras (histograma).' },
      { nombre: 'Bandas de Bollinger', ingles: 'Bollinger Bands', que: 'Una media (normalmente de 20) con una banda por encima y otra por debajo a 2 desviaciones típicas.', para: 'Ver si el precio se mueve mucho o poco: bandas anchas = mucha volatilidad; estrechas = calma.', como: 'Indicadores → «Bollinger Bands».' },
      { nombre: 'Volumen', ingles: 'Volume', que: 'Las barras de cuánto se ha negociado.', para: 'Confirmar si un movimiento tiene respaldo.', como: 'Suele venir puesto; si no, Indicadores → «Volume».' },
      { nombre: 'VWAP', ingles: 'Volume Weighted Average Price', que: 'El precio medio del día ponderado por lo que se ha negociado en cada precio.', para: 'Saber si el precio actual está por encima o por debajo del precio «medio» al que se ha operado hoy.', como: 'Indicadores → «VWAP». Solo tiene sentido en temporalidades de minutos u horas.' },
    ],
  },
  {
    id: 'conceptos',
    titulo: 'Ideas que vas a oír',
    entradas: [
      { nombre: 'Soporte', ingles: 'Support', que: 'Un precio donde antes el valor dejó de bajar y rebotó.', para: 'Saber dónde puede costarle bajar más (escenario, no certeza).', como: 'Busca mínimos parecidos y pon una horizontal.' },
      { nombre: 'Resistencia', ingles: 'Resistance', que: 'Un precio donde antes dejó de subir y se dio la vuelta.', para: 'Saber dónde puede costarle subir más.', como: 'Busca máximos parecidos y pon una horizontal.' },
      { nombre: 'Ruptura', ingles: 'Breakout', que: 'Cuando el precio atraviesa con claridad un soporte o una resistencia.', para: 'Indica que el comportamiento anterior puede haber cambiado.', como: 'Muchos esperan a que la vela CIERRE al otro lado, no solo a que lo toque un momento.' },
      { nombre: 'Tendencia alcista, bajista o lateral', ingles: 'Uptrend / Downtrend / Range', que: 'Alcista: máximos y mínimos cada vez más altos. Bajista: cada vez más bajos. Lateral: va y viene entre dos niveles.', para: 'Saber en qué «modo» está el mercado.', como: 'Mira los últimos máximos y mínimos de izquierda a derecha.' },
      { nombre: 'Volatilidad', ingles: 'Volatility', que: 'Cuánto se mueve el precio arriba y abajo.', para: 'Medir el riesgo: más volatilidad, más incertidumbre.', como: 'Velas grandes y bandas de Bollinger anchas = volatilidad alta. En Históricos tienes la volatilidad calculada.' },
    ],
  },
]);

/** Número total de explicaciones (para el resumen de la guía). */
export const totalEntradas = () => GUIA.reduce((s, g) => s + g.entradas.length, 0);
