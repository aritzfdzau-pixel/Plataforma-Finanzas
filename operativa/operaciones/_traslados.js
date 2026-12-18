// «Trasladar información» (D-074): qué datos y resultados de una operación pueden abrir otra
// con sus campos ya rellenos. La tabla es explícita: emparejar campos por nombre engaña
// («tipo» es un tipo de interés en el depósito y un tipo de cambio en FX).
//
// Cada traslado: { origen, destino, lleva: { campoDestino: fuente | [fuentes alternativas] } }.
// Una fuente es:
//   { campo: id }        valor leído de un campo del origen (porcentajes en tanto por uno)
//   { resultado: id }    valor de un resultado del origen
//   { valor: 'texto' }   texto fijo para el destino (p. ej. la opción de un selector)
//   { calculo: (v, r) => número | null }  cálculo con los valores (v) y resultados (r) del origen
// y admite `por` (multiplica el número: años → meses, M€ → €) y `si: { campo, valor }` (solo
// cuando ese campo del origen tiene ese valor o uno de una lista). Con una lista de fuentes se
// usa la primera que aplica y da un dato. Lo que no se puede trasladar se deja con su valor
// por defecto y se dice. Funciones puras, sin DOM: el fragmento #op=… no sale del navegador.

const C = (campo, extra = {}) => ({ campo, ...extra });
const R = (resultado, extra = {}) => ({ resultado, ...extra });
const F = (valor, extra = {}) => ({ valor, ...extra });

/** Parámetro del fragmento que indica la operación de la que vienen los datos. */
export const PARAM_ORIGEN = 'de';

export const TRASLADOS = [
  // ---- Préstamos e hipotecas ----
  { origen: 'prestamo-amortizacion', destino: 'tin-tae',
    lleva: { sentido: F('TIN->TAE'), tipo: C('tin'), periodicidad: C('periodicidad'), comision: C('apertura'), capital: C('capital'), cuotas: C('periodos') } },
  { origen: 'tin-tae', destino: 'prestamo-amortizacion',
    lleva: { capital: C('capital'), tin: [C('tipo', { si: { campo: 'sentido', valor: 'TIN->TAE' } }), R('tin')], periodicidad: C('periodicidad'), periodos: C('cuotas'), carencia: F('0'), apertura: C('comision') } },
  { origen: 'prestamo-amortizacion', destino: 'raroc-operacion',
    lleva: { producto: F('prestamo'), importe: C('capital'), plazo: { calculo: (v) => v.periodos / Number(v.periodicidad) }, tipoCliente: C('tin'), apertura: C('apertura') } },
  { origen: 'hipoteca-variable', destino: 'escenario-euribor',
    lleva: { capital: C('capital'), meses: C('anios', { por: 12 }), euribor: C('euribor'), diferencial: C('diferencial'), sinNegativo: C('sinNegativo') } },
  { origen: 'escenario-euribor', destino: 'hipoteca-variable',
    lleva: { capital: C('capital'), anios: C('meses', { por: 1 / 12 }), euribor: C('euribor'), diferencial: C('diferencial'), sinNegativo: C('sinNegativo') } },
  { origen: 'hipoteca-variable', destino: 'prestamo-amortizacion',
    lleva: { capital: C('capital'), tin: R('tin1'), periodicidad: F('12'), periodos: C('anios', { por: 12 }), carencia: F('0'), sistema: F('frances') } },

  // ---- Tipos de interés ----
  { origen: 'deposito-plazo', destino: 'capitalizacion',
    lleva: { capital: C('capital'), tipo: C('tipo'),
      anios: [C('dias', { si: { campo: 'modalidad', valor: 'vencimiento' }, por: 1 / 365 }), C('meses', { si: { campo: 'modalidad', valor: 'periodico' }, por: 1 / 12 })],
      periodicidad: [F('1', { si: { campo: 'modalidad', valor: 'vencimiento' } }), C('liquidacion')] } },
  { origen: 'deposito-plazo', destino: 'tipo-real',
    lleva: { incognita: F('real'), nominal: R('tae'), capital: C('capital'),
      anios: [C('dias', { si: { campo: 'modalidad', valor: 'vencimiento' }, por: 1 / 365 }), C('meses', { si: { campo: 'modalidad', valor: 'periodico' }, por: 1 / 12 })] } },
  { origen: 'deposito-plazo', destino: 'equivalencia-tipos',
    lleva: { conversion: [F('base', { si: { campo: 'modalidad', valor: 'vencimiento' } }), F('efectivo')], tipo: C('tipo'),
      baseOrigen: C('base', { si: { campo: 'modalidad', valor: 'vencimiento' } }),
      sentido: F('TIN->TAE', { si: { campo: 'modalidad', valor: 'periodico' } }), periodicidad: C('liquidacion', { si: { campo: 'modalidad', valor: 'periodico' } }) } },
  { origen: 'capitalizacion', destino: 'rentabilidad-efectiva',
    lleva: { modo: F('re'), inicial: C('capital'), final: R('compuesto'), anios: C('anios') } },
  { origen: 'capitalizacion', destino: 'tipo-real',
    lleva: { incognita: F('real'), nominal: R('tae'), capital: C('capital'), anios: C('anios') } },
  { origen: 'rentabilidad-efectiva', destino: 'capitalizacion', si: { campo: 'modo', valor: 're' },
    lleva: { capital: C('inicial'), tipo: R('re'), anios: C('anios'), periodicidad: F('1') } },
  { origen: 'rentabilidad-efectiva', destino: 'tipo-real', si: { campo: 'modo', valor: 're' },
    lleva: { incognita: F('real'), nominal: R('re'), capital: C('inicial'), anios: C('anios') } },

  // ---- Renta fija ----
  { origen: 'bono-precio-rentabilidad', destino: 'cupon-corrido',
    lleva: { cupon: { calculo: (v) => v.cupon * v.nominal / Number(v.frecuencia) }, diasPeriodo: { calculo: (v) => (v.frecuencia === '2' ? 182 : 365) },
      precio: R('importe'), tipoPrecio: F('limpio') } },
  { origen: 'letra-tesoro', destino: 'equivalencia-tipos',
    lleva: { conversion: F('base'), tipo: [C('tipo', { si: { campo: 'modo', valor: 'precio' } }), R('rentabilidad')],
      baseOrigen: [F('ACT/360', { si: { campo: 'base', valor: '360' } }), F('ACT/365')] } },

  // ---- Circulante: descuento, factoring y confirming ----
  { origen: 'descuento-comercial', destino: 'factoring',
    lleva: { nominal: C('nominal'), dias: C('dias'), tipo: C('tipo'), base: C('base') } },
  { origen: 'descuento-comercial', destino: 'confirming',
    lleva: { nominal: C('nominal'), diasAplazamiento: C('dias'), tipo: C('tipo'), base: C('base') } },
  { origen: 'factoring', destino: 'descuento-comercial',
    lleva: { nominal: C('nominal'), dias: C('dias'), tipo: C('tipo'), base: C('base') } },
  { origen: 'factoring', destino: 'confirming',
    lleva: { nominal: C('nominal'), diasAplazamiento: C('dias'), tipo: C('tipo'), base: C('base') } },
  { origen: 'confirming', destino: 'descuento-comercial',
    lleva: { nominal: C('nominal'), dias: C('diasAplazamiento'), tipo: C('tipo'), base: C('base') } },
  { origen: 'confirming', destino: 'factoring',
    lleva: { nominal: C('nominal'), dias: C('diasAplazamiento'), tipo: C('tipo'), base: C('base') } },

  // ---- Riesgo y rentabilidad de la operación (RAROC) ----
  { origen: 'poliza-credito', destino: 'raroc-operacion',
    lleva: { producto: F('credito'), importe: C('limite'), dispuesto: C('saldoMedio'), plazo: C('meses', { por: 1 / 12 }),
      tipoCliente: C('tipo'), apertura: C('apertura'), noDisponibilidad: C('noDisponibilidad') } },
  { origen: 'avales', destino: 'raroc-operacion',
    lleva: { producto: F('aval'), importe: C('importe'), plazo: C('dias', { por: 1 / 365 }), comisionRiesgo: C('riesgo'), apertura: C('formalizacion') } },
  { origen: 'estructurador-financiacion', destino: 'raroc-operacion',
    lleva: { producto: F('prestamo'), importe: { calculo: (v) => (v.importeA + v.importeB) * 1e6 }, plazo: C('plazoA'),
      tipoCliente: { calculo: (v, r) => (Number.isFinite(r.margen1) ? v.euribor + r.margen1 : null) },
      costeFondos: { calculo: (v) => v.euribor + v.costeFondos }, apertura: C('comision'),
      opex: C('opex'), pd: C('pd'), lgd: C('lgd'), ratioCapital: C('capital'), costeCapital: C('costeCapital') } },

  // ---- Divisas ----
  { origen: 'fx-forward', destino: 'fx-conversion-bce',
    lleva: { divisa: C('par'), sentido: F('EUR->DIV'), importe: C('importe'), tipo: C('spot') } },
  { origen: 'fx-forward', destino: 'escenario-tipo-cambio',
    lleva: { divisa: C('par'), importe: R('contravalorPlazo'), tipo: R('forward') } },
  { origen: 'fx-conversion-bce', destino: 'fx-forward',
    lleva: { par: C('divisa'), spot: C('tipo'), importe: [C('importe', { si: { campo: 'sentido', valor: 'EUR->DIV' } }), R('resultado')] } },
  { origen: 'fx-conversion-bce', destino: 'escenario-tipo-cambio',
    lleva: { divisa: C('divisa'), tipo: C('tipo'), importe: [C('importe', { si: { campo: 'sentido', valor: 'DIV->EUR' } }), R('resultado')] } },
  { origen: 'escenario-tipo-cambio', destino: 'fx-forward',
    lleva: { par: C('divisa'), spot: C('tipo'), importe: R('actual') } },
  { origen: 'escenario-tipo-cambio', destino: 'fx-conversion-bce',
    lleva: { divisa: C('divisa'), sentido: F('DIV->EUR'), importe: C('importe'), tipo: C('tipo') } },

  // ---- Inversión: fondos, carteras y estadística ----
  { origen: 'fondo-rentabilidad', destino: 'evaluador-fondos', lleva: { rentabilidad: R('anualizada') } },
  { origen: 'rentabilidad-indice', destino: 'evaluador-fondos', lleva: { rentabilidad: R('totalAnualizada') } },
  { origen: 'cartera-dos-activos', destino: 'evaluador-fondos', lleva: { rentabilidad: R('rentabilidad'), sigma: R('sigma') } },
  { origen: 'cartera-dos-activos', destino: 'distribucion-normal', lleva: { media: R('rentabilidad'), sigma: R('sigma') } },
  // Los datos de la estadística y los escenarios se entienden en %: 4 → 4 %.
  { origen: 'estadistica-descriptiva', destino: 'distribucion-normal', lleva: { media: R('media', { por: 0.01 }), sigma: R('desviacion', { por: 0.01 }) } },
  { origen: 'esperanza-escenarios', destino: 'distribucion-normal', lleva: { media: R('esperanza', { por: 0.01 }), sigma: R('desviacion', { por: 0.01 }) } },
  // Anualización logarítmica: media × periodos y volatilidad × √periodos (la volatilidad ya viene anualizada).
  { origen: 'rentabilidad-volatilidad', destino: 'distribucion-normal',
    lleva: { media: { calculo: (v, r) => (Number.isFinite(r.mediaLog) ? r.mediaLog * Number(v.periodosAnio) : null) }, sigma: R('volLog') } },
  { origen: 'rentabilidad-volatilidad', destino: 'evaluador-fondos',
    lleva: { rentabilidad: { calculo: (v, r) => (Number.isFinite(r.mediaLog) ? r.mediaLog * Number(v.periodosAnio) : null) }, sigma: R('volLog') } },
];

/** Traslados posibles desde una operación. */
export const trasladosDesde = (id) => TRASLADOS.filter((t) => t.origen === id);

const cumple = (si, v) => !si || (Array.isArray(si.valor) ? si.valor.includes(v[si.campo]) : v[si.campo] === si.valor);

/** Valor (número, texto, lista…) de una fuente, o undefined si no aplica o no hay dato. */
export function valorFuente(f, v, r) {
  if (!cumple(f.si, v)) return undefined;
  let x;
  if ('valor' in f) return { texto: f.valor };
  if ('campo' in f) x = v[f.campo];
  else if ('resultado' in f) x = r[f.resultado];
  else if (f.calculo) x = f.calculo(v, r);
  if (x === null || x === undefined || (typeof x === 'number' && !Number.isFinite(x))) return undefined;
  if (f.por !== undefined) return typeof x === 'number' ? x * f.por : undefined;
  return x;
}

/** Número → texto de campo con coma decimal, sin exponentes ni restos de coma flotante. */
export function numeroATexto(x) {
  const t = x.toFixed(10).replace(/0+$/, '').replace(/\.$/, '');
  return (t === '-0' ? '0' : t).replace('.', ',');
}

/** Texto que entiende el campo `c` del destino, o null si el valor no le sirve. */
export function aTextoCampo(c, x) {
  if (x && typeof x === 'object' && 'texto' in x) {
    if (c.tipo === 'seleccion' && !c.opciones.some((o) => o.valor === x.texto)) return null;
    return x.texto;
  }
  switch (c.tipo) {
    case 'porcentaje': return typeof x === 'number' ? numeroATexto(x * 100) : null;
    case 'numero': return typeof x === 'number' ? numeroATexto(x) : null;
    case 'entero': {
      if (typeof x !== 'number') return null;
      const n = Math.round(x);
      return Math.abs(x - n) < 1e-9 ? String(n) : null;
    }
    case 'seleccion': {
      const t = String(x);
      return c.opciones.some((o) => o.valor === t) ? t : null;
    }
    case 'serie': return Array.isArray(x) ? x.map(numeroATexto).join('; ') : null;
    case 'casilla': return typeof x === 'boolean' ? (x ? 'si' : 'no') : null;
    case 'lineas': return typeof x === 'string' ? x : null;
    case 'fecha': {
      const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(x));
      return m ? `${m[3]}/${m[2]}/${m[1]}` : null;
    }
    default: return null;
  }
}

/**
 * Aplica un traslado.
 * @param {object} t          traslado de TRASLADOS
 * @param {object} valores    valores leídos de los campos del origen
 * @param {Array}  resultados resultados del origen ({ id, valor })
 * @param {object} destino    definición de la operación destino (sus campos)
 * @returns {{ textos: object, llevados: string[], omitidos: string[] }} textos por id de campo y etiquetas
 */
export function aplicarTraslado(t, valores, resultados, destino) {
  const r = Object.fromEntries((resultados ?? []).map((x) => [x.id, x.valor]));
  const textos = {}; const llevados = []; const omitidos = [];
  for (const [id, fuentes] of Object.entries(t.lleva)) {
    const c = destino.campos.find((x) => x.id === id);
    if (!c) throw new Error(`Traslado ${t.origen} → ${t.destino}: el destino no tiene el campo «${id}»`);
    let texto = null; let aplica = false;
    for (const f of [].concat(fuentes)) {
      if (!cumple(f.si, valores)) continue;
      aplica = true;
      const x = valorFuente(f, valores, r);
      if (x === undefined) continue;
      texto = aTextoCampo(c, x);
      if (texto !== null) break;
    }
    if (texto !== null) { textos[id] = texto; llevados.push(c.etiqueta); } else if (aplica) omitidos.push(c.etiqueta);
  }
  return { textos, llevados, omitidos };
}

/** Fragmento de la URL que abre el destino con los textos trasladados. */
export function hashTraslado(t, textos) {
  const p = new URLSearchParams({ op: t.destino, ...textos, [PARAM_ORIGEN]: t.origen });
  return `#${p.toString()}`;
}

/** ¿Se puede trasladar desde estos valores? (algunos traslados solo valen en un modo del origen). */
export const trasladoDisponible = (t, valores) => cumple(t.si, valores);
