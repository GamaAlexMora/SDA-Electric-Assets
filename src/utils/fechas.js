// Utilidades de fecha en hora LOCAL (la operación es en un solo sitio, así
// que "lunes" y "día 15" son los del reloj del dispositivo).

export function inicioDia(fecha = new Date()) {
  const d = new Date(fecha);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function sumarDias(fecha, dias) {
  const d = new Date(fecha);
  d.setDate(d.getDate() + dias);
  return d;
}

// Semana operativa de lunes a domingo.
export function inicioSemana(fecha = new Date()) {
  const d = inicioDia(fecha);
  const desdeLunes = (d.getDay() + 6) % 7;
  return sumarDias(d, -desdeLunes);
}

export function inicioMes(fecha = new Date()) {
  return new Date(fecha.getFullYear(), fecha.getMonth(), 1);
}

export function inicioMesSiguiente(fecha = new Date()) {
  return new Date(fecha.getFullYear(), fecha.getMonth() + 1, 1);
}

// "2026-11-26": usada en ids deterministas de tareas rutinarias.
export function claveFecha(fecha) {
  const d = new Date(fecha);
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}

// Acepta Timestamp de Firestore, Date o null.
export function aDate(valor) {
  if (!valor) return null;
  if (typeof valor.toDate === "function") return valor.toDate();
  return valor instanceof Date ? valor : new Date(valor);
}

export function formatearFecha(valor, opciones = { dateStyle: "medium" }) {
  const d = aDate(valor);
  return d ? d.toLocaleString("es-MX", opciones) : "—";
}

export function formatearFechaHora(valor) {
  return formatearFecha(valor, { dateStyle: "medium", timeStyle: "short" });
}
