import { User, Users, UsersRound, UserX } from "lucide-react";
import { colores, estiloInput } from "../../config/estilosUI";

const OPCIONES = [
  { modo: "sin_asignar", label: "Pendiente por asignar", icono: UserX },
  { modo: "personas", label: "Persona(s)", icono: User },
  { modo: "equipo", label: "Equipo completo", icono: UsersRound },
];

// valor = { modo, miembroIds: [], equipoId }
// Una persona, varias personas, un equipo completo o sin asignar.
export default function SelectorAsignacion({ miembros, equipos, valor, onChange }) {
  const set = (cambios) => onChange({ ...valor, ...cambios });
  const alternarMiembro = (id) =>
    set({ miembroIds: valor.miembroIds.includes(id) ? valor.miembroIds.filter((x) => x !== id) : [...valor.miembroIds, id] });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {OPCIONES.map(({ modo, label, icono: Icono }) => {
          const activo = valor.modo === modo;
          return (
            <button
              key={modo}
              type="button"
              onClick={() => set({ modo })}
              aria-pressed={activo}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 12px",
                borderRadius: 6,
                fontSize: 13,
                fontWeight: 600,
                cursor: "pointer",
                border: `1px solid ${activo ? colores.marca : colores.borde}`,
                backgroundColor: activo ? colores.marcaSuave : "#FFFFFF",
                color: activo ? colores.marca : colores.texto,
              }}
            >
              <Icono size={15} /> {label}
            </button>
          );
        })}
      </div>

      {valor.modo === "personas" && (
        <div
          style={{
            border: `1px solid ${colores.borde}`,
            borderRadius: 6,
            padding: 12,
            maxHeight: 180,
            overflowY: "auto",
            backgroundColor: colores.fondoSuave,
            display: "flex",
            flexDirection: "column",
            gap: 8,
          }}
        >
          {miembros.length === 0 && (
            <span style={{ fontSize: 14, color: colores.textoSuave }}>No hay miembros registrados (panel Personal).</span>
          )}
          {miembros.map((m) => (
            <label key={m.id} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, color: colores.texto, cursor: "pointer" }}>
              <input type="checkbox" checked={valor.miembroIds.includes(m.id)} onChange={() => alternarMiembro(m.id)} />
              {m.nombre}
              {m.puesto && <span style={{ color: colores.textoTenue, fontSize: 12 }}>· {m.puesto}</span>}
            </label>
          ))}
        </div>
      )}

      {valor.modo === "equipo" && (
        <select value={valor.equipoId ?? ""} onChange={(e) => set({ equipoId: e.target.value || null })} style={estiloInput}>
          <option value="">Selecciona un equipo…</option>
          {equipos.map((e) => (
            <option key={e.id} value={e.id}>
              {e.nombre} ({e.miembroIds?.length ?? 0} integrantes)
            </option>
          ))}
        </select>
      )}

      {valor.modo === "personas" && valor.miembroIds.length > 1 && (
        <span style={{ fontSize: 12, color: colores.textoSuave, display: "inline-flex", alignItems: "center", gap: 4 }}>
          <Users size={12} /> {valor.miembroIds.length} personas asignadas
        </span>
      )}
    </div>
  );
}
