// Espejo en la interfaz de las reglas de firestore.rules para `tareas`.
// Solo decide qué botones mostrar: la validación real ocurre en el servidor.
//
// `sesion` = { esAdmin, user, miembro } de useAuth().

export function esCreadorDe(tarea, { user }) {
  return Boolean(user) && tarea.creadoPor === user.uid;
}

export function estaAsignadaA(tarea, { miembro }) {
  if (!miembro) return false;
  if ((tarea.asignadoA ?? []).includes(`m:${miembro.id}`)) return true;
  const equipoId = tarea.asignacion?.equipoId;
  return Boolean(equipoId) && (miembro.equipoIds ?? []).includes(equipoId);
}

// Cambiar estado, completar, subir fotos, vincular activos / DC-85.
export function puedeOperar(tarea, sesion) {
  if (sesion.esAdmin) return true;
  if (tarea.estado === "completada") return false;
  return esCreadorDe(tarea, sesion) || estaAsignadaA(tarea, sesion);
}

// Título, descripción y urgencia.
export function puedeEditarDetalles(tarea, sesion) {
  if (sesion.esAdmin) return true;
  return tarea.estado !== "completada" && esCreadorDe(tarea, sesion);
}

// Asignar responsables, cambiar fecha programada, reabrir y borrar.
export function puedeAdministrar(sesion) {
  return Boolean(sesion.esAdmin);
}
