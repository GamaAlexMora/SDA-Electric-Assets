import { useState, useEffect } from "react";
import { ESTADOS } from "../config/estados";
import { deviceSchemas } from "../config/deviceSchemas";
import { theme } from "../config/theme";
import { getTodosLosAnalisisRiesgos } from "../services/firestore/riskAnalysisService";
import { FileText, Eye, Download, AlertCircle, Loader2 } from "lucide-react";

const estiloInput = {
  padding: "8px 10px",
  border: `1px solid ${theme.border}`,
  borderRadius: 6,
  fontSize: 14,
  fontFamily: theme.fontFamily,
};

export default function ReportForm({
  tipo,
  estadoActual,
  dispositivoId,
  onSubmit,
  onCancelar,
  onOpenPreviewPdf,
}) {
  const [descripcion, setDescripcion] = useState("");
  const [estadoResultante, setEstadoResultante] = useState(estadoActual ?? "optimo");
  const [camposAActualizar, setCamposAActualizar] = useState([]);
  const [enviando, setEnviando] = useState(false);

  // Lista de análisis de riesgos
  const [analisisList, setAnalisisList] = useState([]);
  const [cargandoAnalisis, setCargandoAnalisis] = useState(true);
  const [selectedAnalisisId, setSelectedAnalisisId] = useState("");

  const camposVinculables = (deviceSchemas[tipo] ?? []).filter((c) => c.vinculadoAReporte);

  useEffect(() => {
    let cancelado = false;
    async function cargarAnalisis() {
      try {
        setCargandoAnalisis(true);
        const docs = await getTodosLosAnalisisRiesgos();
        if (cancelado) return;
        setAnalisisList(docs);

        // Si hay algún análisis que ya incluya a este dispositivo, preseleccionarlo o dejarlo listo
        if (dispositivoId) {
          const vinculadoPrevio = docs.find((a) =>
            Array.isArray(a.deviceIds) && a.deviceIds.includes(dispositivoId)
          );
          if (vinculadoPrevio) {
            setSelectedAnalisisId(vinculadoPrevio.id);
          }
        }
      } catch (err) {
        console.error("Error al cargar análisis de riesgos:", err);
      } finally {
        if (!cancelado) setCargandoAnalisis(false);
      }
    }

    cargarAnalisis();
    return () => {
      cancelado = true;
    };
  }, [dispositivoId]);

  const selectedAnalisis = analisisList.find((a) => a.id === selectedAnalisisId);

  const toggleCampo = (key) => {
    setCamposAActualizar((actuales) =>
      actuales.includes(key) ? actuales.filter((k) => k !== key) : [...actuales, key]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setEnviando(true);
    await onSubmit({
      descripcion,
      estadoResultante,
      camposAActualizar,
      analisisRiesgo: selectedAnalisis ?? null,
    });
    setDescripcion("");
    setCamposAActualizar([]);
    setSelectedAnalisisId("");
    setEnviando(false);
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 12, maxWidth: 440 }}>
      <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 14, color: theme.textPrimary }}>
        Qué se hizo
        <textarea
          value={descripcion}
          onChange={(e) => setDescripcion(e.target.value)}
          required
          rows={3}
          style={estiloInput}
        />
      </label>

      <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 14, color: theme.textPrimary }}>
        Estado resultante
        <select value={estadoResultante} onChange={(e) => setEstadoResultante(e.target.value)} style={estiloInput}>
          {Object.entries(ESTADOS).map(([key, { label }]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </label>

      {/* Selector de Análisis de Riesgos (DC-83) */}
      <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 14 }}>
        <label style={{ color: theme.textPrimary, fontWeight: 600 }}>
          Vincular Análisis de Riesgos (DC-83)
        </label>
        {cargandoAnalisis ? (
          <div style={{ fontSize: 13, color: theme.textSecondary, display: "flex", alignItems: "center", gap: 6 }}>
            <Loader2 size={14} className="animate-spin" /> Cargando análisis guardados...
          </div>
        ) : (
          <select
            value={selectedAnalisisId}
            onChange={(e) => setSelectedAnalisisId(e.target.value)}
            style={{ ...estiloInput, backgroundColor: theme.surface, cursor: "pointer" }}
          >
            <option value="">-- Sin análisis de riesgos vinculado --</option>
            {analisisList.map((item) => {
              const fechaStr = item.uploadedAt?.toDate
                ? item.uploadedAt.toDate().toLocaleDateString()
                : "Reciente";
              const yaVinculado =
                dispositivoId &&
                Array.isArray(item.deviceIds) &&
                item.deviceIds.includes(dispositivoId);

              return (
                <option key={item.id} value={item.id}>
                  {yaVinculado ? "★ " : ""}
                  {item.titulo || item.fileName} ({fechaStr})
                  {yaVinculado ? " [Asignado a este activo]" : ""}
                </option>
              );
            })}
          </select>
        )}

        {/* Tarjeta de previsualización rápida si hay un análisis seleccionado */}
        {selectedAnalisis && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "10px 14px",
              backgroundColor: "#F0FDFA",
              border: "1px solid #0F766E",
              borderRadius: 8,
              marginTop: 4,
              gap: 10,
              flexWrap: "wrap",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 160, flex: 1 }}>
              <FileText size={18} color="#0F766E" style={{ flexShrink: 0 }} />
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: "#334155" }}>
                  {selectedAnalisis.titulo || selectedAnalisis.fileName}
                </span>
                <span style={{ fontSize: 11, color: "#64748b" }}>
                  {selectedAnalisis.uploadedAt?.toDate
                    ? selectedAnalisis.uploadedAt.toDate().toLocaleDateString()
                    : "Reciente"}
                </span>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              {onOpenPreviewPdf && (
                <button
                  type="button"
                  onClick={() => onOpenPreviewPdf(selectedAnalisis)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 4,
                    padding: "4px 8px",
                    backgroundColor: "#FFFFFF",
                    border: "1px solid #0F766E",
                    borderRadius: 6,
                    color: "#0F766E",
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  <Eye size={13} /> Ver PDF
                </button>
              )}
              <a
                href={selectedAnalisis.fileUrl}
                target="_blank"
                rel="noopener noreferrer"
                download={selectedAnalisis.fileName || "DC-83_Analisis.pdf"}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                  padding: "4px 8px",
                  backgroundColor: "#0F766E",
                  border: "1px solid #0F766E",
                  borderRadius: 6,
                  color: "#FFFFFF",
                  fontSize: 12,
                  fontWeight: 600,
                  textDecoration: "none",
                  cursor: "pointer",
                }}
              >
                <Download size={13} /> Descargar
              </a>
            </div>
          </div>
        )}
      </div>

      {camposVinculables.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 14 }}>
          <span style={{ color: theme.textPrimary }}>Actualizar en características (a la fecha de hoy):</span>
          {camposVinculables.map((campo) => (
            <label key={campo.key} style={{ display: "flex", alignItems: "center", gap: 8, color: theme.textSecondary }}>
              <input
                type="checkbox"
                checked={camposAActualizar.includes(campo.key)}
                onChange={() => toggleCampo(campo.key)}
              />
              {campo.label}
            </label>
          ))}
        </div>
      )}

      <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
        <button
          type="submit"
          disabled={enviando}
          style={{
            padding: "8px 16px",
            background: theme.accent,
            color: "white",
            border: "none",
            borderRadius: 6,
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          {enviando ? "Guardando..." : "Agregar reporte"}
        </button>
        {onCancelar && (
          <button
            type="button"
            onClick={onCancelar}
            style={{
              padding: "8px 16px",
              background: theme.surface,
              border: `1px solid ${theme.border}`,
              borderRadius: 6,
              cursor: "pointer",
            }}
          >
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}
