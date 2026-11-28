import { AlertTriangle } from "lucide-react";
import { URGENCIAS } from "../../config/tareas";

// Badge de urgencia con el color del catálogo (config/tareas.js).
export default function UrgenciaBadge({ urgencia, tamano = "normal" }) {
  const u = URGENCIAS[urgencia] ?? URGENCIAS.media;
  const chico = tamano === "chico";
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 4,
        fontSize: chico ? 11 : 12,
        fontWeight: 700,
        color: u.color,
        backgroundColor: u.fondo,
        border: `1px solid ${u.color}33`,
        borderRadius: 10,
        padding: chico ? "1px 7px" : "2px 9px",
        whiteSpace: "nowrap",
        textTransform: "uppercase",
        letterSpacing: 0.3,
      }}
    >
      {urgencia === "critica" && <AlertTriangle size={chico ? 10 : 12} />}
      {u.label}
    </span>
  );
}
