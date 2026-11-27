import TareaCard from "./TareaCard";
import { ESTADOS_TAREA, ORDEN_ESTADOS_TAREA, ORDEN_URGENCIAS } from "../../config/tareas";
import { aDate } from "../../utils/fechas";
import { colores } from "../../config/estilosUI";

// Abiertas: primero la más urgente, luego la más próxima.
// Completadas: la cerrada más recientemente primero.
function ordenar(tareas, estado) {
  const copia = [...tareas];
  if (estado === "completada") {
    return copia.sort((a, b) => (aDate(b.completadaEn)?.getTime() ?? 0) - (aDate(a.completadaEn)?.getTime() ?? 0));
  }
  return copia.sort(
    (a, b) =>
      ORDEN_URGENCIAS.indexOf(a.urgencia) - ORDEN_URGENCIAS.indexOf(b.urgencia) ||
      (aDate(a.fechaProgramada)?.getTime() ?? 0) - (aDate(b.fechaProgramada)?.getTime() ?? 0)
  );
}

// Tablero de tres columnas. Mover tarjetas se hace con botones (Iniciar /
// Completar / detalle), que funcionan igual en celular que en escritorio.
export default function KanbanTareas({ tareas, puedeOperar, onAbrir, onIniciar, onCompletar, notaCompletadas }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 16, alignItems: "start" }}>
      {ORDEN_ESTADOS_TAREA.map((estado) => {
        const columna = ordenar(tareas.filter((t) => t.estado === estado), estado);
        const info = ESTADOS_TAREA[estado];
        return (
          <section
            key={estado}
            aria-label={info.label}
            style={{
              backgroundColor: "#F1F5F9",
              border: `1px solid ${colores.borde}`,
              borderTop: `3px solid ${info.color}`,
              borderRadius: 10,
              padding: 12,
              display: "flex",
              flexDirection: "column",
              gap: 10,
              minHeight: 120,
            }}
          >
            <header style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", padding: "0 2px" }}>
              <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: colores.texto, textTransform: "uppercase", letterSpacing: 0.5 }}>
                {info.label}
              </h3>
              <span style={{ fontSize: 13, fontWeight: 700, color: info.color }}>{columna.length}</span>
            </header>
            {estado === "completada" && notaCompletadas && (
              <div style={{ fontSize: 12, color: colores.textoSuave, padding: "0 2px" }}>{notaCompletadas}</div>
            )}
            {columna.length === 0 && (
              <div style={{ fontSize: 13, color: colores.textoTenue, textAlign: "center", padding: "20px 0", border: `1px dashed ${colores.borde}`, borderRadius: 8 }}>
                Sin tareas
              </div>
            )}
            {columna.map((t) => (
              <TareaCard
                key={t.id}
                tarea={t}
                puedeOperar={puedeOperar(t)}
                onAbrir={() => onAbrir(t)}
                onIniciar={() => onIniciar(t)}
                onCompletar={() => onCompletar(t)}
              />
            ))}
          </section>
        );
      })}
    </div>
  );
}
