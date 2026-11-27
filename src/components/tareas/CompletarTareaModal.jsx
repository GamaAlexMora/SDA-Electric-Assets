import { useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import Modal from "../Modal";
import { useAuth } from "../../context/AuthContext";
import { completarTarea } from "../../services/firestore/tareas";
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
// servidor) y notas de cierre. Después queda congelada en el Historial.
export default function CompletarTareaModal({ tarea, onClose, onCompletada }) {
  const { usuarioActual } = useAuth();
  const [notas, setNotas] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);

  async function completar(e) {
    e.preventDefault();
    setGuardando(true);
    setError(null);
    try {
      await completarTarea(tarea, usuarioActual, { notasCierre: notas });
      onCompletada?.();
      onClose();
    } catch (err) {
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
          <button type="button" onClick={onClose} disabled={guardando} style={estiloBotonSecundario}>
            Cancelar
          </button>
          <button type="submit" form="form-completar" disabled={guardando} style={deshabilitado({ ...estiloBotonPrimario, backgroundColor: "#16A34A" }, guardando)}>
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
        <p style={{ margin: 0, fontSize: 13, color: colores.textoSuave, lineHeight: 1.5 }}>
          Se registrará a <strong>{usuarioActual?.nombre}</strong> como responsable del cierre con la fecha y hora actuales.
          Una vez completada, la tarea pasa al Historial y no se puede modificar (solo un administrador puede reabrirla).
        </p>
      </form>
    </Modal>
  );
}
