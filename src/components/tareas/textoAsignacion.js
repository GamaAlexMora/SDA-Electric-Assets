import { TEXTO_SIN_ASIGNAR } from "../../config/tareas";

// Texto legible de los responsables de una tarea. Lo usan la tarjeta, el
// detalle, la agenda y el PDF ("Pendiente por asignar" si no tiene).
export function textoAsignacion(tarea) {
  const a = tarea.asignacion;
  if (!a || a.modo === "sin_asignar") return TEXTO_SIN_ASIGNAR;
  if (a.modo === "equipo") return `Equipo: ${a.equipoNombre ?? "—"}`;
  return (a.nombres ?? []).join(", ") || TEXTO_SIN_ASIGNAR;
}
