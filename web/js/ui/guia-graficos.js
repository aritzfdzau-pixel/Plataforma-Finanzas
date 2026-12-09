// Pinta la guía «explicado para tontos» (web/js/lib/guia-graficos.js) como desplegables (D-061).
import { h } from './dom.js';
import { GUIA, AVISO_TECNICO, totalEntradas } from '../lib/guia-graficos.js';

function entrada(e) {
  return h('details', { class: 'guia__entrada' },
    h('summary', {}, h('strong', {}, e.nombre), e.ingles ? h('span', { class: 'guia__ingles' }, ` (${e.ingles})`) : null),
    h('dl', { class: 'guia__dl' },
      h('dt', {}, 'Qué es'), h('dd', {}, e.que),
      h('dt', {}, 'Para qué sirve'), h('dd', {}, e.para),
      h('dt', {}, 'Cómo se usa'), h('dd', {}, e.como),
      ...(e.ejemplo ? [h('dt', {}, 'Ejemplo (inventado)'), h('dd', {}, e.ejemplo)] : [])));
}

/**
 * Guía completa o solo algunas secciones (`ids`). `abierta`: la primera sección desplegada.
 */
export function pintarGuia({ ids = null, titulo = 'Guía: qué es cada cosa (explicado paso a paso)', abierta = false } = {}) {
  const secciones = GUIA.filter((g) => !ids || ids.includes(g.id));
  const n = secciones.reduce((s, g) => s + g.entradas.length, 0);
  return h('section', { class: 'guia', 'aria-label': titulo },
    h('h3', { class: 'panel__subtitulo' }, `📖 ${titulo}`),
    h('p', { class: 'campo__ayuda' }, `${n} explicaciones${ids ? ` (de ${totalEntradas()} en total)` : ''}. Pulsa cada una para abrirla. `, h('strong', {}, AVISO_TECNICO)),
    secciones.map((g, k) => h('details', { class: 'guia__seccion', open: abierta && k === 0 },
      h('summary', {}, `${g.titulo} · ${g.entradas.length}`),
      h('div', { class: 'guia__lista' }, g.entradas.map(entrada)))));
}
