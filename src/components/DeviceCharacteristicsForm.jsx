import { useState } from "react";
import { deviceSchemas } from "../config/deviceSchemas";
import { theme } from "../config/theme";
import { ESTADOS } from "../config/estados";

const estiloInput = {
  padding: "8px 10px",
  border: `1px solid ${theme.border}`,
  borderRadius: 6,
  fontSize: 14,
  fontFamily: theme.fontFamily,
};

const estiloLabel = { display: "flex", flexDirection: "column", gap: 4, fontSize: 14, color: theme.textPrimary };

function CampoSimple({ campo, valor, onChange }) {
  if (campo.type === "select") {
    return (
      <select style={estiloInput} value={valor ?? ""} onChange={(e) => onChange(e.target.value)}>
        <option value="" disabled>
          Seleccionar...
        </option>
        {campo.options.map((opcion) => (
          <option key={opcion} value={opcion}>
            {opcion}
          </option>
        ))}
      </select>
    );
  }
  if (campo.type === "boolean") {
    return (
      <input
        type="checkbox"
        checked={!!valor}
        onChange={(e) => onChange(e.target.checked)}
        style={{ width: 18, height: 18, alignSelf: "flex-start" }}
      />
    );
  }
  if (campo.type === "date") {
    return <input type="date" style={estiloInput} value={valor ?? ""} onChange={(e) => onChange(e.target.value)} />;
  }
  if (campo.type === "number") {
    return (
      <input
        type="number"
        style={estiloInput}
        value={valor ?? ""}
        onChange={(e) => onChange(e.target.valueAsNumber)}
      />
    );
  }
  return <input type="text" style={estiloInput} value={valor ?? ""} onChange={(e) => onChange(e.target.value)} />;
}

function CampoLista({ campo, filas, onChange }) {
  const lista = filas ?? [];

  const actualizarFila = (index, key, value) => {
    const nueva = lista.map((fila, i) => (i === index ? { ...fila, [key]: value } : fila));
    onChange(nueva);
  };

  const agregarFila = () => onChange([...lista, {}]);
  const quitarFila = (index) => onChange(lista.filter((_, i) => i !== index));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {lista.map((fila, index) => (
        <div
          key={index}
          style={{
            border: `1px solid ${theme.border}`,
            borderRadius: 8,
            padding: 10,
            display: "flex",
            flexDirection: "column",
            gap: 8,
            background: theme.bg,
          }}
        >
          {campo.itemSchema.map((subcampo) => (
            <label key={subcampo.key} style={estiloLabel}>
              {subcampo.label}
              <CampoSimple
                campo={subcampo}
                valor={fila[subcampo.key]}
                onChange={(value) => actualizarFila(index, subcampo.key, value)}
              />
            </label>
          ))}
          <button type="button" onClick={() => quitarFila(index)} style={{ alignSelf: "flex-start" }}>
            Quitar
          </button>
        </div>
      ))}
      <button type="button" onClick={agregarFila} style={{ alignSelf: "flex-start" }}>
        + Agregar {campo.label.toLowerCase()}
      </button>
    </div>
  );
}

// `estadoActual` (opcional): si se pasa, el formulario también permite
// corregir la condición del dispositivo (p. ej. después del reporte
// automático de una tarea completada, que lo deja en "Óptimo").
export default function DeviceCharacteristicsForm({ tipo, valores, estadoActual, onGuardar, onCancelar }) {
  const campos = deviceSchemas[tipo] ?? [];
  const [form, setForm] = useState(valores ?? {});
  const [estado, setEstado] = useState(estadoActual ?? "");
  const [guardando, setGuardando] = useState(false);
  const [guardado, setGuardado] = useState(false);
  const [errorGuardado, setErrorGuardado] = useState(null);

  const setCampo = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }));
    setGuardado(false);
  };

  const guardar = async () => {
    setGuardando(true);
    setErrorGuardado(null);
    try {
      await onGuardar(form, estado || null);
      setGuardado(true);
    } catch (err) {
      setErrorGuardado(err.message ?? "No se pudo guardar.");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, maxWidth: 420 }}>
      {estadoActual !== undefined && (
        <label style={estiloLabel}>
          Estado del dispositivo
          <select
            style={estiloInput}
            value={estado}
            onChange={(e) => {
              setEstado(e.target.value);
              setGuardado(false);
            }}
          >
            {!estado && <option value="" disabled>Seleccionar...</option>}
            {Object.entries(ESTADOS).map(([key, { label }]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
      )}
      {campos.map((campo) => (
        <label key={campo.key} style={estiloLabel}>
          {campo.label}
          {campo.type === "list" ? (
            <CampoLista campo={campo} filas={form[campo.key]} onChange={(v) => setCampo(campo.key, v)} />
          ) : (
            <CampoSimple campo={campo} valor={form[campo.key]} onChange={(v) => setCampo(campo.key, v)} />
          )}
        </label>
      ))}
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <button
          onClick={guardar}
          disabled={guardando}
          style={{
            padding: "8px 16px",
            background: theme.accent,
            color: "white",
            border: "none",
            borderRadius: 6,
            cursor: "pointer",
            fontWeight: 600,
          }}
        >
          {guardando ? "Guardando..." : "Guardar características"}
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
      {guardado && <span style={{ color: "#16A34A", fontSize: 14, fontWeight: 600 }}>✓ Guardado</span>}
      {errorGuardado && <span style={{ color: theme.danger, fontSize: 14 }}>{errorGuardado}</span>}
    </div>
  );
}
