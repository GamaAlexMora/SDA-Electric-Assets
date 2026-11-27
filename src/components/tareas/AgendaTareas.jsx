import { useEffect, useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import UrgenciaBadge from "./UrgenciaBadge";
import { textoAsignacion } from "./textoAsignacion";
import { suscribirTareasEnRango } from "../../services/firestore/tareas";
import { ESTADOS_TAREA, ORDEN_URGENCIAS, URGENCIAS } from "../../config/tareas";
import {
  aDate,
  claveFecha,
  inicioDia,
  inicioMes,
  inicioMesSiguiente,
  inicioSemana,
  sumarDias,
} from "../../utils/fechas";
import { colores, estiloBotonSecundario, estiloMensajeError, estiloPestana } from "../../config/estilosUI";

function rangoAgenda(vista, referencia) {
  if (vista === "semanal") {
    const desde = inicioSemana(referencia);
    return { desde, hasta: sumarDias(desde, 7) };
  }
  return { desde: inicioMes(referencia), hasta: inicioMesSiguiente(referencia) };
}

function tituloRango(vista, desde, hasta) {
  if (vista === "mensual") {
    const t = desde.toLocaleDateString("es-MX", { month: "long", year: "numeric" });
    return t.charAt(0).toUpperCase() + t.slice(1);
  }
  const fin = sumarDias(hasta, -1);
  const f = (d, o) => d.toLocaleDateString("es-MX", o);
  return `${f(desde, { day: "numeric", month: "short" })} – ${f(fin, { day: "numeric", month: "short", year: "numeric" })}`;
}

// Agenda / lista operativa por día para planificar la carga de trabajo.
// `filtrar` aplica los mismos filtros del tablero (mis tareas, urgencia…).
export default function AgendaTareas({ filtrar, onAbrir, onRango }) {
  const [vista, setVista] = useState("semanal");
  const [referencia, setReferencia] = useState(() => new Date());
  // Resultado etiquetado con el rango al que pertenece: mientras no llegue
  // el del rango actual, se muestra "cargando" (sin setState síncrono).
  const [resultado, setResultado] = useState({ clave: null, tareas: [], error: null });

  const { desde, hasta } = useMemo(() => rangoAgenda(vista, referencia), [vista, referencia]);
  const claveRango = `${desde.getTime()}-${hasta.getTime()}`;

  useEffect(() => {
    onRango?.(desde, hasta);
  }, [desde, hasta, onRango]);

  useEffect(() => {
    return suscribirTareasEnRango(
      desde,
      hasta,
      (lista) => setResultado({ clave: claveRango, tareas: lista, error: null }),
      (err) => {
        console.error(err);
        setResultado({ clave: claveRango, tareas: [], error: "No se pudo cargar la agenda." });
      }
    );
  }, [desde, hasta, claveRango]);

  const cargando = resultado.clave !== claveRango;
  const { tareas, error } = resultado;
  const visibles = useMemo(() => tareas.filter(filtrar), [tareas, filtrar]);

  const dias = useMemo(() => {
    const lista = [];
    for (let d = new Date(desde); d < hasta; d = sumarDias(d, 1)) lista.push(new Date(d));
    return lista;
  }, [desde, hasta]);

  const porDia = useMemo(() => {
    const mapa = new Map();
    for (const t of visibles) {
      const clave = claveFecha(aDate(t.fechaProgramada));
      if (!mapa.has(clave)) mapa.set(clave, []);
      mapa.get(clave).push(t);
    }
    for (const lista of mapa.values()) {
      lista.sort((a, b) => ORDEN_URGENCIAS.indexOf(a.urgencia) - ORDEN_URGENCIAS.indexOf(b.urgencia));
    }
    return mapa;
  }, [visibles]);

  const resumen = useMemo(() => {
    const r = { total: visibles.length, pendiente: 0, en_progreso: 0, completada: 0, criticas: 0 };
    for (const t of visibles) {
      r[t.estado] = (r[t.estado] ?? 0) + 1;
      if (t.urgencia === "critica" && t.estado !== "completada") r.criticas++;
    }
    return r;
  }, [visibles]);

  const mover = (paso) =>
    setReferencia((r) => (vista === "semanal" ? sumarDias(r, 7 * paso) : new Date(r.getFullYear(), r.getMonth() + paso, 1)));
  const hoyClave = claveFecha(inicioDia());
  // En la vista mensual solo se listan los días con tareas para que sea legible.
  const diasMostrados = vista === "mensual" ? dias.filter((d) => porDia.has(claveFecha(d))) : dias;

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 16 }}>
        <div style={{ display: "flex", gap: 18, borderBottom: `1px solid ${colores.borde}` }}>
          <button type="button" onClick={() => setVista("semanal")} style={estiloPestana(vista === "semanal")}>Semanal</button>
          <button type="button" onClick={() => setVista("mensual")} style={estiloPestana(vista === "mensual")}>Mensual</button>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <button type="button" onClick={() => mover(-1)} aria-label="Periodo anterior" style={{ ...estiloBotonSecundario, padding: "8px 10px" }}>
            <ChevronLeft size={16} />
          </button>
          <button type="button" onClick={() => setReferencia(new Date())} style={{ ...estiloBotonSecundario, padding: "8px 12px" }}>Hoy</button>
          <button type="button" onClick={() => mover(1)} aria-label="Periodo siguiente" style={{ ...estiloBotonSecundario, padding: "8px 10px" }}>
            <ChevronRight size={16} />
          </button>
          <strong style={{ color: colores.texto, fontSize: 15, marginLeft: 6, display: "inline-flex", alignItems: "center", gap: 6 }}>
            <CalendarDays size={16} color={colores.marca} /> {tituloRango(vista, desde, hasta)}
          </strong>
        </div>
      </div>

      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", fontSize: 13, color: colores.textoSuave, marginBottom: 16 }}>
        <span><strong style={{ color: colores.texto }}>{resumen.total}</strong> tareas</span>
        <span style={{ color: ESTADOS_TAREA.pendiente.color }}>{resumen.pendiente} pendientes</span>
        <span style={{ color: ESTADOS_TAREA.en_progreso.color }}>{resumen.en_progreso} en progreso</span>
        <span style={{ color: ESTADOS_TAREA.completada.color }}>{resumen.completada} completadas</span>
        {resumen.criticas > 0 && <strong style={{ color: URGENCIAS.critica.color }}>{resumen.criticas} críticas abiertas</strong>}
      </div>

      {error && <div style={{ ...estiloMensajeError, marginBottom: 16 }}>{error}</div>}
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
                {lista.map((t) => {
                  const estado = ESTADOS_TAREA[t.estado];
                  const vencida = pasado && t.estado !== "completada";
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onAbrir(t)}
                      style={{
                        display: "flex",
                        width: "100%",
                        alignItems: "center",
                        gap: 12,
                        flexWrap: "wrap",
                        padding: "10px 14px",
                        border: "none",
                        borderTop: `1px solid ${colores.borde}`,
                        borderLeft: `4px solid ${URGENCIAS[t.urgencia]?.color}`,
                        backgroundColor: "#FFFFFF",
                        cursor: "pointer",
                        textAlign: "left",
                      }}
                    >
                      <span style={{ flex: "1 1 220px", minWidth: 0 }}>
                        <span style={{ display: "block", fontSize: 14, fontWeight: 600, color: colores.texto, textDecoration: t.estado === "completada" ? "line-through" : "none" }}>
                          {t.titulo}
                        </span>
                        <span style={{ display: "block", fontSize: 12, color: colores.textoSuave, marginTop: 2 }}>
                          {textoAsignacion(t)}
                          {t.dispositivosResumen?.length ? ` · ${t.dispositivosResumen.map((d) => d.nombre).join(", ")}` : ""}
                        </span>
                      </span>
                      <UrgenciaBadge urgencia={t.urgencia} tamano="chico" />
                      <span style={{ fontSize: 12, fontWeight: 600, color: vencida ? colores.error : estado?.color, minWidth: 90, textAlign: "right" }}>
                        {vencida ? "Vencida" : estado?.label}
                      </span>
                    </button>
                  );
                })}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
