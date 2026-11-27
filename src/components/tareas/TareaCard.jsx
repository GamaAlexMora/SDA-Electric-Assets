import { useState } from "react";
import { CalendarDays, Camera, CheckCircle2, Cpu, FileText, Play, Repeat, UserRound } from "lucide-react";
import UrgenciaBadge from "./UrgenciaBadge";
import { textoAsignacion } from "./textoAsignacion";
import { URGENCIAS } from "../../config/tareas";
import { aDate, formatearFecha, inicioDia } from "../../utils/fechas";
import { colores } from "../../config/estilosUI";

function Indicador({ icono: Icono, children, titulo, color = colores.textoSuave }) {
  return (
    <span title={titulo} style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 12, color }}>
      <Icono size={13} /> {children}
    </span>
  );
}

// Tarjeta del Kanban: título, urgencia, responsables, activo vinculado,
// indicadores de fotos / DC-85 y acción rápida según el estado.
export default function TareaCard({ tarea, puedeOperar, onAbrir, onIniciar, onCompletar }) {
  const [hover, setHover] = useState(false);
  const fecha = aDate(tarea.fechaProgramada);
  const vencida = tarea.estado !== "completada" && fecha && fecha < inicioDia();
  const sinAsignar = !tarea.asignacion || tarea.asignacion.modo === "sin_asignar";
  const activos = tarea.dispositivosResumen ?? [];
  const nFotos = tarea.fotos?.length ?? 0;
  const nDocs = tarea.analisisResumen?.length ?? 0;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onAbrir}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onAbrir())}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        backgroundColor: "#FFFFFF",
        border: `1px solid ${hover ? colores.marca : colores.borde}`,
        borderLeft: `4px solid ${URGENCIAS[tarea.urgencia]?.color ?? colores.borde}`,
        borderRadius: 8,
        padding: "12px 14px",
        cursor: "pointer",
        boxShadow: hover ? "0 4px 12px -2px rgba(15, 118, 110, 0.15)" : "0 1px 2px rgba(15, 23, 42, 0.04)",
        transform: hover ? "translateY(-1px)" : "none",
        transition: "all 0.18s ease-in-out",
        display: "flex",
        flexDirection: "column",
        gap: 8,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "flex-start" }}>
        <span style={{ color: colores.texto, fontWeight: 600, fontSize: 14, lineHeight: 1.35, overflowWrap: "anywhere" }}>{tarea.titulo}</span>
        <UrgenciaBadge urgencia={tarea.urgencia} tamano="chico" />
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, color: sinAsignar ? "#C2410C" : colores.textoSuave, fontWeight: sinAsignar ? 600 : 400 }}>
        <UserRound size={13} style={{ flexShrink: 0 }} />
        <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{textoAsignacion(tarea)}</span>
      </div>

      {activos.length > 0 && (
        <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, color: colores.texto }}>
          <Cpu size={13} color={colores.marca} style={{ flexShrink: 0 }} />
          <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {activos[0].nombre}
            {activos.length > 1 && <span style={{ color: colores.textoTenue }}> +{activos.length - 1}</span>}
          </span>
        </div>
      )}

      <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        {fecha && (
          <Indicador icono={CalendarDays} titulo="Fecha programada" color={vencida ? colores.error : colores.textoSuave}>
            {formatearFecha(fecha, { day: "numeric", month: "short" })}
            {vencida && " · vencida"}
          </Indicador>
        )}
        {tarea.plantillaId && <Indicador icono={Repeat} titulo="Mantenimiento rutinario">Rutina</Indicador>}
        {nFotos > 0 && <Indicador icono={Camera} titulo={`${nFotos} foto(s)`}>{nFotos}</Indicador>}
        {nDocs > 0 && <Indicador icono={FileText} titulo={`${nDocs} DC-85 vinculado(s)`}>{nDocs}</Indicador>}

        {puedeOperar && tarea.estado === "pendiente" && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onIniciar();
            }}
            style={botonRapido(colores.marca)}
          >
            <Play size={12} /> Iniciar
          </button>
        )}
        {puedeOperar && tarea.estado === "en_progreso" && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onCompletar();
            }}
            style={botonRapido("#16A34A")}
          >
            <CheckCircle2 size={12} /> Completar
          </button>
        )}
      </div>
    </div>
  );
}

function botonRapido(color) {
  return {
    marginLeft: "auto",
    display: "inline-flex",
    alignItems: "center",
    gap: 4,
    fontSize: 12,
    fontWeight: 700,
    color,
    backgroundColor: "#FFFFFF",
    border: `1px solid ${color}55`,
    borderRadius: 6,
    padding: "3px 8px",
    cursor: "pointer",
  };
}
