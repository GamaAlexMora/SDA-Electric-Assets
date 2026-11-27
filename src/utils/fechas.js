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

// ─── Periodo del panel de Tareas (semana lunes-domingo o mes) ───
export function rangoPeriodo(vista, referencia = new Date()) {
  if (vista === "mes") return { desde: inicioMes(referencia), hasta: inicioMesSiguiente(referencia) };
  const desde = inicioSemana(referencia);
  return { desde, hasta: sumarDias(desde, 7) };
}

export function moverPeriodo(vista, referencia, paso) {
  return vista === "mes"
    ? new Date(referencia.getFullYear(), referencia.getMonth() + paso, 1)
    : sumarDias(referencia, 7 * paso);
}

// "Semana del 23 al 29 de noviembre" / "Semana del 30 de noviembre al 6 de diciembre de 2026" / "Noviembre 2026".
export function etiquetaPeriodo(vista, desde, hasta) {
  if (vista === "mes") {
    const t = desde.toLocaleDateString("es-MX", { month: "long", year: "numeric" }).replace(" de ", " ");
    return t.charAt(0).toUpperCase() + t.slice(1);
  }
  const fin = sumarDias(hasta, -1);
  const mes = (d) => d.toLocaleDateString("es-MX", { month: "long" });
  const anioFin = fin.getFullYear();
  if (desde.getFullYear() !== anioFin) {
    return `Semana del ${desde.getDate()} de ${mes(desde)} de ${desde.getFullYear()} al ${fin.getDate()} de ${mes(fin)} de ${anioFin}`;
  }
  if (desde.getMonth() !== fin.getMonth()) {
    return `Semana del ${desde.getDate()} de ${mes(desde)} al ${fin.getDate()} de ${mes(fin)} de ${anioFin}`;
  }
  return `Semana del ${desde.getDate()} al ${fin.getDate()} de ${mes(fin)} de ${anioFin}`;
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
