// Estilos compartidos de formularios, botones y tarjetas para los módulos
// de Tareas y Personal. Calcan los valores de los modales DC-85 existentes
// (RiskAnalysisUploadModal / RiskAnalysisDashboard) para que todo se vea
// como una sola app.
import { theme } from "./theme";

export const colores = {
  texto: "#334155",
  textoSuave: "#64748b",
  textoTenue: "#94a3b8",
  borde: "#D6D3D1",
  fondoSuave: "#FAF9F6",
  marca: "#0F766E",
  marcaHoverFondo: "#F0FDFA",
  marcaSuave: "#E6FFFA",
  marcaBordeSuave: "#B2F5EA",
  error: "#b91c1c",
  errorFondo: "#fef2f2",
  errorBorde: "#f87171",
  exito: "#15803d",
  exitoFondo: "#f0fdf4",
  exitoBorde: "#86efac",
};

export const estiloLabel = {
  display: "block",
  marginBottom: 6,
  fontSize: 14,
  fontWeight: 600,
  color: colores.texto,
};

export const estiloInput = {
  width: "100%",
  boxSizing: "border-box",
  padding: "10px 14px",
  borderRadius: 6,
  border: `1px solid ${colores.borde}`,
  outline: "none",
  fontSize: 14,
  color: colores.texto,
  backgroundColor: "#FFFFFF",
  fontFamily: theme.fontFamily,
};

export const estiloBotonPrimario = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 8,
  padding: "10px 16px",
  border: "none",
  backgroundColor: colores.marca,
  color: "#FFFFFF",
  borderRadius: 6,
  cursor: "pointer",
  fontWeight: 600,
  fontSize: 14,
  whiteSpace: "nowrap",
};

export const estiloBotonSecundario = {
  ...estiloBotonPrimario,
  border: `1px solid ${colores.borde}`,
  backgroundColor: "#FFFFFF",
  color: colores.texto,
};

export const estiloBotonPeligro = {
  ...estiloBotonPrimario,
  backgroundColor: theme.danger,
};

export const estiloBotonTexto = {
  display: "inline-flex",
  alignItems: "center",
  gap: 6,
  background: "none",
  border: "1px solid transparent",
  borderRadius: 6,
  padding: "6px 10px",
  cursor: "pointer",
  color: colores.marca,
  fontWeight: 600,
  fontSize: 13,
};

export function deshabilitado(estilo, estaDeshabilitado) {
  return estaDeshabilitado ? { ...estilo, opacity: 0.6, cursor: "not-allowed" } : estilo;
}

export const estiloTarjeta = {
  backgroundColor: "#FFFFFF",
  border: `1px solid ${colores.borde}`,
  borderRadius: 8,
  padding: "16px 20px",
};

export const estiloEncabezadoSeccion = {
  color: colores.textoSuave,
  fontSize: 12,
  fontWeight: "bold",
  letterSpacing: 1,
  textTransform: "uppercase",
  marginBottom: 12,
};

export const estiloMensajeError = {
  color: colores.error,
  backgroundColor: colores.errorFondo,
  padding: 12,
  borderRadius: 6,
  fontSize: 14,
  border: `1px solid ${colores.errorBorde}`,
};

export const estiloMensajeExito = {
  color: colores.exito,
  backgroundColor: colores.exitoFondo,
  padding: 12,
  borderRadius: 6,
  fontSize: 14,
  border: `1px solid ${colores.exitoBorde}`,
};

// Contenedor de página (mismo ancho y fondo que el tablero DC-85).
export const estiloPagina = {
  backgroundColor: colores.fondoSuave,
  height: "100%",
  overflowY: "auto",
  boxSizing: "border-box",
  padding: "32px 16px",
  fontFamily: theme.fontFamily,
};

export function estiloPestana(activa) {
  return {
    background: "none",
    border: "none",
    borderBottom: activa ? `2px solid ${colores.marca}` : "2px solid transparent",
    color: activa ? colores.marca : colores.textoSuave,
    fontWeight: activa ? 700 : 500,
    fontSize: 15,
    padding: "8px 4px",
    cursor: "pointer",
    display: "inline-flex",
    alignItems: "center",
    gap: 6,
  };
}

export function estiloChip(color = colores.marca, fondo = colores.marcaSuave) {
  return {
    display: "inline-flex",
    alignItems: "center",
    gap: 4,
    fontSize: 12,
    fontWeight: 600,
    color,
    backgroundColor: fondo,
    borderRadius: 10,
    padding: "2px 8px",
    whiteSpace: "nowrap",
  };
}
