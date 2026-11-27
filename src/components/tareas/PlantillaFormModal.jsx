import { useState } from "react";
import { Loader2, Save } from "lucide-react";
import Modal from "../Modal";
import SelectorDispositivos from "./SelectorDispositivos";
import SelectorAnalisis from "./SelectorAnalisis";
import SelectorAsignacion from "./SelectorAsignacion";
import { useAuth } from "../../context/AuthContext";
import { createPlantilla, updatePlantilla } from "../../services/firestore/plantillas";
import { URGENCIAS, ORDEN_URGENCIAS, DIAS_SEMANA, URGENCIA_DEFAULT } from "../../config/tareas";
import { aDate, claveFecha } from "../../utils/fechas";
import {
  colores,
  estiloInput,
  estiloLabel,
  estiloBotonPrimario,
  estiloBotonSecundario,
  estiloMensajeError,
  estiloPestana,
  deshabilitado,
} from "../../config/estilosUI";

function fechaDesdeInput(valor) {
  const [a, m, d] = valor.split("-").map(Number);
  return new Date(a, m - 1, d);
}

// Alta / edición de una rutina de mantenimiento preventivo (solo admin).
export default function PlantillaFormModal({ plantilla, catalogos, onClose }) {
  const { usuarioActual } = useAuth();
  const editando = Boolean(plantilla);
  const [titulo, setTitulo] = useState(plantilla?.titulo ?? "");
  const [descripcion, setDescripcion] = useState(plantilla?.descripcion ?? "");
  const [urgencia, setUrgencia] = useState(plantilla?.urgencia ?? URGENCIA_DEFAULT);
  const [frecuencia, setFrecuencia] = useState(plantilla?.frecuencia?.tipo ?? "semanal");
  const [diaSemana, setDiaSemana] = useState(plantilla?.frecuencia?.diaSemana ?? 1);
  const [diaMes, setDiaMes] = useState(plantilla?.frecuencia?.diaMes ?? 1);
  const [inicio, setInicio] = useState(claveFecha(aDate(plantilla?.inicio) ?? new Date()));
  const [asignacion, setAsignacion] = useState({
    modo: plantilla?.asignacion?.modo ?? "sin_asignar",
    miembroIds: plantilla?.asignacion?.miembroIds ?? [],
    equipoId: plantilla?.asignacion?.equipoId ?? null,
  });
  const [dispositivoIds, setDispositivoIds] = useState(plantilla?.dispositivoIds ?? []);
  const [analisisIds, setAnalisisIds] = useState(plantilla?.analisisRiesgoIds ?? []);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);

  async function guardar(e) {
    e.preventDefault();
    setGuardando(true);
    setError(null);
    try {
      const cat = new Map(catalogos.dispositivos.map((d) => [d.id, d]));
      const previosD = new Map((plantilla?.dispositivosResumen ?? []).map((d) => [d.id, d]));
      const catA = new Map(catalogos.analisis.map((a) => [a.id, a]));
      const previosA = new Map((plantilla?.analisisResumen ?? []).map((a) => [a.id, a]));
      const nombres = new Map((plantilla?.asignacion?.miembroIds ?? []).map((id, i) => [id, plantilla.asignacion.nombres?.[i]]));
      const eq = catalogos.equipos.find((x) => x.id === asignacion.equipoId);
      const datos = {
        titulo,
        descripcion,
        urgencia,
        frecuencia: { tipo: frecuencia, diaSemana, diaMes },
        inicio: fechaDesdeInput(inicio),
        asignacion: {
          modo: asignacion.modo,
          miembros: asignacion.miembroIds.map((id) => ({
            id,
            nombre: catalogos.miembros.find((m) => m.id === id)?.nombre ?? nombres.get(id) ?? "Miembro",
          })),
          equipo: asignacion.equipoId
            ? { id: asignacion.equipoId, nombre: eq?.nombre ?? plantilla?.asignacion?.equipoNombre ?? "Equipo" }
            : null,
        },
        dispositivos: dispositivoIds.map((id) => cat.get(id) ?? previosD.get(id)).filter(Boolean),
        analisis: analisisIds.map((id) => catA.get(id) ?? previosA.get(id)).filter(Boolean),
      };
      if (editando) await updatePlantilla(plantilla.id, datos);
      else await createPlantilla(datos, usuarioActual);
      onClose();
    } catch (err) {
      setError(err.message ?? "No se pudo guardar la rutina.");
      setGuardando(false);
    }
  }

  return (
    <Modal
      titulo={editando ? "Editar rutina" : "Nueva rutina"}
      subtitulo="Mantenimiento rutinario"
      onClose={onClose}
      bloqueado={guardando}
      anchoMax={640}
      pie={
        <>
          <button type="button" onClick={onClose} disabled={guardando} className="sda-btn sda-btn-secundario" style={estiloBotonSecundario}>Cancelar</button>
          <button type="submit" form="form-plantilla" disabled={guardando} className="sda-btn sda-btn-primario" style={deshabilitado(estiloBotonPrimario, guardando)}>
            {guardando ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            Guardar rutina
          </button>
        </>
      }
    >
      <form id="form-plantilla" onSubmit={guardar} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        {error && <div style={estiloMensajeError}>{error}</div>}
        <div>
          <label style={estiloLabel} htmlFor="pl-titulo">Título *</label>
          <input id="pl-titulo" value={titulo} onChange={(e) => setTitulo(e.target.value)} required maxLength={200} placeholder="Ej. Inspección semanal de tableros" style={estiloInput} autoFocus />
        </div>
        <div>
          <label style={estiloLabel} htmlFor="pl-desc">Descripción técnica / checklist</label>
          <textarea id="pl-desc" value={descripcion} onChange={(e) => setDescripcion(e.target.value)} rows={3} maxLength={2000} style={{ ...estiloInput, resize: "vertical" }} />
        </div>

        <div>
          <label style={estiloLabel}>Frecuencia</label>
          <div style={{ display: "flex", gap: 18, borderBottom: `1px solid ${colores.borde}`, marginBottom: 12 }}>
            <button type="button" onClick={() => setFrecuencia("semanal")} style={estiloPestana(frecuencia === "semanal")}>Semanal</button>
            <button type="button" onClick={() => setFrecuencia("mensual")} style={estiloPestana(frecuencia === "mensual")}>Mensual</button>
          </div>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <div style={{ flex: "1 1 200px" }}>
              {frecuencia === "semanal" ? (
                <select value={diaSemana} onChange={(e) => setDiaSemana(Number(e.target.value))} aria-label="Día de la semana" style={estiloInput}>
                  {DIAS_SEMANA.map((d, i) => (
                    <option key={d} value={i}>Cada {d.toLowerCase()}</option>
                  ))}
                </select>
              ) : (
                <select value={diaMes} onChange={(e) => setDiaMes(Number(e.target.value))} aria-label="Día del mes" style={estiloInput}>
                  {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => (
                    <option key={d} value={d}>El día {d} de cada mes</option>
                  ))}
                </select>
              )}
            </div>
            <div style={{ flex: "1 1 200px" }}>
              <input type="date" value={inicio} onChange={(e) => setInicio(e.target.value)} required aria-label="Vigente desde" title="Vigente desde" style={estiloInput} />
            </div>
          </div>
          <p style={{ margin: "6px 0 0", fontSize: 12, color: colores.textoSuave }}>
            Las tareas se generan automáticamente hasta 5 semanas adelante. Días 29–31 no se ofrecen para que exista en todos los meses.
          </p>
        </div>

        <div>
          <label style={estiloLabel}>Urgencia</label>
          <select value={urgencia} onChange={(e) => setUrgencia(e.target.value)} style={estiloInput}>
            {ORDEN_URGENCIAS.map((u) => (
              <option key={u} value={u}>{URGENCIAS[u].label}</option>
            ))}
          </select>
        </div>

        <div>
          <label style={estiloLabel}>Responsable(s)</label>
          <SelectorAsignacion miembros={catalogos.miembros} equipos={catalogos.equipos} valor={asignacion} onChange={setAsignacion} />
        </div>

        <div>
          <label style={estiloLabel}>Activos eléctricos ({dispositivoIds.length})</label>
          <SelectorDispositivos dispositivos={catalogos.dispositivos} seleccion={dispositivoIds} onChange={setDispositivoIds} />
        </div>
        <div>
          <label style={estiloLabel}>Análisis de Riesgos DC-85 ({analisisIds.length})</label>
          <SelectorAnalisis analisis={catalogos.analisis} seleccion={analisisIds} onChange={setAnalisisIds} />
        </div>
        {editando && (
          <p style={{ margin: 0, fontSize: 12, color: colores.textoSuave }}>
            Los cambios aplican a las tareas que se generen de aquí en adelante; las ya generadas conservan sus datos.
          </p>
        )}
      </form>
    </Modal>
  );
}
