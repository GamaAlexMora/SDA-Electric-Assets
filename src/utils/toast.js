// Avisos discretos (toast) sin dependencias: cualquier parte de la app
// llama a mostrarToast() y <ToastHost /> (montado en AppLayout) los pinta.

const oyentes = new Set();
let siguienteId = 1;

export function mostrarToast(mensaje, { tipo = "exito", duracionMs = 5000 } = {}) {
  const toast = { id: siguienteId++, mensaje, tipo, duracionMs };
  oyentes.forEach((fn) => fn(toast));
}

export function suscribirToasts(fn) {
  oyentes.add(fn);
  return () => oyentes.delete(fn);
}
