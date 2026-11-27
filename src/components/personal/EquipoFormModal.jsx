import { useMemo, useState } from "react";
import { Loader2, Save, Search } from "lucide-react";
import Modal from "../Modal";
import { createEquipo, updateEquipo } from "../../services/firestore/equipos";
import {
  estiloInput,
  estiloLabel,
  estiloBotonPrimario,
  estiloBotonSecundario,
  estiloMensajeError,
  deshabilitado,
  colores,
} from "../../config/estilosUI";

// Alta / edición de un equipo de trabajo: nombre, líder y miembros.
export default function EquipoFormModal({ equipo, miembros, onClose }) {
  const editando = Boolean(equipo);
  const [nombre, setNombre] = useState(equipo?.nombre ?? "");
  const [descripcion, setDescripcion] = useState(equipo?.descripcion ?? "");
  const [liderId, setLiderId] = useState(equipo?.liderId ?? "");
  const [miembroIds, setMiembroIds] = useState(equipo?.miembroIds ?? []);
  const [busqueda, setBusqueda] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);

  const visibles = useMemo(
    () => miembros.filter((m) => m.nombre.toLowerCase().includes(busqueda.toLowerCase())),
    [miembros, busqueda]
  );

  const alternar = (id) =>
    setMiembroIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));

  function elegirLider(id) {
    setLiderId(id);
    // El líder siempre forma parte del equipo.
    if (id && !miembroIds.includes(id)) setMiembroIds((ids) => [...ids, id]);
  }

  async function guardar(e) {
    e.preventDefault();
    setGuardando(true);
    setError(null);
    try {
      const datos = { nombre, descripcion, liderId: liderId || null, miembroIds };
      if (editando) await updateEquipo(equipo.id, datos);
      else await createEquipo(datos);
      onClose();
    } catch (err) {
      setError(err.message ?? "No se pudo guardar el equipo.");
      setGuardando(false);
    }
  }

  return (
    <Modal
      titulo={editando ? "Editar equipo" : "Nuevo equipo"}
      subtitulo="Equipos de trabajo"
      onClose={onClose}
      bloqueado={guardando}
      pie={
        <>
          <button type="button" onClick={onClose} disabled={guardando} style={estiloBotonSecundario}>
            Cancelar
          </button>
          <button type="submit" form="form-equipo" disabled={guardando} style={deshabilitado(estiloBotonPrimario, guardando)}>
            {guardando ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            Guardar equipo
          </button>
        </>
      }
    >
      <form id="form-equipo" onSubmit={guardar} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        {error && <div style={estiloMensajeError}>{error}</div>}
        <div>
          <label style={estiloLabel} htmlFor="equipo-nombre">Nombre del equipo *</label>
          <input
            id="equipo-nombre"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            required
            maxLength={80}
            placeholder="Ej. Cuadrilla Eléctrica"
            style={estiloInput}
            autoFocus
          />
        </div>
        <div>
          <label style={estiloLabel} htmlFor="equipo-desc">Descripción</label>
          <input
            id="equipo-desc"
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            maxLength={200}
            placeholder="Ej. Tableros y alumbrado exterior"
            style={estiloInput}
          />
        </div>
        <div>
          <label style={estiloLabel} htmlFor="equipo-lider">Encargado / Líder</label>
          <select id="equipo-lider" value={liderId} onChange={(e) => elegirLider(e.target.value)} style={estiloInput}>
            <option value="">Sin líder asignado</option>
            {miembros.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nombre}
                {m.puesto ? ` · ${m.puesto}` : ""}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label style={estiloLabel}>Miembros ({miembroIds.length} seleccionados)</label>
          <div style={{ position: "relative", marginBottom: 8 }}>
            <Search size={16} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: colores.textoTenue }} />
            <input
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar miembro…"
              style={{ ...estiloInput, paddingLeft: 36 }}
            />
          </div>
          <div
            style={{
              border: `1px solid ${colores.borde}`,
              borderRadius: 6,
              padding: 12,
              maxHeight: 220,
              overflowY: "auto",
              backgroundColor: colores.fondoSuave,
              display: "flex",
              flexDirection: "column",
              gap: 8,
            }}
          >
            {miembros.length === 0 && (
              <span style={{ fontSize: 14, color: colores.textoSuave }}>Primero registra miembros en la pestaña Miembros.</span>
            )}
            {visibles.map((m) => {
              const esLider = m.id === liderId;
              return (
                <label key={m.id} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, color: colores.texto, cursor: esLider ? "default" : "pointer" }}>
                  <input
                    type="checkbox"
                    checked={miembroIds.includes(m.id)}
                    disabled={esLider}
                    onChange={() => alternar(m.id)}
                  />
                  {m.nombre}
                  {m.puesto && <span style={{ color: colores.textoSuave, fontSize: 13 }}>· {m.puesto}</span>}
                  {esLider && <span style={{ color: colores.marca, fontSize: 12, fontWeight: 700 }}>LÍDER</span>}
                  {m.activo === false && <span style={{ color: colores.error, fontSize: 12 }}>(inactivo)</span>}
                </label>
              );
            })}
          </div>
        </div>
      </form>
    </Modal>
  );
}
