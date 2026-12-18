// Campana de Gauss en SVG propio (D-073): curva de densidad con las bandas μ ± σ, μ ± 2σ y μ ± 3σ
// sombreadas y una tabla con los intervalos como alternativa accesible. Sin librerías.
import { h } from './dom.js';
import { formatear } from '../lib/formato.js';
import { curvaNormal, intervalosNormal } from '../../../operativa/lib/finanzas.js';

const NS = 'http://www.w3.org/2000/svg';
const s = (tag, attrs = {}, ...hijos) => {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== null && v !== undefined) el.setAttribute(k, String(v));
  for (const c of hijos.flat()) if (c) el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return el;
};

/** @param {{ mu: number, sigma: number, formato?: string, titulo?: string }} g */
export function campanaNormal({ mu, sigma, formato = 'pct:1', titulo = 'Distribución normal' }) {
  const puntos = curvaNormal(mu, sigma);
  const intervalos = intervalosNormal(mu, sigma);
  const W = 720, H = 260, M = { t: 14, r: 16, b: 40, l: 16 };
  const iw = W - M.l - M.r, ih = H - M.t - M.b;
  const xMin = puntos[0].x, xMax = puntos.at(-1).x;
  const yMax = Math.max(...puntos.map((p) => p.y));
  const X = (x) => M.l + ((x - xMin) / (xMax - xMin)) * iw;
  const Y = (y) => M.t + ih - (y / yMax) * ih;
  const camino = (filtro) => {
    const tramo = puntos.filter(filtro);
    return `M${X(tramo[0].x).toFixed(1)},${Y(0).toFixed(1)}${tramo.map((p) => `L${X(p.x).toFixed(1)},${Y(p.y).toFixed(1)}`).join('')}L${X(tramo.at(-1).x).toFixed(1)},${Y(0).toFixed(1)}Z`;
  };
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `${titulo}: media ${formatear(mu, formato)}, desviación típica ${formatear(sigma, formato)}` });
  // Bandas de fuera hacia dentro, para que la central quede encima
  for (const iv of [...intervalos].reverse()) {
    svg.append(s('path', { d: camino((p) => p.x >= iv.inferior - 1e-12 && p.x <= iv.superior + 1e-12), class: `campana__banda campana__banda--${iv.k}` }));
  }
  svg.append(
    s('line', { x1: M.l, x2: M.l + iw, y1: Y(0), y2: Y(0), class: 'campana__eje' }),
    s('line', { x1: X(mu), x2: X(mu), y1: Y(0), y2: M.t, class: 'campana__media' }),
    s('path', { d: puntos.map((p, j) => `${j ? 'L' : 'M'}${X(p.x).toFixed(1)},${Y(p.y).toFixed(1)}`).join(''), class: 'campana__curva' }),
  );
  // Marcas μ y μ ± kσ en el eje
  const marcas = [{ x: mu, t: 'μ' }, ...intervalos.flatMap((iv) => [{ x: iv.inferior, t: `−${iv.k}σ` }, { x: iv.superior, t: `+${iv.k}σ` }])];
  for (const m of marcas) {
    svg.append(
      s('line', { x1: X(m.x), x2: X(m.x), y1: Y(0), y2: Y(0) + 4, class: 'campana__eje' }),
      s('text', { x: X(m.x), y: Y(0) + 16, 'text-anchor': 'middle', class: 'campana__texto' }, m.t),
      s('text', { x: X(m.x), y: Y(0) + 30, 'text-anchor': 'middle', class: 'campana__texto' }, formatear(m.x, formato)),
    );
  }
  return h('figure', { class: 'campana' }, svg,
    h('figcaption', {}, 'Bandas sombreadas: μ ± σ (más oscura), μ ± 2σ y μ ± 3σ. Los intervalos exactos están en los resultados.'));
}
