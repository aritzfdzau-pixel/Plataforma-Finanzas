// Botón y diálogo «Preguntar a Claude» (D-072).
// El usuario escribe su pregunta, revisa (y puede editar) los datos de pantalla que se
// incluyen y decide si los copia y abre claude.ai en una pestaña nueva con su propia cuenta.
// La plataforma no envía nada: no hay fetch ni claves; solo portapapeles y un enlace.
import { h } from './dom.js';
import { APARTADOS, nombreApartado, componerMensaje, urlClaude, limpiarTexto } from '../lib/preguntar-claude.js';

const OMITIR = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'SVG', 'svg', 'CANVAS', 'IFRAME', 'BUTTON', 'DIALOG']);
const SEPARADOR_CELDA = ' | ';

function visible(el) {
  if (el.hidden) return false;
  if (typeof el.checkVisibility === 'function') return el.checkVisibility();
  return el.getClientRects().length > 0;
}

function valorDeControl(el) {
  if (el.tagName === 'SELECT') return el.selectedOptions[0]?.textContent?.trim() ?? '';
  if (el.tagName === 'TEXTAREA') return el.value;
  const tipo = (el.type || 'text').toLowerCase();
  if (['hidden', 'submit', 'button', 'reset', 'file', 'image', 'password', 'search'].includes(tipo)) return '';
  if (tipo === 'checkbox') return el.checked ? '[sí]' : '[no]';
  if (tipo === 'radio') return el.checked ? '[elegido]' : '';
  return el.value;
}

const esBloque = (el) => {
  const d = getComputedStyle(el).display;
  return !d.startsWith('inline') && d !== 'contents';
};

/** Texto visible de un elemento, con los valores de los campos y las tablas fila a fila. */
export function textoVisible(raiz) {
  const trozos = [];
  const recorrer = (nodo, enFila) => {
    if (nodo.nodeType === Node.TEXT_NODE) { trozos.push(nodo.textContent); return; }
    if (nodo.nodeType !== Node.ELEMENT_NODE) return;
    const el = nodo;
    if (OMITIR.has(el.tagName) && el !== raiz) return;
    if (el.closest('[data-sin-contexto]')) return;
    if (el !== raiz && !visible(el)) return;
    if (['INPUT', 'SELECT', 'TEXTAREA'].includes(el.tagName)) {
      const v = valorDeControl(el);
      if (v !== '') trozos.push(` ${v} `);
      return;
    }
    if (el.tagName === 'TR') {
      const celdas = [...el.children].filter(visible).map((c) => limpiarTexto(textoVisible(c)).replace(/\n/g, ' ')).filter(Boolean);
      if (celdas.length) trozos.push(`\n${celdas.join(SEPARADOR_CELDA)}\n`);
      return;
    }
    if (el.tagName === 'BR') { trozos.push('\n'); return; }
    const bloque = !enFila && el !== raiz && esBloque(el);
    if (bloque) trozos.push('\n');
    if (el.tagName === 'LI') trozos.push('• ');
    for (const hijo of el.childNodes) recorrer(hijo, enFila);
    if (bloque) trozos.push('\n');
  };
  recorrer(raiz, false);
  return trozos.join('');
}

/**
 * Prepara el diálogo y los botones `[data-preguntar-claude]` (su valor es el apartado).
 * @param {(apartado: string) => Element|null} raizDe  elemento cuyo contenido se incluye
 */
export function iniciarPreguntarClaude(raizDe) {
  const selector = h('select', { id: 'pc-apartado' },
    h('option', { value: '' }, 'No incluir datos de pantalla'),
    ...APARTADOS.map((a) => h('option', { value: a.id }, a.nombre)));
  const pregunta = h('textarea', { id: 'pc-pregunta', rows: '3', placeholder: 'Por ejemplo: ¿por qué sale este RAROC por debajo del coste de capital?' });
  const contexto = h('textarea', { id: 'pc-contexto', rows: '10', spellcheck: 'false' });
  const estado = h('p', { class: 'preguntar__estado', role: 'status' });
  const dialogo = h('dialog', { class: 'preguntar', 'aria-labelledby': 'pc-titulo', 'data-sin-contexto': '' },
    h('header', { class: 'preguntar__cabecera' },
      h('h2', { class: 'zona__titulo', id: 'pc-titulo' }, 'Preguntar a Claude'),
      h('button', { type: 'button', class: 'button', onclick: () => dialogo.close() }, 'Cerrar')),
    h('div', { class: 'preguntar__cuerpo' },
      h('label', { for: 'pc-pregunta' }, 'Tu pregunta'),
      pregunta,
      h('label', { for: 'pc-apartado' }, 'Datos de pantalla que se incluyen'),
      selector,
      h('label', { for: 'pc-contexto' }, 'Texto que se copiará (revísalo y borra lo que no quieras compartir)'),
      contexto,
      h('p', { class: 'aviso' },
        'Al pulsar «Copiar y abrir Claude» este texto se copia al portapapeles y se abre claude.ai en una pestaña nueva, con tu propia cuenta y tu plan. ',
        'Es lo único que sale del navegador, y solo cuando tú lo pulsas. No incluyas datos de clientes ni condiciones internas de ningún banco.'),
      h('div', { class: 'preguntar__acciones' },
        h('button', { type: 'button', class: 'button button--acento', id: 'pc-abrir', onclick: () => enviar(true) }, 'Copiar y abrir Claude'),
        h('button', { type: 'button', class: 'button', onclick: () => enviar(false) }, 'Solo copiar')),
      estado));
  document.body.append(dialogo);

  let editado = false;
  contexto.addEventListener('input', () => { editado = true; });
  const mensaje = () => componerMensaje({ pregunta: pregunta.value, apartado: selector.value || null, contexto: contexto.value });

  function cargarContexto() {
    editado = false;
    const raiz = selector.value ? raizDe(selector.value) : null;
    contexto.value = raiz ? limpiarTexto(textoVisible(raiz)) : '';
    contexto.disabled = !selector.value;
  }
  selector.addEventListener('change', cargarContexto);

  async function copiar(texto) {
    try { await navigator.clipboard.writeText(texto); return true; } catch { /* sin permiso */ }
    const aux = h('textarea', { class: 'visually-hidden', 'aria-hidden': 'true' });
    aux.value = texto; dialogo.append(aux); aux.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    aux.remove();
    return ok;
  }

  async function enviar(abrir) {
    const texto = mensaje();
    const copiado = await copiar(texto);
    if (abrir) {
      const url = urlClaude(texto);
      window.open(url, '_blank', 'noopener,noreferrer');
      estado.textContent = copiado
        ? (url.includes('?q=') ? 'Copiado y abierto en claude.ai. Si la pregunta no aparece escrita, pégala con Ctrl+V (⌘V).' : 'Copiado. El texto es largo: pégalo en claude.ai con Ctrl+V (⌘V).')
        : 'Abierto claude.ai, pero el navegador no ha dejado copiar: selecciona el texto de arriba y cópialo a mano.';
    } else {
      estado.textContent = copiado ? 'Copiado al portapapeles.' : 'El navegador no ha dejado copiar: selecciona el texto y cópialo a mano.';
    }
  }

  function abrirDialogo(apartado) {
    const valido = nombreApartado(apartado) ? apartado : '';
    if (selector.value !== valido || !editado) { selector.value = valido; cargarContexto(); }
    estado.textContent = '';
    if (!dialogo.open) dialogo.showModal();
    pregunta.focus();
  }

  document.addEventListener('click', (e) => {
    const boton = e.target.closest?.('[data-preguntar-claude]');
    if (!boton) return;
    abrirDialogo(boton.getAttribute('data-preguntar-claude'));
  });
  return { abrir: abrirDialogo };
}
