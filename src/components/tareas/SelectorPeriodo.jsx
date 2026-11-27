import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { etiquetaPeriodo } from "../../utils/fechas";
import { colores, estiloBotonSecundario } from "../../config/estilosUI";

const VISTAS = [
  { id: "semana", label: "Por Semana" },
  { id: "mes", label: "Por Mes" },
];

// Vista temporal compartida por Tablero y Agenda: semana (por defecto) o
// mes, con navegación < Anterior | Hoy | Siguiente >.
export default function SelectorPeriodo({ vista, desde, hasta, onVista, onMover, onHoy, esPeriodoActual }) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        flexWrap: "wrap",
        gap: 12,
        marginBottom: 16,
        padding: "10px 12px",
        backgroundColor: "#FFFFFF",
        border: `1px solid ${colores.borde}`,
        borderRadius: 10,
      }}
    >
      <div role="group" aria-label="Vista temporal" style={{ display: "inline-flex", padding: 3, backgroundColor: "#F1F5F9", borderRadius: 8, gap: 2 }}>
        {VISTAS.map((v) => {
          const activa = vista === v.id;
          return (
            <button
              key={v.id}
              type="button"
              aria-pressed={activa}
              onClick={() => onVista(v.id)}
              className="sda-segmento"
              style={{
                border: "none",
                borderRadius: 6,
                padding: "6px 14px",
                fontSize: 13,
                fontWeight: activa ? 700 : 500,
                cursor: "pointer",
                backgroundColor: activa ? "#FFFFFF" : "transparent",
                color: activa ? colores.marca : colores.textoSuave,
                boxShadow: activa ? "0 1px 3px rgba(15, 23, 42, 0.12)" : "none",
              }}
            >
              {v.label}
            </button>
          );
        })}
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <button
          type="button"
          onClick={() => onMover(-1)}
          className="sda-btn sda-btn-secundario sda-icono-atras"
          style={{ ...estiloBotonSecundario, padding: "7px 10px", gap: 4 }}
        >
          <ChevronLeft size={16} /> Anterior
        </button>
        <button
          type="button"
          onClick={onHoy}
          disabled={esPeriodoActual}
          className="sda-btn sda-btn-secundario"
          style={{ ...estiloBotonSecundario, padding: "7px 12px", ...(esPeriodoActual ? { opacity: 0.55, cursor: "default" } : {}) }}
        >
          Hoy
        </button>
        <button
          type="button"
          onClick={() => onMover(1)}
          className="sda-btn sda-btn-secundario sda-icono-avanza"
          style={{ ...estiloBotonSecundario, padding: "7px 10px", gap: 4 }}
        >
          Siguiente <ChevronRight size={16} />
        </button>
        <strong
          aria-live="polite"
          style={{ color: colores.texto, fontSize: 15, marginLeft: 6, display: "inline-flex", alignItems: "center", gap: 6 }}
        >
          <CalendarDays size={16} color={colores.marca} /> {etiquetaPeriodo(vista, desde, hasta)}
        </strong>
      </div>
    </div>
  );
}
