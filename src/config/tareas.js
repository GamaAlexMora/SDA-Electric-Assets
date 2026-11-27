// Catálogos del módulo de Tareas y Mantenimiento. Mismo formato que
// src/config/estados.js: { clave: { label, color } }, para que la UI y el
// PDF lean colores y textos de un solo lugar.
//
// Los colores de urgencia reutilizan la escala de ESTADOS (amarillo /
// naranja / rojo) para que "Crítica" y "Fuera de servicio" se lean igual.

export const URGENCIAS = {
  baja: { label: "Baja", color: "#64748B", fondo: "#F1F5F9" },
  media: { label: "Media", color: "#A16207", fondo: "#FEF9C3" },
  alta: { label: "Alta", color: "#C2410C", fondo: "#FFEDD5" },
  critica: { label: "Crítica", color: "#DC2626", fondo: "#FEE2E2" },
};
export const ORDEN_URGENCIAS = ["critica", "alta", "media", "baja"];
export const URGENCIA_DEFAULT = "media";

export const ESTADOS_TAREA = {
  pendiente: { label: "Pendiente", color: "#64748B" },
  en_progreso: { label: "En Progreso", color: "#0D9488" },
  completada: { label: "Completada", color: "#16A34A" },
};
export const ORDEN_ESTADOS_TAREA = ["pendiente", "en_progreso", "completada"];

export const TIPOS_TAREA = {
  rutinaria: { label: "Mantenimiento rutinario" },
  correctiva: { label: "Mantenimiento correctivo" },
};

export const FRECUENCIAS = {
  semanal: { label: "Semanal" },
  mensual: { label: "Mensual" },
};

// JS Date.getDay(): 0 = domingo.
export const DIAS_SEMANA = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

// Modos de asignación de una tarea.
export const MODOS_ASIGNACION = {
  sin_asignar: { label: "Pendiente por asignar" },
  personas: { label: "Persona(s)" },
  equipo: { label: "Equipo" },
};
export const TEXTO_SIN_ASIGNAR = MODOS_ASIGNACION.sin_asignar.label;

// Fotos de evidencia: se comprimen en el navegador antes de subir.
export const FOTOS_MAX_POR_TAREA = 12;
export const FOTO_MAX_LADO_PX = 1600;
export const FOTO_CALIDAD_JPEG = 0.8;
