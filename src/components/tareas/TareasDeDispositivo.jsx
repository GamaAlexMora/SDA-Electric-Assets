import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, ChevronDown, ChevronRight, ClipboardList, Zap } from "lucide-react";
import UrgenciaBadge from "./UrgenciaBadge";
import TareaFormModal from "./TareaFormModal";
import TareaDetalleModal from "./TareaDetalleModal";
import { textoAsignacion } from "./textoAsignacion";
import { useCatalogosTareas } from "../../hooks/useCatalogosTareas";
import { suscribirTareasPorDispositivo } from "../../services/firestore/tareas";
import { ESTADOS_TAREA, ORDEN_URGENCIAS } from "../../config/tareas";
import { aDate, formatearFecha, formatearFechaHora } from "../../utils/fechas";
import { colores, estiloBotonSecundario } from "../../config/estilosUI";

// Los catálogos completos (activos, DC-85, personal) solo se cargan cuando
// se abre un formulario o un detalle, para no hacer más lenta la ficha.
function ConCatalogos({ children }) {
  const catalogos = useCatalogosTareas();
  return children(catalogos);
}

function FilaTarea({ tarea, onAbrir }) {
  const estado = ESTADOS_TAREA[tarea.estado];
  const completada = tarea.estado === "completada";
  return (
    <button
      type="button"
      onClick={onAbrir}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        flexWrap: "wrap",
        width: "100%",
        textAlign: "left",
        padding: "10px 12px",
        border: `1px solid ${colores.borde}`,
        borderRadius: 8,
        backgroundColor: "#FFFFFF",
        cursor: "pointer",
      }}
    >
      {completada && <CheckCircle2 size={16} color="#16A34A" style={{ flexShrink: 0 }} />}
      <span style={{ flex: "1 1 200px", minWidth: 0 }}>
        <span style={{ display: "block", fontSize: 14, fontWeight: 600, color: colores.texto }}>{tarea.titulo}</span>
        <span style={{ display: "block", fontSize: 12, color: colores.textoSuave, marginTop: 2 }}>
          {completada
            ? `Completada ${formatearFechaHora(tarea.completadaEn)} por ${tarea.completadaPor?.nombre ?? "—"}`
            : `${formatearFecha(tarea.fechaProgramada)} · ${textoAsignacion(tarea)}`}
        </span>
      </span>
      {!completada && <UrgenciaBadge urgencia={tarea.urgencia} tamano="chico" />}
      {!completada && <span style={{ fontSize: 12, fontWeight: 600, color: estado?.color }}>{estado?.label}</span>}
    </button>
  );
}

// Sección "Tareas de este activo" en la ficha del dispositivo: abiertas,
// historial de completadas y "Reportar falla" con el activo precargado.
export default function TareasDeDispositivo({ dispositivoId }) {
  const [tareas, setTareas] = useState([]);
  const [error, setError] = useState(null);
  const [verHistorial, setVerHistorial] = useState(false);
  const [reportando, setReportando] = useState(false);
  const [detalleId, setDetalleId] = useState(null);

  useEffect(
    () =>
      suscribirTareasPorDispositivo(dispositivoId, setTareas, (err) => {
        console.error(err);
        setError("No se pudieron cargar las tareas de este activo.");
      }),
    [dispositivoId]
  );

  const { abiertas, completadas } = useMemo(() => {
    const ab = tareas
      .filter((t) => t.estado !== "completada")
      .sort((a, b) => ORDEN_URGENCIAS.indexOf(a.urgencia) - ORDEN_URGENCIAS.indexOf(b.urgencia));
    const co = tareas
      .filter((t) => t.estado === "completada")
      .sort((a, b) => (aDate(b.completadaEn)?.getTime() ?? 0) - (aDate(a.completadaEn)?.getTime() ?? 0));
    return { abiertas: ab, completadas: co };
  }, [tareas]);

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 10 }}>
        <span style={{ fontSize: 13, color: colores.textoSuave, display: "inline-flex", alignItems: "center", gap: 6 }}>
          <ClipboardList size={14} /> {abiertas.length} abierta(s) · {completadas.length} completada(s)
        </span>
        <button type="button" onClick={() => setReportando(true)} className="sda-btn sda-btn-secundario" style={{ ...estiloBotonSecundario, borderColor: "#FDBA74", color: "#C2410C", padding: "8px 14px" }}>
          <Zap size={16} /> Reportar falla de este activo
        </button>
      </div>

      {error && <p style={{ color: colores.error, fontSize: 14 }}>{error}</p>}

      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {abiertas.length === 0 && <span style={{ fontSize: 14, color: colores.textoSuave }}>No hay tareas abiertas para este activo.</span>}
        {abiertas.map((t) => (
          <FilaTarea key={t.id} tarea={t} onAbrir={() => setDetalleId(t.id)} />
        ))}
      </div>

      {completadas.length > 0 && (
        <div style={{ marginTop: 12 }}>
          <button
            type="button"
            onClick={() => setVerHistorial((v) => !v)}
            style={{ background: "none", border: "none", padding: 0, cursor: "pointer", color: colores.marca, fontSize: 13, fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 4 }}
          >
            {verHistorial ? <ChevronDown size={14} /> : <ChevronRight size={14} />} Historial de tareas completadas ({completadas.length})
          </button>
          {verHistorial && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 8 }}>
              {completadas.map((t) => (
                <FilaTarea key={t.id} tarea={t} onAbrir={() => setDetalleId(t.id)} />
              ))}
            </div>
          )}
        </div>
      )}

      {reportando && (
        <ConCatalogos>
          {(catalogos) => (
            <TareaFormModal
              modo="rapido"
              catalogos={catalogos}
              dispositivosIniciales={[dispositivoId]}
              onClose={() => setReportando(false)}
              onGuardada={(id) => setDetalleId(id)}
            />
          )}
        </ConCatalogos>
      )}
      {detalleId && (
        <ConCatalogos>
          {(catalogos) => <TareaDetalleModal key={detalleId} tareaId={detalleId} catalogos={catalogos} onClose={() => setDetalleId(null)} />}
        </ConCatalogos>
      )}
    </div>
  );
}
