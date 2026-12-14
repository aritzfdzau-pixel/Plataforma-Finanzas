// Modo pantalla completa del navegador (D-066): oculta las barras del navegador y del sistema.
// Se pide sobre toda la página (<html>), así los paneles <dialog> y las zonas a pantalla grande
// siguen viéndose igual. Donde el navegador no lo permite (p. ej. Safari en iPhone), el botón no
// aparece. Esc sale del modo (lo gestiona el navegador).

export const pantallaCompletaDisponible = () => Boolean(document.fullscreenEnabled && document.documentElement.requestFullscreen);
export const enPantallaCompleta = () => Boolean(document.fullscreenElement);

export function entrarPantallaCompleta() {
  if (!pantallaCompletaDisponible() || enPantallaCompleta()) return;
  document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
}

export function salirPantallaCompleta() {
  if (enPantallaCompleta()) document.exitFullscreen().catch(() => {});
}

/**
 * Prepara un botón que alterna el modo. `alEntrar` se ejecuta antes de pedirlo (p. ej. abrir la
 * zona a pantalla grande). El texto y aria-pressed siguen el estado real del navegador.
 */
export function prepararBotonPantallaCompleta(boton, { alEntrar } = {}) {
  if (!boton) return;
  if (!pantallaCompletaDisponible()) { boton.hidden = true; return; }
  boton.hidden = false;
  const actualizar = () => {
    const si = enPantallaCompleta();
    boton.setAttribute('aria-pressed', String(si));
    boton.textContent = si ? 'Salir de pantalla completa' : 'Pantalla completa';
  };
  boton.addEventListener('click', () => {
    if (enPantallaCompleta()) { salirPantallaCompleta(); return; }
    alEntrar?.();
    entrarPantallaCompleta();
  });
  document.addEventListener('fullscreenchange', actualizar);
  actualizar();
}
