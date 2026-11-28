import { useState } from "react";
import { ESTADOS } from "../config/estados";
import { URGENCIAS } from "../config/tareas";
import { deviceSchemas } from "../config/deviceSchemas";
import { theme } from "../config/theme";
import { FileText, Eye, Download, ClipboardList, Pencil } from "lucide-react";

const estiloInput = {
  padding: "8px 10px",
  border: `1px solid ${theme.border}`,
  borderRadius: 6,
  fontSize: 14,
  fontFamily: theme.fontFamily,
};

// Edición en línea: descripción + fechas de características que se ponen
// a la fecha del reporte (los reportes automáticos de tareas no las tocan).
function EditarReporteForm({ reporte, tipo, onGuardar, onCancelar }) {
  const [descripcion, setDescripcion] = useState(reporte.descripcion ?? "");
  const [campos, setCampos] = useState([]);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);
  const vinculables = (deviceSchemas[tipo] ?? []).filter((c) => c.vinculadoAReporte);
  const fechaReporte = reporte.fecha?.toDate ? reporte.fecha.toDate().toLocaleDateString() : "hoy";

  const alternar = (key) => setCampos((c) => (c.includes(key) ? c.filter((k) => k !== key) : [...c, key]));

  async function guardar(e) {
    e.preventDefault();
    setGuardando(true);
    setError(null);
    try {
      await onGuardar({ descripcion, camposAActualizar: campos });
    } catch (err) {
      setError(err.code === "permission-denied" ? "No tienes permiso para editar este reporte." : err.message);
      setGuardando(false);
    }
  }

  return (
    <form onSubmit={guardar} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 14, color: theme.textPrimary }}>
        Qué se hizo
        <textarea value={descripcion} onChange={(e) => setDescripcion(e.target.value)} required rows={3} style={estiloInput} />
      </label>
      {vinculables.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 14 }}>
          <span style={{ color: theme.textPrimary }}>Actualizar en características (a la fecha del reporte, {fechaReporte}):</span>
          {vinculables.map((c) => (
            <label key={c.key} style={{ display: "flex", alignItems: "center", gap: 8, color: theme.textSecondary }}>
              <input type="checkbox" checked={campos.includes(c.key)} onChange={() => alternar(c.key)} />
              {c.label}
              {reporte.camposActualizados?.includes(c.key) && (
                <span style={{ fontSize: 11, color: "#16A34A" }}>(ya actualizado)</span>
              )}
            </label>
          ))}
        </div>
      )}
      {error && <span style={{ color: theme.danger, fontSize: 13 }}>{error}</span>}
      <div style={{ display: "flex", gap: 8 }}>
        <button
          type="submit"
          disabled={guardando}
          className="sda-btn sda-btn-primario"
          style={{ padding: "6px 14px", background: theme.accent, color: "white", border: "none", borderRadius: 6, fontWeight: 600, cursor: "pointer" }}
        >
          {guardando ? "Guardando..." : "Guardar cambios"}
        </button>
        <button
          type="button"
          onClick={onCancelar}
          disabled={guardando}
          className="sda-btn sda-btn-secundario"
          style={{ padding: "6px 14px", background: theme.surface, border: `1px solid ${theme.border}`, borderRadius: 6, cursor: "pointer" }}
        >
          Cancelar
        </button>
      </div>
    </form>
  );
}

export default function ReportHistory({ reportes, onOpenPreviewPdf, tipo, puedeEditar, onEditar }) {
  const [editandoId, setEditandoId] = useState(null);

  if (reportes.length === 0) {
    return <p style={{ color: theme.textSecondary, fontSize: 14 }}>Todavía no hay reportes para este dispositivo.</p>;
  }

  return (
    <ul style={{ listStyle: "none", padding: 0, display: "flex", flexDirection: "column", gap: 12, maxWidth: 440 }}>
      {reportes.map((reporte) => {
        const estado = ESTADOS[reporte.estadoResultante];
        const analisis = reporte.analisisRiesgo;
        const deTarea = reporte.origen?.tipo === "tarea";
        const urgencia = URGENCIAS[reporte.origen?.urgencia];
        const fotos = reporte.fotos ?? [];
        const editable = Boolean(onEditar && puedeEditar?.(reporte));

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
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 13, color: theme.textSecondary }}>
              <span>{reporte.fecha?.toDate ? reporte.fecha.toDate().toLocaleString() : "..."}</span>
              <span>{reporte.tecnicoNombre}</span>
            </div>

            {deTarea && (
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                    fontSize: 11,
                    fontWeight: 700,
                    color: "#0F766E",
                    backgroundColor: "#F0FDFA",
                    border: "1px solid #99F6E4",
                    borderRadius: 10,
                    padding: "2px 8px",
                  }}
                >
                  <ClipboardList size={12} /> Generado desde tarea
                </span>
                {urgencia && (
                  <span style={{ fontSize: 11, fontWeight: 700, color: urgencia.color, backgroundColor: urgencia.fondo, borderRadius: 10, padding: "2px 8px" }}>
                    {urgencia.label}
                  </span>
                )}
                {reporte.origen.asignadoA && (
                  <span style={{ fontSize: 12, color: theme.textSecondary }}>· {reporte.origen.asignadoA}</span>
                )}
              </div>
            )}

            {editandoId === reporte.id ? (
              <EditarReporteForm
                reporte={reporte}
                tipo={tipo}
                onCancelar={() => setEditandoId(null)}
                onGuardar={async (cambios) => {
                  await onEditar(reporte, cambios);
                  setEditandoId(null);
                }}
              />
            ) : (
              <p style={{ margin: "2px 0 6px 0", color: theme.textPrimary, fontSize: 14, whiteSpace: "pre-wrap" }}>{reporte.descripcion}</p>
            )}

            {fotos.length > 0 && (
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {fotos.map((f) => (
                  <a key={f.path ?? f.url} href={f.url} target="_blank" rel="noopener noreferrer" title="Abrir foto" className="sda-miniatura">
                    <img
                      src={f.url}
                      alt="Evidencia"
                      loading="lazy"
                      style={{ width: 64, height: 64, objectFit: "cover", borderRadius: 6, border: `1px solid ${theme.border}`, display: "block" }}
                    />
                  </a>
                ))}
              </div>
            )}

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
                    {analisis.titulo || analisis.fileName || "Análisis DC-85"}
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
                    download={analisis.fileName || "DC-85_Analisis.pdf"}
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

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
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
              {editable && editandoId !== reporte.id && (
                <button
                  type="button"
                  onClick={() => setEditandoId(reporte.id)}
                  className="sda-btn sda-btn-secundario"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                    padding: "3px 10px",
                    background: theme.surface,
                    border: `1px solid ${theme.border}`,
                    borderRadius: 6,
                    color: theme.textPrimary,
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  <Pencil size={12} /> Editar
                </button>
              )}
            </div>
            {reporte.editadoEn && editandoId !== reporte.id && (
              <span style={{ fontSize: 11, color: theme.textSecondary }}>
                Editado{reporte.editadoPor?.nombre ? ` por ${reporte.editadoPor.nombre}` : ""}
                {reporte.editadoEn?.toDate ? ` el ${reporte.editadoEn.toDate().toLocaleString()}` : ""}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
