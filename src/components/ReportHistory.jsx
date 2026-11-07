import { ESTADOS } from "../config/estados";
import { theme } from "../config/theme";

export default function ReportHistory({ reportes }) {
  if (reportes.length === 0) {
    return <p style={{ color: theme.textSecondary, fontSize: 14 }}>Todavía no hay reportes para este dispositivo.</p>;
  }

  return (
    <ul style={{ listStyle: "none", padding: 0, display: "flex", flexDirection: "column", gap: 12, maxWidth: 420 }}>
      {reportes.map((reporte) => {
        const estado = ESTADOS[reporte.estadoResultante];
        return (
          <li
            key={reporte.id}
            style={{
              border: `1px solid ${theme.border}`,
              borderRadius: 8,
              padding: 14,
              background: theme.surface,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: theme.textSecondary }}>
              <span>{reporte.fecha?.toDate ? reporte.fecha.toDate().toLocaleString() : "..."}</span>
              <span>{reporte.tecnicoNombre}</span>
            </div>
            <p style={{ margin: "8px 0", color: theme.textPrimary, fontSize: 14 }}>{reporte.descripcion}</p>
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
          </li>
        );
      })}
    </ul>
  );
}
