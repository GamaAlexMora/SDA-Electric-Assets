import { useMemo } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import UrgenciaBadge from "./UrgenciaBadge";
import { textoAsignacion } from "./textoAsignacion";
import { ESTADOS_TAREA, ORDEN_URGENCIAS, URGENCIAS } from "../../config/tareas";
import { aDate, claveFecha, inicioDia, sumarDias } from "../../utils/fechas";
import { colores, estiloChip } from "../../config/estilosUI";

// Abiertas primero (por urgencia); las completadas al final del día.
function ordenarDia(a, b) {
  const ca = a.estado === "completada" ? 1 : 0;
  const cb = b.estado === "completada" ? 1 : 0;
  return ca - cb || ORDEN_URGENCIAS.indexOf(a.urgencia) - ORDEN_URGENCIAS.indexOf(b.urgencia);
}

// Agenda / lista operativa por día para planificar la carga de trabajo.
// El periodo (semana o mes) y los filtros los controla TareasDashboard;
// `tareas` ya llega filtrada.
export default function AgendaTareas({ tareas, cargando, vista, desde, hasta, onAbrir }) {
  const dias = useMemo(() => {
    const lista = [];
    for (let d = new Date(desde); d < hasta; d = sumarDias(d, 1)) lista.push(new Date(d));
    return lista;
  }, [desde, hasta]);

  const porDia = useMemo(() => {
    const mapa = new Map();
    for (const t of tareas) {
      const clave = claveFecha(aDate(t.fechaProgramada));
      if (!mapa.has(clave)) mapa.set(clave, []);
      mapa.get(clave).push(t);
    }
    for (const lista of mapa.values()) lista.sort(ordenarDia);
    return mapa;
  }, [tareas]);

  const resumen = useMemo(() => {
    const r = { total: tareas.length, pendiente: 0, en_progreso: 0, completada: 0, criticas: 0 };
    for (const t of tareas) {
      r[t.estado] = (r[t.estado] ?? 0) + 1;
      if (t.urgencia === "critica" && t.estado !== "completada") r.criticas++;
    }
    return r;
  }, [tareas]);

  const hoyClave = claveFecha(inicioDia());
  // En la vista mensual solo se listan los días con tareas para que sea legible.
  const diasMostrados = vista === "mes" ? dias.filter((d) => porDia.has(claveFecha(d))) : dias;

  return (
    <div>
      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", fontSize: 13, color: colores.textoSuave, marginBottom: 16 }}>
        <span><strong style={{ color: colores.texto }}>{resumen.total}</strong> tareas</span>
        <span style={{ color: ESTADOS_TAREA.pendiente.color }}>{resumen.pendiente} pendientes</span>
        <span style={{ color: ESTADOS_TAREA.en_progreso.color }}>{resumen.en_progreso} en progreso</span>
        <span style={{ color: ESTADOS_TAREA.completada.color }}>{resumen.completada} completadas</span>
        {resumen.criticas > 0 && <strong style={{ color: URGENCIAS.critica.color }}>{resumen.criticas} críticas abiertas</strong>}
      </div>

      {cargando ? (
        <div style={{ display: "flex", justifyContent: "center", padding: 40, color: colores.textoSuave }}>
          <Loader2 className="animate-spin" />
        </div>
      ) : diasMostrados.length === 0 ? (
        <div style={{ textAlign: "center", padding: 40, color: colores.textoSuave, border: `1px dashed ${colores.borde}`, borderRadius: 8, backgroundColor: "#FFFFFF" }}>
          No hay tareas programadas en este periodo.
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {diasMostrados.map((dia) => {
            const clave = claveFecha(dia);
            const lista = porDia.get(clave) ?? [];
            const esHoy = clave === hoyClave;
            const pasado = dia < inicioDia();
            return (
              <section
                key={clave}
                style={{
                  backgroundColor: "#FFFFFF",
                  border: `1px solid ${esHoy ? colores.marca : colores.borde}`,
                  borderRadius: 8,
                  overflow: "hidden",
                }}
              >
                <header
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "8px 14px",
                    backgroundColor: esHoy ? colores.marcaHoverFondo : colores.fondoSuave,
                    borderBottom: lista.length ? `1px solid ${colores.borde}` : "none",
                  }}
                >
                  <span style={{ fontWeight: 700, fontSize: 14, color: esHoy ? colores.marca : pasado ? colores.textoTenue : colores.texto, textTransform: "capitalize" }}>
                    {dia.toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "short" })}
                    {esHoy && " · Hoy"}
                  </span>
                  <span style={{ fontSize: 12, color: colores.textoSuave }}>
                    {lista.length ? `${lista.length} ${lista.length === 1 ? "tarea" : "tareas"}` : "Libre"}
                  </span>
                </header>
                {lista.map((t) => (
                  <FilaAgenda key={t.id} tarea={t} vencida={pasado && t.estado !== "completada"} onAbrir={() => onAbrir(t)} />
                ))}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}

function FilaAgenda({ tarea: t, vencida, onAbrir }) {
  const estado = ESTADOS_TAREA[t.estado];
  const completada = t.estado === "completada";
  return (
    <button
      type="button"
      onClick={onAbrir}
      className={`sda-fila${completada ? " sda-fila-completada" : ""}`}
      aria-label={`${t.titulo}${completada ? " (completada)" : ""}`}
      style={{
        display: "flex",
        width: "100%",
        alignItems: "center",
        gap: 12,
        flexWrap: "wrap",
        padding: "10px 14px",
        border: "none",
        borderTop: `1px solid ${colores.borde}`,
        // Completadas: borde neutro en vez del color de urgencia y fondo tenue.
        borderLeft: `4px solid ${completada ? "#CBD5E1" : URGENCIAS[t.urgencia]?.color}`,
        backgroundColor: completada ? "#F8FAFC" : "#FFFFFF",
        cursor: "pointer",
        textAlign: "left",
      }}
    >
      <span style={{ flex: "1 1 220px", minWidth: 0, opacity: completada ? 0.75 : 1 }}>
        <span
          style={{
            display: "block",
            fontSize: 14,
            fontWeight: completada ? 500 : 600,
            color: completada ? colores.textoSuave : colores.texto,
            textDecoration: completada ? "line-through" : "none",
            textDecorationColor: completada ? colores.textoTenue : undefined,
          }}
        >
          {t.titulo}
        </span>
        <span style={{ display: "block", fontSize: 12, color: completada ? colores.textoTenue : colores.textoSuave, marginTop: 2 }}>
          {textoAsignacion(t)}
          {t.dispositivosResumen?.length ? ` · ${t.dispositivosResumen.map((d) => d.nombre).join(", ")}` : ""}
        </span>
      </span>
      {completada ? (
        <span style={{ ...estiloChip(colores.exito, colores.exitoFondo), border: `1px solid ${colores.exitoBorde}` }}>
          <CheckCircle2 size={12} /> Completada
        </span>
      ) : (
        <>
          <UrgenciaBadge urgencia={t.urgencia} tamano="chico" />
          <span style={{ fontSize: 12, fontWeight: 600, color: vencida ? colores.error : estado?.color, minWidth: 90, textAlign: "right" }}>
            {vencida ? "Vencida" : estado?.label}
          </span>
        </>
      )}
    </button>
  );
}
