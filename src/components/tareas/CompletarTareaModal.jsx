import { useState } from "react";
import { CheckCircle2, ClipboardList, Loader2 } from "lucide-react";
import Modal from "../Modal";
import { useAuth } from "../../context/AuthContext";
import { completarTarea } from "../../services/firestore/tareas";
import { ESTADOS } from "../../config/estados";
import { ESTADO_RESULTANTE_TAREA } from "../../services/firestore/reportesDesdeTarea";
import { mostrarToast } from "../../utils/toast";
import {
  colores,
  estiloInput,
  estiloLabel,
  estiloBotonPrimario,
  estiloBotonSecundario,
  estiloMensajeError,
  deshabilitado,
} from "../../config/estilosUI";

// Cierre de una tarea: registra quién la completó, cuándo (hora del
// servidor) y notas de cierre. Si tiene activos vinculados, genera además
// un Reporte de Mantenimiento por cada uno. Después queda congelada.
export default function CompletarTareaModal({ tarea, onClose, onCompletada }) {
  const { usuarioActual } = useAuth();
  const [notas, setNotas] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);
  const activos = tarea.dispositivosResumen ?? [];
  const estadoResultante = ESTADOS[ESTADO_RESULTANTE_TAREA];

  async function completar(e) {
    e.preventDefault();
    setGuardando(true);
    setError(null);
    try {
      const { reportesCreados, activosOmitidos } = await completarTarea(tarea, usuarioActual, { notasCierre: notas });
      let mensaje = `Tarea “${tarea.titulo}” completada.`;
      if (reportesCreados) {
        mensaje += ` Se ${reportesCreados === 1 ? "generó 1 reporte" : `generaron ${reportesCreados} reportes`} de mantenimiento.`;
      }
      if (activosOmitidos) mensaje += ` ${activosOmitidos} activo(s) ya no existen y se omitieron.`;
      mostrarToast(mensaje);
      onCompletada?.();
      onClose();
    } catch (err) {
      console.error(err);
      setError(err.code === "permission-denied" ? "No tienes permiso para completar esta tarea." : err.message);
      setGuardando(false);
    }
  }

  return (
    <Modal
      titulo="Completar tarea"
      subtitulo={tarea.titulo}
      onClose={onClose}
      bloqueado={guardando}
      anchoMax={480}
      pie={
        <>
          <button type="button" onClick={onClose} disabled={guardando} className="sda-btn sda-btn-secundario" style={estiloBotonSecundario}>
            Cancelar
          </button>
          <button
            type="submit"
            form="form-completar"
            disabled={guardando}
            className="sda-btn sda-btn-primario"
            style={deshabilitado({ ...estiloBotonPrimario, backgroundColor: "#16A34A" }, guardando)}
          >
            {guardando ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
            Marcar como completada
          </button>
        </>
      }
    >
      <form id="form-completar" onSubmit={completar} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {error && <div style={estiloMensajeError}>{error}</div>}
        <div>
          <label style={estiloLabel} htmlFor="notas-cierre">Notas de cierre</label>
          <textarea
            id="notas-cierre"
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
            rows={4}
            maxLength={2000}
            placeholder="Qué se hizo, piezas reemplazadas, observaciones…"
            style={{ ...estiloInput, resize: "vertical" }}
            autoFocus
          />
        </div>
        {activos.length > 0 && (
          <div
            style={{
              display: "flex",
              gap: 10,
              alignItems: "flex-start",
              padding: "10px 12px",
              borderRadius: 8,
              backgroundColor: colores.marcaHoverFondo,
              border: `1px solid ${colores.marcaBordeSuave}`,
              fontSize: 13,
              color: colores.texto,
              lineHeight: 1.5,
            }}
          >
            <ClipboardList size={18} color={colores.marca} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>
              Se generará {activos.length === 1 ? "un reporte de mantenimiento" : `${activos.length} reportes de mantenimiento`} para{" "}
              <strong>{activos.map((a) => a.nombre).join(", ")}</strong> con estado{" "}
              <strong style={{ color: estadoResultante.color }}>{estadoResultante.label}</strong>. Si el activo quedó en otro
              estado, cámbialo desde su ficha (Características → Editar).
            </span>
          </div>
        )}
        <p style={{ margin: 0, fontSize: 13, color: colores.textoSuave, lineHeight: 1.5 }}>
          Se registrará a <strong>{usuarioActual?.nombre}</strong> como responsable del cierre con la fecha y hora actuales.
          Una vez completada, la tarea pasa al Historial y no se puede modificar (solo un administrador puede reabrirla).
        </p>
      </form>
    </Modal>
  );
}
