import { ESTADOS } from "../config/estados";
import { theme } from "../config/theme";
import { FileText, Eye, Download } from "lucide-react";

export default function ReportHistory({ reportes, onOpenPreviewPdf }) {
  if (reportes.length === 0) {
    return <p style={{ color: theme.textSecondary, fontSize: 14 }}>Todavía no hay reportes para este dispositivo.</p>;
  }

  return (
    <ul style={{ listStyle: "none", padding: 0, display: "flex", flexDirection: "column", gap: 12, maxWidth: 440 }}>
      {reportes.map((reporte) => {
        const estado = ESTADOS[reporte.estadoResultante];
        const analisis = reporte.analisisRiesgo;

        return (
          <li
            key={reporte.id}
            style={{
              border: `1px solid ${theme.border}`,
              borderRadius: 8,
              padding: 14,
              background: theme.surface,
              display: "flex",
              flexDirection: "column",
              gap: 8,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: theme.textSecondary }}>
              <span>{reporte.fecha?.toDate ? reporte.fecha.toDate().toLocaleString() : "..."}</span>
              <span>{reporte.tecnicoNombre}</span>
            </div>
            
            <p style={{ margin: "2px 0 6px 0", color: theme.textPrimary, fontSize: 14 }}>{reporte.descripcion}</p>

            {/* Análisis de Riesgos Vinculado */}
            {analisis && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "8px 12px",
                  backgroundColor: "#F0FDFA",
                  border: "1px solid #0F766E",
                  borderRadius: 6,
                  gap: 8,
                  flexWrap: "wrap",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 140, flex: 1 }}>
                  <FileText size={16} color="#0F766E" style={{ flexShrink: 0 }} />
                  <span style={{ fontSize: 12, fontWeight: 600, color: "#334155" }}>
                    {analisis.titulo || analisis.fileName || "Análisis DC-83"}
                  </span>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  {onOpenPreviewPdf && (
                    <button
                      type="button"
                      onClick={() => onOpenPreviewPdf(analisis)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 4,
                        padding: "3px 8px",
                        backgroundColor: "#FFFFFF",
                        border: "1px solid #0F766E",
                        borderRadius: 4,
                        color: "#0F766E",
                        fontSize: 11,
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      <Eye size={12} /> Ver PDF
                    </button>
                  )}
                  <a
                    href={analisis.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    download={analisis.fileName || "DC-83_Analisis.pdf"}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                      padding: "3px 8px",
                      backgroundColor: "#0F766E",
                      border: "1px solid #0F766E",
                      borderRadius: 4,
                      color: "#FFFFFF",
                      fontSize: 11,
                      fontWeight: 600,
                      textDecoration: "none",
                      cursor: "pointer",
                    }}
                  >
                    <Download size={12} /> Descargar
                  </a>
                </div>
              </div>
            )}

            <div>
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  color: estado?.color,
                  fontWeight: 700,
                  fontSize: 13,
                }}
              >
                <span style={{ width: 8, height: 8, borderRadius: "50%", background: estado?.color, display: "inline-block" }} />
                {estado?.label ?? reporte.estadoResultante}
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
