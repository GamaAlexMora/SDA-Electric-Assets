import { useState } from "react";
import { Loader2 } from "lucide-react";
import Modal from "./Modal";
import {
  estiloBotonPeligro,
  estiloBotonPrimario,
  estiloBotonSecundario,
  estiloMensajeError,
  deshabilitado,
  colores,
} from "../config/estilosUI";

// Confirmación para acciones destructivas o irreversibles.
export default function ConfirmModal({
  titulo,
  mensaje,
  textoConfirmar = "Confirmar",
  peligro = true,
  onConfirmar,
  onClose,
}) {
  const [trabajando, setTrabajando] = useState(false);
  const [error, setError] = useState(null);

  async function confirmar() {
    setTrabajando(true);
    setError(null);
    try {
      await onConfirmar();
      onClose();
    } catch (err) {
      setError(err.message ?? "No se pudo completar la acción.");
      setTrabajando(false);
    }
  }

  return (
    <Modal
      titulo={titulo}
      onClose={onClose}
      bloqueado={trabajando}
      anchoMax={460}
      pie={
        <>
          <button type="button" onClick={onClose} disabled={trabajando} className="sda-btn sda-btn-secundario" style={estiloBotonSecundario}>
            Cancelar
          </button>
          <button
            type="button"
            onClick={confirmar}
            disabled={trabajando}
            className="sda-btn sda-btn-primario" style={deshabilitado(peligro ? estiloBotonPeligro : estiloBotonPrimario, trabajando)}
          >
            {trabajando && <Loader2 size={16} className="animate-spin" />}
            {textoConfirmar}
          </button>
        </>
      }
    >
      <div style={{ color: colores.texto, fontSize: 14, lineHeight: 1.5 }}>{mensaje}</div>
      {error && <div style={{ ...estiloMensajeError, marginTop: 16 }}>{error}</div>}
    </Modal>
  );
}
