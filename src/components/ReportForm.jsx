import { useState } from "react";
import { ESTADOS } from "../config/estados";
import { deviceSchemas } from "../config/deviceSchemas";
import { theme } from "../config/theme";

const estiloInput = {
  padding: "8px 10px",
  border: `1px solid ${theme.border}`,
  borderRadius: 6,
  fontSize: 14,
  fontFamily: theme.fontFamily,
};

export default function ReportForm({ tipo, estadoActual, onSubmit, onCancelar }) {
  const [descripcion, setDescripcion] = useState("");
  const [estadoResultante, setEstadoResultante] = useState(estadoActual ?? "optimo");
  const [camposAActualizar, setCamposAActualizar] = useState([]);
  const [enviando, setEnviando] = useState(false);

  const camposVinculables = (deviceSchemas[tipo] ?? []).filter((c) => c.vinculadoAReporte);

  const toggleCampo = (key) => {
    setCamposAActualizar((actuales) =>
      actuales.includes(key) ? actuales.filter((k) => k !== key) : [...actuales, key]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setEnviando(true);
    await onSubmit({ descripcion, estadoResultante, camposAActualizar });
    setDescripcion("");
    setCamposAActualizar([]);
    setEnviando(false);
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 420 }}>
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

      <div style={{ display: "flex", gap: 8 }}>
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
