import { useState } from "react";
import { Loader2, Save, Zap } from "lucide-react";
import Modal from "../Modal";
import SelectorDispositivos from "./SelectorDispositivos";
import SelectorAnalisis from "./SelectorAnalisis";
import SelectorAsignacion from "./SelectorAsignacion";
import SelectorFotos from "./SelectorFotos";
import { useAuth } from "../../context/AuthContext";
import { createTarea, updateTarea, subirFotoTarea } from "../../services/firestore/tareas";
import { URGENCIAS, ORDEN_URGENCIAS, TIPOS_TAREA, URGENCIA_DEFAULT } from "../../config/tareas";
import { puedeEditarDetalles, puedeOperar, puedeAdministrar } from "../../utils/permisosTareas";
import { aDate, claveFecha } from "../../utils/fechas";
import {
  colores,
  estiloInput,
  estiloLabel,
  estiloBotonPrimario,
  estiloBotonSecundario,
  estiloMensajeError,
  deshabilitado,
} from "../../config/estilosUI";

function fechaDesdeInput(valor) {
  const [a, m, d] = valor.split("-").map(Number);
  return new Date(a, m - 1, d);
}

function Campo({ label, htmlFor, children, ayuda }) {
  return (
    <div>
      <label style={estiloLabel} htmlFor={htmlFor}>{label}</label>
      {children}
      {ayuda && <p style={{ margin: "6px 0 0", fontSize: 12, color: colores.textoSuave }}>{ayuda}</p>}
    </div>
  );
}

// modo: "rapido" (falla imprevista, mínimo de campos) | "completo".
// Con `tarea` edita una existente; sin ella crea una nueva.
export default function TareaFormModal({ tarea, modo = "completo", catalogos, onClose, onGuardada, dispositivosIniciales = [] }) {
  const sesion = useAuth();
  const { usuarioActual } = sesion;
  const editando = Boolean(tarea);
  const rapido = !editando && modo === "rapido";

  const esAdmin = puedeAdministrar(sesion);
  const puedeDetalles = !editando || puedeEditarDetalles(tarea, sesion);
  const puedeVinculos = !editando || puedeOperar(tarea, sesion);

  const [titulo, setTitulo] = useState(tarea?.titulo ?? "");
  const [descripcion, setDescripcion] = useState(tarea?.descripcion ?? "");
  const [urgencia, setUrgencia] = useState(tarea?.urgencia ?? (rapido ? "alta" : URGENCIA_DEFAULT));
  const [tipo, setTipo] = useState(tarea?.tipo ?? "correctiva");
  const [fecha, setFecha] = useState(claveFecha(aDate(tarea?.fechaProgramada) ?? new Date()));
  const [asignacion, setAsignacion] = useState({
    modo: tarea?.asignacion?.modo ?? "sin_asignar",
    miembroIds: tarea?.asignacion?.miembroIds ?? [],
    equipoId: tarea?.asignacion?.equipoId ?? null,
  });
  const [dispositivoIds, setDispositivoIds] = useState(tarea?.dispositivoIds ?? dispositivosIniciales);
  const [analisisIds, setAnalisisIds] = useState(tarea?.analisisRiesgoIds ?? []);
  const [fotos, setFotos] = useState([]);
  const [guardando, setGuardando] = useState(false);
  const [progreso, setProgreso] = useState(null);
  const [error, setError] = useState(null);

  // Objetos completos para los resúmenes desnormalizados. Si algo ya no
  // está en el catálogo (borrado / inactivo) se conserva lo que tenía la tarea.
  function resolverDispositivos() {
    const cat = new Map(catalogos.dispositivos.map((d) => [d.id, d]));
    const previo = new Map((tarea?.dispositivosResumen ?? []).map((d) => [d.id, d]));
    return dispositivoIds.map((id) => cat.get(id) ?? previo.get(id)).filter(Boolean);
  }
  function resolverAnalisis() {
    const cat = new Map(catalogos.analisis.map((a) => [a.id, a]));
    const previo = new Map((tarea?.analisisResumen ?? []).map((a) => [a.id, a]));
    return analisisIds.map((id) => cat.get(id) ?? previo.get(id)).filter(Boolean);
  }
  function resolverAsignacion() {
    const nombres = new Map((tarea?.asignacion?.miembroIds ?? []).map((id, i) => [id, tarea.asignacion.nombres?.[i]]));
    const miembros = asignacion.miembroIds.map((id) => {
      const m = catalogos.miembros.find((x) => x.id === id);
      return { id, nombre: m?.nombre ?? nombres.get(id) ?? "Miembro" };
    });
    const eq = catalogos.equipos.find((e) => e.id === asignacion.equipoId);
    const equipo = asignacion.equipoId
      ? { id: asignacion.equipoId, nombre: eq?.nombre ?? tarea?.asignacion?.equipoNombre ?? "Equipo" }
      : null;
    return { modo: asignacion.modo, miembros, equipo };
  }

  async function guardar(e) {
    e.preventDefault();
    setGuardando(true);
    setError(null);
    try {
      let tareaId = tarea?.id;
      if (editando) {
        const cambios = {};
        if (puedeDetalles) Object.assign(cambios, { titulo, descripcion, urgencia });
        if (puedeVinculos) Object.assign(cambios, { dispositivos: resolverDispositivos(), analisis: resolverAnalisis() });
        if (esAdmin) Object.assign(cambios, { asignacion: resolverAsignacion(), fechaProgramada: fechaDesdeInput(fecha) });
        await updateTarea(tarea.id, cambios, usuarioActual);
      } else {
        tareaId = await createTarea(
          {
            titulo,
            descripcion,
            urgencia,
            tipo: esAdmin ? tipo : "correctiva",
            fechaProgramada: fechaDesdeInput(fecha),
            // Solo un admin asigna; los técnicos reportan "Pendiente por asignar".
            asignacion: esAdmin ? resolverAsignacion() : { modo: "sin_asignar" },
            dispositivos: resolverDispositivos(),
            analisis: resolverAnalisis(),
          },
          usuarioActual
        );
        for (let i = 0; i < fotos.length; i++) {
          setProgreso(`Subiendo foto ${i + 1} de ${fotos.length}…`);
          await subirFotoTarea({ id: tareaId, fotos: Array(i) }, fotos[i], usuarioActual);
        }
      }
      onGuardada?.(tareaId);
      onClose();
    } catch (err) {
      console.error(err);
      setError(
        err.code === "permission-denied"
          ? "No tienes permiso para guardar estos cambios."
          : err.message ?? "No se pudo guardar la tarea."
      );
      setGuardando(false);
      setProgreso(null);
    }
  }

  const titulos = editando ? "Editar tarea" : rapido ? "Reportar falla" : "Nueva tarea";

  return (
    <Modal
      titulo={titulos}
      subtitulo={rapido ? "Mantenimiento correctivo" : "Tareas y mantenimiento"}
      onClose={onClose}
      bloqueado={guardando}
      anchoMax={640}
      pie={
        <>
          {progreso && <span style={{ fontSize: 13, color: colores.textoSuave, marginRight: "auto", alignSelf: "center" }}>{progreso}</span>}
          <button type="button" onClick={onClose} disabled={guardando} className="sda-btn sda-btn-secundario" style={estiloBotonSecundario}>
            Cancelar
          </button>
          <button type="submit" form="form-tarea" disabled={guardando} className="sda-btn sda-btn-primario" style={deshabilitado(estiloBotonPrimario, guardando)}>
            {guardando ? <Loader2 size={16} className="animate-spin" /> : rapido ? <Zap size={16} /> : <Save size={16} />}
            {editando ? "Guardar cambios" : rapido ? "Reportar" : "Crear tarea"}
          </button>
        </>
      }
    >
      <form id="form-tarea" onSubmit={guardar} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        {error && <div style={estiloMensajeError}>{error}</div>}
        {catalogos.error && <div style={estiloMensajeError}>{catalogos.error}</div>}

        <Campo label="¿Qué hay que hacer? *" htmlFor="tarea-titulo">
          <input
            id="tarea-titulo"
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            required
            maxLength={200}
            disabled={!puedeDetalles}
            placeholder={rapido ? "Ej. Luminaria dañada en pasillo norte" : "Ej. Cambiar balastro del tablero TG-1"}
            style={estiloInput}
            autoFocus
          />
        </Campo>

        <Campo label="Urgencia">
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {ORDEN_URGENCIAS.slice().reverse().map((u) => {
              const activa = urgencia === u;
              const c = URGENCIAS[u];
              return (
                <button
                  key={u}
                  type="button"
                  disabled={!puedeDetalles}
                  onClick={() => setUrgencia(u)}
                  aria-pressed={activa}
                  style={{
                    flex: "1 1 90px",
                    padding: "8px 10px",
                    borderRadius: 6,
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: puedeDetalles ? "pointer" : "not-allowed",
                    border: `1px solid ${activa ? c.color : colores.borde}`,
                    backgroundColor: activa ? c.fondo : "#FFFFFF",
                    color: activa ? c.color : colores.textoSuave,
                  }}
                >
                  {c.label}
                </button>
              );
            })}
          </div>
        </Campo>

        <Campo label="Descripción técnica" htmlFor="tarea-desc">
          <textarea
            id="tarea-desc"
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            disabled={!puedeDetalles}
            rows={rapido ? 2 : 3}
            maxLength={2000}
            placeholder="Síntomas, ubicación exacta, materiales necesarios…"
            style={{ ...estiloInput, resize: "vertical" }}
          />
        </Campo>

        {!rapido && (
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            {esAdmin && !editando && (
              <div style={{ flex: "1 1 200px" }}>
                <Campo label="Tipo" htmlFor="tarea-tipo">
                  <select id="tarea-tipo" value={tipo} onChange={(e) => setTipo(e.target.value)} style={estiloInput}>
                    {Object.entries(TIPOS_TAREA).map(([k, v]) => (
                      <option key={k} value={k}>{v.label}</option>
                    ))}
                  </select>
                </Campo>
              </div>
            )}
            {(esAdmin || !editando) && (
              <div style={{ flex: "1 1 200px" }}>
                <Campo label="Fecha programada" htmlFor="tarea-fecha">
                  <input id="tarea-fecha" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} required style={estiloInput} />
                </Campo>
              </div>
            )}
          </div>
        )}

        {!rapido && esAdmin && (
          <Campo label="Responsable(s)">
            <SelectorAsignacion miembros={catalogos.miembros} equipos={catalogos.equipos} valor={asignacion} onChange={setAsignacion} />
          </Campo>
        )}
        {!esAdmin && !editando && (
          <p style={{ margin: 0, fontSize: 13, color: colores.textoSuave }}>
            La tarea quedará como <strong>Pendiente por asignar</strong> hasta que un administrador la asigne.
          </p>
        )}

        {puedeVinculos && (
          <Campo
            label={`Activos eléctricos vinculados (${dispositivoIds.length})`}
            ayuda="Opcional: puedes crear la tarea sin activo y vincularlo después."
          >
            {catalogos.cargando ? (
              <span style={{ fontSize: 14, color: colores.textoSuave }}>Cargando activos…</span>
            ) : (
              <SelectorDispositivos dispositivos={catalogos.dispositivos} seleccion={dispositivoIds} onChange={setDispositivoIds} />
            )}
          </Campo>
        )}

        {puedeVinculos && !rapido && (
          <Campo label={`Análisis de Riesgos DC-85 (${analisisIds.length})`} ayuda="Opcional.">
            <SelectorAnalisis analisis={catalogos.analisis} seleccion={analisisIds} onChange={setAnalisisIds} />
          </Campo>
        )}

        {!editando && (
          <Campo label="Evidencia fotográfica">
            <SelectorFotos archivos={fotos} onChange={setFotos} />
          </Campo>
        )}
      </form>
    </Modal>
  );
}
