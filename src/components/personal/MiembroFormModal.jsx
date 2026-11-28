import { useState } from "react";
import { Loader2, Save } from "lucide-react";
import Modal from "../Modal";
import { createMiembro, updateMiembro } from "../../services/firestore/miembros";
import {
  estiloInput,
  estiloLabel,
  estiloBotonPrimario,
  estiloBotonSecundario,
  estiloMensajeError,
  deshabilitado,
  colores,
} from "../../config/estilosUI";

// Alta / edición de la ficha de un integrante del equipo de mantenimiento.
// La cuenta de acceso (si la tiene) se gestiona aparte en CuentaAccesoModal.
export default function MiembroFormModal({ miembro, onClose }) {
  const editando = Boolean(miembro);
  const [form, setForm] = useState({
    nombre: miembro?.nombre ?? "",
    puesto: miembro?.puesto ?? "",
    telefono: miembro?.telefono ?? "",
    email: miembro?.email ?? "",
  });
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);

  const cambiar = (campo) => (e) => setForm((f) => ({ ...f, [campo]: e.target.value }));

  async function guardar(e) {
    e.preventDefault();
    setGuardando(true);
    setError(null);
    try {
      if (editando) await updateMiembro(miembro.id, form);
      else await createMiembro(form);
      onClose();
    } catch (err) {
      setError(err.message ?? "No se pudo guardar.");
      setGuardando(false);
    }
  }

  return (
    <Modal
      titulo={editando ? "Editar miembro" : "Nuevo miembro"}
      subtitulo="Personal"
      onClose={onClose}
      bloqueado={guardando}
      anchoMax={520}
      pie={
        <>
          <button type="button" onClick={onClose} disabled={guardando} style={estiloBotonSecundario}>
            Cancelar
          </button>
          <button type="submit" form="form-miembro" disabled={guardando} style={deshabilitado(estiloBotonPrimario, guardando)}>
            {guardando ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            Guardar
          </button>
        </>
      }
    >
      <form id="form-miembro" onSubmit={guardar} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        {error && <div style={estiloMensajeError}>{error}</div>}
        <div>
          <label style={estiloLabel} htmlFor="miembro-nombre">Nombre completo *</label>
          <input id="miembro-nombre" value={form.nombre} onChange={cambiar("nombre")} required maxLength={120} style={estiloInput} autoFocus />
        </div>
        <div>
          <label style={estiloLabel} htmlFor="miembro-puesto">Puesto</label>
          <input id="miembro-puesto" value={form.puesto} onChange={cambiar("puesto")} placeholder="Ej. Electricista, Ayudante" maxLength={80} style={estiloInput} />
        </div>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <div style={{ flex: "1 1 180px" }}>
            <label style={estiloLabel} htmlFor="miembro-telefono">Teléfono</label>
            <input id="miembro-telefono" type="tel" value={form.telefono} onChange={cambiar("telefono")} maxLength={30} style={estiloInput} />
          </div>
          <div style={{ flex: "1 1 180px" }}>
            <label style={estiloLabel} htmlFor="miembro-email">Correo de contacto</label>
            <input id="miembro-email" type="email" value={form.email} onChange={cambiar("email")} maxLength={120} style={estiloInput} />
          </div>
        </div>
        {!editando && (
          <p style={{ margin: 0, fontSize: 13, color: colores.textoSuave }}>
            Si esta persona va a iniciar sesión en la app, después de guardarla usa “Acceso” para crearle una cuenta.
          </p>
        )}
      </form>
    </Modal>
  );
}
