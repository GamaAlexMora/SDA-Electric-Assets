import { theme } from "../config/theme";

// Vista genérica de tarjetas clicables para zonas sin SVG dibujado a mano
// que necesitan un paso más de selección antes de llegar a una zona hoja.
export default function SubzonaPicker({ zonas, onSelect }) {
  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        gap: 16,
        padding: 32,
        overflowY: "auto",
        height: "100%",
        boxSizing: "border-box",
        alignContent: "flex-start",
        fontFamily: theme.fontFamily,
      }}
    >
      {zonas.map((zona) => (
        <button
          key={zona.id}
          onClick={() => onSelect(zona.id)}
          style={{
            width: 170,
            height: 110,
            border: `1px solid ${theme.border}`,
            borderRadius: 10,
            background: theme.surface,
            color: theme.textPrimary,
            fontSize: 16,
            fontWeight: 600,
            cursor: "pointer",
            boxShadow: "0 1px 3px rgba(15, 23, 42, 0.06)",
            transition: "border-color 0.15s, box-shadow 0.15s",
          }}
          onMouseOver={(e) => {
            e.currentTarget.style.borderColor = theme.accent;
            e.currentTarget.style.boxShadow = "0 4px 10px rgba(15, 23, 42, 0.1)";
          }}
          onMouseOut={(e) => {
            e.currentTarget.style.borderColor = theme.border;
            e.currentTarget.style.boxShadow = "0 1px 3px rgba(15, 23, 42, 0.06)";
          }}
        >
          {zona.nombre}
        </button>
      ))}
    </div>
  );
}
