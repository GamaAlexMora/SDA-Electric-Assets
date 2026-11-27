import { useMemo, useState } from "react";
import { FileDown, Loader2 } from "lucide-react";
import Modal from "../Modal";
import UrgenciaBadge from "./UrgenciaBadge";
import { useAuth } from "../../context/AuthContext";
import { getTareasEnRango } from "../../services/firestore/tareas";
import { ESTADOS_TAREA, ORDEN_URGENCIAS } from "../../config/tareas";
import { claveFecha, inicioMes, inicioMesSiguiente, inicioSemana, sumarDias } from "../../utils/fechas";
import {
  colores,
  estiloInput,
  estiloLabel,
  estiloBotonPrimario,
  estiloBotonSecundario,
  estiloMensajeError,
  estiloMensajeExito,
  estiloPestana,
  deshabilitado,
} from "../../config/estilosUI";

const ALCANCES = [
  { id: "semana", label: "Semana" },
  { id: "mes", label: "Mes" },
  { id: "abiertas", label: "Todas las abiertas" },
  { id: "seleccion", label: "Selección" },
];

const fmt = (d, o) => d.toLocaleDateString("es-MX", o);

function descargar(blob, nombre) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

// Exportación de Orden de Trabajo / Reporte en PDF por semana, mes, equipo
// o selección manual de tareas.
export default function ExportarPDFModal({ tareasDisponibles, catalogos, preseleccion = [], onClose }) {
  const { usuarioActual } = useAuth();
  const [alcance, setAlcance] = useState(preseleccion.length ? "seleccion" : "semana");
  const [fechaSemana, setFechaSemana] = useState(claveFecha(new Date()));
  const [mes, setMes] = useState(claveFecha(new Date()).slice(0, 7));
  const [equipoId, setEquipoId] = useState("");
  const [incluirCompletadas, setIncluirCompletadas] = useState(false);
  const [incluirAnexo, setIncluirAnexo] = useState(true);
  const [seleccion, setSeleccion] = useState(preseleccion);
  const [generando, setGenerando] = useState(false);
  const [progreso, setProgreso] = useState(null);
  const [error, setError] = useState(null);
  const [aviso, setAviso] = useState(null);

  const equipo = catalogos.equipos.find((e) => e.id === equipoId);

  const ordenadasDisponibles = useMemo(
    () =>
      [...tareasDisponibles].sort(
        (a, b) =>
          ORDEN_URGENCIAS.indexOf(a.urgencia) - ORDEN_URGENCIAS.indexOf(b.urgencia) ||
          (a.fechaProgramada?.toMillis?.() ?? 0) - (b.fechaProgramada?.toMillis?.() ?? 0)
      ),
    [tareasDisponibles]
  );

  async function obtenerTareas() {
    if (alcance === "seleccion") {
      const ids = new Set(seleccion);
      return { tareas: tareasDisponibles.filter((t) => ids.has(t.id)), filtro: `Selección de ${ids.size} tarea(s)` };
    }
    let tareas;
    let filtro;
    if (alcance === "abiertas") {
      tareas = tareasDisponibles.filter((t) => t.estado !== "completada");
      filtro = "Todas las tareas abiertas";
    } else if (alcance === "semana") {
      const [a, m, d] = fechaSemana.split("-").map(Number);
      const desde = inicioSemana(new Date(a, m - 1, d));
      const hasta = sumarDias(desde, 7);
      tareas = await getTareasEnRango(desde, hasta);
      filtro = `Semana del ${fmt(desde, { day: "numeric", month: "short" })} al ${fmt(sumarDias(hasta, -1), { day: "numeric", month: "short", year: "numeric" })}`;
    } else {
      const [a, m] = mes.split("-").map(Number);
      const desde = inicioMes(new Date(a, m - 1, 1));
      tareas = await getTareasEnRango(desde, inicioMesSiguiente(desde));
      const nombre = fmt(desde, { month: "long", year: "numeric" });
      filtro = `Mes de ${nombre}`;
    }
    if (!incluirCompletadas) tareas = tareas.filter((t) => t.estado !== "completada");
    if (equipo) {
      // Tareas del equipo: asignadas al equipo completo o a alguno de sus integrantes.
      const integrantes = new Set(equipo.miembroIds ?? []);
      tareas = tareas.filter(
        (t) => t.asignacion?.equipoId === equipo.id || (t.asignacion?.miembroIds ?? []).some((m) => integrantes.has(m))
      );
    }
    if (equipo) filtro += ` · Equipo: ${equipo.nombre}`;
    if (!incluirCompletadas && alcance !== "abiertas") filtro += " · Solo abiertas";
    return { tareas, filtro };
  }

  async function generar() {
    setGenerando(true);
    setError(null);
    setAviso(null);
    try {
      setProgreso("Reuniendo tareas…");
      const { tareas, filtro } = await obtenerTareas();
      if (!tareas.length) {
        setError("No hay tareas que coincidan con ese filtro.");
        return;
      }
      setProgreso("Cargando generador de PDF…");
      const { generarPDFOrdenTrabajo } = await import("./pdf/generarPDF");
      const { blob, fotosFallidas } = await generarPDFOrdenTrabajo({
        tareas,
        filtro,
        emitidoPor: usuarioActual?.nombre ?? "—",
        zonas: catalogos.zonas,
        incluirAnexo,
        onProgreso: setProgreso,
      });
      descargar(blob, `orden-trabajo-${claveFecha(new Date())}.pdf`);
      setAviso(
        `PDF generado con ${tareas.length} tarea(s).` +
          (fotosFallidas ? ` ${fotosFallidas} foto(s) no se pudieron incluir (se marcaron como “no disponible”).` : "")
      );
    } catch (err) {
      console.error(err);
      setError("No se pudo generar el PDF: " + (err.message ?? "error desconocido"));
    } finally {
      setGenerando(false);
      setProgreso(null);
    }
  }

  const alternar = (id) => setSeleccion((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  return (
    <Modal
      titulo="Exportar Orden de Trabajo"
      subtitulo="Reporte PDF"
      onClose={onClose}
      bloqueado={generando}
      anchoMax={620}
      pie={
        <>
          {progreso && <span style={{ fontSize: 13, color: colores.textoSuave, marginRight: "auto", alignSelf: "center" }}>{progreso}</span>}
          <button type="button" onClick={onClose} disabled={generando} className="sda-btn sda-btn-secundario" style={estiloBotonSecundario}>Cerrar</button>
          <button
            type="button"
            onClick={generar}
            disabled={generando || (alcance === "seleccion" && !seleccion.length)}
            className="sda-btn sda-btn-primario" style={deshabilitado(estiloBotonPrimario, generando || (alcance === "seleccion" && !seleccion.length))}
          >
            {generando ? <Loader2 size={16} className="animate-spin" /> : <FileDown size={16} />}
            Generar PDF
          </button>
        </>
      }
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        {error && <div style={estiloMensajeError}>{error}</div>}
        {aviso && <div style={estiloMensajeExito}>{aviso}</div>}

        <div>
          <label style={estiloLabel}>¿Qué tareas incluir?</label>
          <div style={{ display: "flex", gap: 16, borderBottom: `1px solid ${colores.borde}`, flexWrap: "wrap" }}>
            {ALCANCES.map((a) => (
              <button key={a.id} type="button" onClick={() => setAlcance(a.id)} style={estiloPestana(alcance === a.id)}>
                {a.label}
              </button>
            ))}
          </div>
        </div>

        {alcance === "semana" && (
          <div>
            <label style={estiloLabel} htmlFor="pdf-semana">Cualquier día de la semana a exportar</label>
            <input id="pdf-semana" type="date" value={fechaSemana} onChange={(e) => setFechaSemana(e.target.value)} style={estiloInput} />
          </div>
        )}
        {alcance === "mes" && (
          <div>
            <label style={estiloLabel} htmlFor="pdf-mes">Mes</label>
            <input id="pdf-mes" type="month" value={mes} onChange={(e) => setMes(e.target.value)} style={estiloInput} />
          </div>
        )}

        {alcance !== "seleccion" && (
          <>
            <div>
              <label style={estiloLabel} htmlFor="pdf-equipo">Equipo</label>
              <select id="pdf-equipo" value={equipoId} onChange={(e) => setEquipoId(e.target.value)} style={estiloInput}>
                <option value="">Todos los equipos y personas</option>
                {catalogos.equipos.map((e) => (
                  <option key={e.id} value={e.id}>{e.nombre}</option>
                ))}
              </select>
              <p style={{ margin: "6px 0 0", fontSize: 12, color: colores.textoSuave }}>
                Incluye tareas asignadas al equipo completo o a cualquiera de sus integrantes.
              </p>
            </div>
            {alcance !== "abiertas" && (
              <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, color: colores.texto, cursor: "pointer" }}>
                <input type="checkbox" checked={incluirCompletadas} onChange={(e) => setIncluirCompletadas(e.target.checked)} />
                Incluir tareas ya completadas (reporte del periodo)
              </label>
            )}
          </>
        )}

        {alcance === "seleccion" && (
          <div>
            <label style={estiloLabel}>Tareas ({seleccion.length} seleccionadas)</label>
            <div style={{ border: `1px solid ${colores.borde}`, borderRadius: 6, padding: 10, maxHeight: 260, overflowY: "auto", backgroundColor: colores.fondoSuave, display: "flex", flexDirection: "column", gap: 6 }}>
              {ordenadasDisponibles.length === 0 && <span style={{ fontSize: 14, color: colores.textoSuave }}>No hay tareas disponibles.</span>}
              {ordenadasDisponibles.map((t) => (
                <label key={t.id} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, color: colores.texto, cursor: "pointer" }}>
                  <input type="checkbox" checked={seleccion.includes(t.id)} onChange={() => alternar(t.id)} />
                  <span style={{ flex: 1, minWidth: 0 }}>{t.titulo}</span>
                  <UrgenciaBadge urgencia={t.urgencia} tamano="chico" />
                  <span style={{ fontSize: 12, color: ESTADOS_TAREA[t.estado]?.color, minWidth: 80, textAlign: "right" }}>{ESTADOS_TAREA[t.estado]?.label}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, color: colores.texto, cursor: "pointer" }}>
          <input type="checkbox" checked={incluirAnexo} onChange={(e) => setIncluirAnexo(e.target.checked)} />
          Incluir anexo fotográfico
        </label>
      </div>
    </Modal>
  );
}
