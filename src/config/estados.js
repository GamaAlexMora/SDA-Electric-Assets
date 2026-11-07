// Escala de condición del dispositivo (no "está prendido o apagado" sino
// "en qué estado de mantenimiento está"), usada tanto para el color del
// marcador en el mapa como para el "estado resultante" de cada reporte.
export const ESTADOS = {
  optimo: { label: "Óptimo", color: "#16A34A" },
  regular: { label: "Regular", color: "#EAB308" },
  requiere_mantenimiento: { label: "Requiere mantenimiento", color: "#EA580C" },
  fuera_de_servicio: { label: "Fuera de servicio", color: "#DC2626" },
};

export const ESTADO_DEFAULT = "optimo";
