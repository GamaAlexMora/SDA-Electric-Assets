import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Cpu,
  FileDown,
  FileText,
  History,
  List,
  Loader2,
  MapPin,
  Pencil,
  Play,
  RotateCcw,
  Trash2,
  Undo2,
  UserRound,
} from "lucide-react";
import Modal from "../Modal";
import ConfirmModal from "../ConfirmModal";
import UrgenciaBadge from "./UrgenciaBadge";
import GaleriaFotos from "./GaleriaFotos";
import TareaFormModal from "./TareaFormModal";
import CompletarTareaModal from "./CompletarTareaModal";
import RiskAnalysisPreviewModal from "../RiskAnalysisPreviewModal";
import ExportarPDFModal from "./ExportarPDFModal";
import { useAuth } from "../../context/AuthContext";
import { suscribirTarea, suscribirEventos, cambiarEstadoTarea, deleteTarea } from "../../services/firestore/tareas";
import { ESTADOS_TAREA, TIPOS_TAREA } from "../../config/tareas";
import { TIPO_LABELS } from "../../config/deviceSchemas";
import { puedeOperar, puedeEditarDetalles, puedeAdministrar } from "../../utils/permisosTareas";
import { formatearFecha, formatearFechaHora } from "../../utils/fechas";
import { textoAsignacion } from "./textoAsignacion";
import { urlMapaDispositivo, urlListaDispositivo } from "../../utils/ubicacion";
import {
  colores,
  estiloBotonPrimario,
  estiloBotonSecundario,
  estiloBotonTexto,
  estiloEncabezadoSeccion,
  estiloMensajeError,
  estiloChip,
  deshabilitado,
} from "../../config/estilosUI";

function describirEvento(e) {
  switch (e.tipo) {
    case "creada":
      return "creó la tarea";
    case "estado":
      return `cambió el estado: ${ESTADOS_TAREA[e.de]?.label ?? e.de} → ${ESTADOS_TAREA[e.a]?.label ?? e.a}`;
    case "asignada":
      return "actualizó la asignación";
    case "foto":
      return e.detalle === "eliminada" ? "eliminó una foto" : "agregó una foto";
    case "editada":
      return "editó la tarea";
    case "reporte":
      return `generó ${e.detalle ?? "reportes de mantenimiento"} en los activos vinculados`;
    default:
      return e.tipo;
  }
}

function Seccion({ titulo, icono: Icono, children }) {
  return (
    <section>
      <div style={{ ...estiloEncabezadoSeccion, display: "flex", alignItems: "center", gap: 6 }}>
        {Icono && <Icono size={14} />} {titulo}
      </div>
      {children}
    </section>
  );
}

function Dato({ label, children }) {
  return (
    <div style={{ minWidth: 0 }}>
      <div style={{ fontSize: 12, color: colores.textoSuave }}>{label}</div>
      <div style={{ fontSize: 14, color: colores.texto, fontWeight: 500, overflowWrap: "anywhere" }}>{children}</div>
    </div>
  );
}

export default function TareaDetalleModal({ tareaId, catalogos, onClose }) {
  const sesion = useAuth();
  const navigate = useNavigate();
  const [tarea, setTarea] = useState(undefined);
  const [eventos, setEventos] = useState([]);
  const [verBitacora, setVerBitacora] = useState(false);
  const [editando, setEditando] = useState(false);
  const [completando, setCompletando] = useState(false);
  const [confirmacion, setConfirmacion] = useState(null);
  const [pdf, setPdf] = useState(null);
  const [exportando, setExportando] = useState(false);
  const [trabajando, setTrabajando] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => suscribirTarea(tareaId, setTarea, () => setTarea(null)), [tareaId]);
  useEffect(() => {
    if (!verBitacora) return undefined;
    return suscribirEventos(tareaId, setEventos, () => setEventos([]));
  }, [tareaId, verBitacora]);

  if (tarea === undefined) {
    return (
      <Modal titulo="Cargando tarea…" onClose={onClose} anchoMax={420}>
        <div style={{ display: "flex", justifyContent: "center", color: colores.textoSuave }}>
          <Loader2 className="animate-spin" />
        </div>
      </Modal>
    );
  }
  if (tarea === null) {
    return (
      <Modal titulo="Tarea no disponible" onClose={onClose} anchoMax={420}>
        <p style={{ margin: 0, color: colores.textoSuave }}>La tarea fue eliminada o no tienes acceso.</p>
      </Modal>
    );
  }

  const operar = puedeOperar(tarea, sesion);
  const editar = puedeEditarDetalles(tarea, sesion) || operar;
  const admin = puedeAdministrar(sesion);
  const estado = ESTADOS_TAREA[tarea.estado];

  async function mover(estadoNuevo) {
    setTrabajando(true);
    setError(null);
    try {
      await cambiarEstadoTarea(tarea, estadoNuevo, sesion.usuarioActual);
    } catch (err) {
      setError(err.code === "permission-denied" ? "No tienes permiso para cambiar el estado de esta tarea." : err.message);
    } finally {
      setTrabajando(false);
    }
  }

  function ir(url) {
    onClose();
    navigate(url);
  }

  const acciones = (
    <>
      {admin && (
        <button
          type="button"
          onClick={() =>
            setConfirmacion({
              titulo: "Eliminar tarea",
              mensaje: (
                <>
                  ¿Eliminar definitivamente <strong>{tarea.titulo}</strong>, sus fotos y su bitácora? Esta acción no se puede deshacer.
                </>
              ),
              textoConfirmar: "Eliminar",
              onConfirmar: async () => {
                await deleteTarea(tarea);
                onClose();
              },
            })
          }
          style={{ ...estiloBotonTexto, color: colores.error, marginRight: "auto" }}
        >
          <Trash2 size={15} /> Eliminar
        </button>
      )}
      <button type="button" onClick={() => setExportando(true)} className="sda-btn sda-btn-secundario" style={estiloBotonSecundario} title="Orden de trabajo de esta tarea en PDF">
        <FileDown size={15} /> PDF
      </button>
      {editar && tarea.estado !== "completada" && (
        <button type="button" onClick={() => setEditando(true)} className="sda-btn sda-btn-secundario" style={estiloBotonSecundario}>
          <Pencil size={15} /> Editar
        </button>
      )}
      {operar && tarea.estado === "en_progreso" && (
        <button type="button" disabled={trabajando} onClick={() => mover("pendiente")} className="sda-btn sda-btn-secundario" style={deshabilitado(estiloBotonSecundario, trabajando)}>
          <Undo2 size={15} /> Volver a pendiente
        </button>
      )}
      {operar && tarea.estado === "pendiente" && (
        <button type="button" disabled={trabajando} onClick={() => mover("en_progreso")} className="sda-btn sda-btn-secundario" style={deshabilitado(estiloBotonSecundario, trabajando)}>
          <Play size={15} /> Iniciar
        </button>
      )}
      {operar && tarea.estado !== "completada" && (
        <button type="button" onClick={() => setCompletando(true)} className="sda-btn sda-btn-primario" style={{ ...estiloBotonPrimario, backgroundColor: "#16A34A" }}>
          <CheckCircle2 size={16} /> Completar
        </button>
      )}
      {admin && tarea.estado === "completada" && (
        <button
          type="button"
          onClick={() =>
            setConfirmacion({
              titulo: "Reabrir tarea",
              mensaje: "La tarea volverá a Pendiente y se borrará el registro de cierre (quedará constancia en la bitácora).",
              textoConfirmar: "Reabrir",
              peligro: false,
              onConfirmar: () => cambiarEstadoTarea(tarea, "pendiente", sesion.usuarioActual),
            })
          }
          className="sda-btn sda-btn-secundario" style={estiloBotonSecundario}
        >
          <RotateCcw size={15} /> Reabrir
        </button>
      )}
    </>
  );

  return (
    <>
      <Modal titulo={tarea.titulo} subtitulo={TIPOS_TAREA[tarea.tipo]?.label} onClose={onClose} anchoMax={720} pie={acciones}>
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          {error && <div style={estiloMensajeError}>{error}</div>}

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <UrgenciaBadge urgencia={tarea.urgencia} />
            <span style={estiloChip(estado?.color, "#F1F5F9")}>{estado?.label}</span>
            {tarea.plantillaId && <span style={estiloChip(colores.textoSuave, "#F1F5F9")}>Rutina programada</span>}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 16 }}>
            <Dato label="Fecha programada">
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <CalendarDays size={14} color={colores.marca} /> {formatearFecha(tarea.fechaProgramada, { dateStyle: "full" })}
              </span>
            </Dato>
            <Dato label="Responsable(s)">
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6, color: tarea.asignacion?.modo === "sin_asignar" ? "#C2410C" : undefined }}>
                <UserRound size={14} /> {textoAsignacion(tarea)}
              </span>
            </Dato>
            <Dato label="Reportada por">
              {tarea.creadoPorNombre ?? "—"} · {formatearFechaHora(tarea.creadoEn)}
            </Dato>
          </div>

          {tarea.estado === "completada" && (
            <div style={{ border: "1px solid #86efac", backgroundColor: "#f0fdf4", borderRadius: 8, padding: "12px 16px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, color: "#15803d", fontWeight: 700, fontSize: 14 }}>
                <CheckCircle2 size={16} /> Completada por {tarea.completadaPor?.nombre ?? "—"} · {formatearFechaHora(tarea.completadaEn)}
              </div>
              {tarea.notasCierre && <p style={{ margin: "8px 0 0", fontSize: 14, color: colores.texto, whiteSpace: "pre-wrap" }}>{tarea.notasCierre}</p>}
            </div>
          )}

          {tarea.descripcion && (
            <Seccion titulo="Descripción técnica">
              <p style={{ margin: 0, fontSize: 14, color: colores.texto, whiteSpace: "pre-wrap", lineHeight: 1.5 }}>{tarea.descripcion}</p>
            </Seccion>
          )}

          <Seccion titulo={`Activos vinculados (${tarea.dispositivosResumen?.length ?? 0})`} icono={Cpu}>
            {tarea.dispositivosResumen?.length ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {tarea.dispositivosResumen.map((d) => (
                  <div
                    key={d.id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: 8,
                      padding: "8px 8px 8px 14px",
                      border: `1px solid ${colores.borde}`,
                      borderRadius: 8,
                      backgroundColor: "#FFFFFF",
                    }}
                  >
                    <span style={{ fontSize: 14, color: colores.texto, fontWeight: 600, minWidth: 0 }}>
                      {d.nombre}
                      <span style={{ color: colores.textoTenue, fontWeight: 400, fontSize: 13 }}>
                        {" "}· {TIPO_LABELS[d.tipo] ?? d.tipo}
                        {d.zonaId && ` · ${catalogos.zonas.find((z) => z.id === d.zonaId)?.nombre ?? d.zonaId}`}
                      </span>
                    </span>
                    <span style={{ display: "flex", gap: 2 }}>
                      <button type="button" onClick={() => ir(`/dispositivo/${d.id}`)} className="sda-btn-texto" style={estiloBotonTexto} title="Abrir la ficha del activo">
                        <Cpu size={14} /> Ficha
                      </button>
                      <button type="button" onClick={() => ir(urlMapaDispositivo(d, catalogos.zonas))} className="sda-btn-texto" style={estiloBotonTexto} title="Ver su ubicación en el mapa">
                        <MapPin size={14} /> Mapa
                      </button>
                      <button type="button" onClick={() => ir(urlListaDispositivo(d.id))} className="sda-btn-texto" style={estiloBotonTexto} title="Ubicarlo en la lista">
                        <List size={14} /> Lista
                      </button>
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <span style={{ fontSize: 14, color: colores.textoSuave }}>
                Sin activos vinculados{operar && tarea.estado !== "completada" ? " — puedes vincularlos con Editar." : "."}
              </span>
            )}
          </Seccion>

          <Seccion titulo={`Análisis de Riesgos DC-85 (${tarea.analisisResumen?.length ?? 0})`} icono={FileText}>
            {tarea.analisisResumen?.length ? (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {tarea.analisisResumen.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setPdf({ fileUrl: a.fileUrl, fileName: `${a.titulo}.pdf`, titulo: a.titulo })}
                    className="sda-btn-texto" style={{ ...estiloBotonTexto, border: `1px solid ${colores.marcaBordeSuave}`, backgroundColor: colores.marcaSuave }}
                  >
                    <FileText size={14} /> {a.titulo}
                  </button>
                ))}
              </div>
            ) : (
              <span style={{ fontSize: 14, color: colores.textoSuave }}>Sin documentos vinculados.</span>
            )}
          </Seccion>

          <Seccion titulo={`Evidencia fotográfica (${tarea.fotos?.length ?? 0})`}>
            <GaleriaFotos tarea={tarea} puedeSubir={operar && (tarea.estado !== "completada" || admin)} />
          </Seccion>

          <section>
            <button
              type="button"
              onClick={() => setVerBitacora((v) => !v)}
              style={{ ...estiloEncabezadoSeccion, background: "none", border: "none", padding: 0, cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}
            >
              {verBitacora ? <ChevronDown size={14} /> : <ChevronRight size={14} />} <History size={14} /> Bitácora
            </button>
            {verBitacora && (
              <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 6 }}>
                {eventos.length === 0 && <li style={{ fontSize: 13, color: colores.textoSuave }}>Sin eventos registrados.</li>}
                {eventos.map((e) => (
                  <li key={e.id} style={{ fontSize: 13, color: colores.texto }}>
                    <span style={{ color: colores.textoTenue }}>{formatearFechaHora(e.fecha)}</span> · <strong>{e.nombre ?? "—"}</strong>{" "}
                    {describirEvento(e)}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </Modal>

      {editando && <TareaFormModal tarea={tarea} catalogos={catalogos} onClose={() => setEditando(false)} />}
      {completando && <CompletarTareaModal tarea={tarea} onClose={() => setCompletando(false)} />}
      {confirmacion && <ConfirmModal {...confirmacion} onClose={() => setConfirmacion(null)} />}
      {pdf && <RiskAnalysisPreviewModal document={pdf} onClose={() => setPdf(null)} />}
      {exportando && (
        <ExportarPDFModal tareasDisponibles={[tarea]} preseleccion={[tarea.id]} catalogos={catalogos} onClose={() => setExportando(false)} />
      )}
    </>
  );
}
