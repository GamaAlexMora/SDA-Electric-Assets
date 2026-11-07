import { deviceSchemas } from "../config/deviceSchemas";
import { theme } from "../config/theme";

function formatearFecha(valor) {
  if (!valor) return null;
  const fecha = new Date(`${valor}T00:00:00`);
  if (Number.isNaN(fecha.getTime())) return valor;
  return fecha.toLocaleDateString("es-MX", { year: "numeric", month: "short", day: "numeric" });
}

function formatearValor(campo, valor) {
  if (campo.type === "boolean") return valor ? "Sí" : "No";
  if (campo.type === "date") return formatearFecha(valor);
  if (valor === undefined || valor === null || valor === "") return null;
  return String(valor);
}

const filaEstilo = {
  display: "flex",
  justifyContent: "space-between",
  gap: 16,
  padding: "8px 0",
  borderBottom: `1px solid ${theme.border}`,
  fontSize: 14,
};

export default function DeviceCharacteristicsView({ tipo, valores, onEditar }) {
  const campos = deviceSchemas[tipo] ?? [];

  if (campos.length === 0) {
    return (
      <div>
        <p style={{ color: theme.textSecondary, fontSize: 14 }}>
          Este dispositivo tiene un tipo que ya no existe en el sistema ("{tipo}"), así que no tiene campos
          definidos. Bórralo y vuelve a crearlo con uno de los tipos actuales.
        </p>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 420 }}>
      <div style={{ display: "flex", flexDirection: "column" }}>
        {campos.map((campo) => {
          if (campo.type === "list") {
            const filas = valores?.[campo.key] ?? [];
            return (
              <div key={campo.key} style={{ padding: "10px 0", borderBottom: `1px solid ${theme.border}` }}>
                <div style={{ fontSize: 14, color: theme.textSecondary, marginBottom: 6 }}>
                  {campo.label} ({filas.length})
                </div>
                {filas.length === 0 ? (
                  <div style={{ fontSize: 14, color: theme.textSecondary, fontStyle: "italic" }}>Sin registrar</div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {filas.map((fila, i) => (
                      <div
                        key={i}
                        style={{
                          fontSize: 13,
                          background: theme.bg,
                          border: `1px solid ${theme.border}`,
                          borderRadius: 6,
                          padding: 8,
                        }}
                      >
                        {campo.itemSchema
                          .map((sub) => {
                            const v = formatearValor(sub, fila[sub.key]);
                            return v ? `${sub.label}: ${v}` : null;
                          })
                          .filter(Boolean)
                          .join(" · ") || "Sin datos"}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          }

          const valor = formatearValor(campo, valores?.[campo.key]);
          return (
            <div key={campo.key} style={filaEstilo}>
              <span style={{ color: theme.textSecondary }}>{campo.label}</span>
              <span style={{ color: valor ? theme.textPrimary : theme.textSecondary, fontWeight: valor ? 600 : 400, textAlign: "right" }}>
                {valor ?? "Sin definir"}
              </span>
            </div>
          );
        })}
      </div>
      <button
        onClick={onEditar}
        style={{
          marginTop: 16,
          padding: "8px 16px",
          background: theme.surface,
          border: `1px solid ${theme.accent}`,
          color: theme.accent,
          borderRadius: 6,
          cursor: "pointer",
          fontWeight: 600,
        }}
      >
        Editar características
      </button>
    </div>
  );
}
