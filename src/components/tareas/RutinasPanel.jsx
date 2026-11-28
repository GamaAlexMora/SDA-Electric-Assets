import { useEffect, useState } from "react";
import { Pause, Pencil, Play, Plus, Repeat, Trash2, UserRound } from "lucide-react";
import PlantillaFormModal from "./PlantillaFormModal";
import ConfirmModal from "../ConfirmModal";
import UrgenciaBadge from "./UrgenciaBadge";
import { textoAsignacion } from "./textoAsignacion";
import { suscribirPlantillas, setPlantillaActiva, deletePlantilla } from "../../services/firestore/plantillas";
import { DIAS_SEMANA } from "../../config/tareas";
import { colores, estiloBotonPrimario, estiloBotonTexto, estiloMensajeError, estiloChip } from "../../config/estilosUI";

function textoFrecuencia(f) {
  if (!f) return "—";
  return f.tipo === "semanal" ? `Cada ${DIAS_SEMANA[f.diaSemana]?.toLowerCase()}` : `El día ${f.diaMes} de cada mes`;
}

// Administración de rutinas de mantenimiento preventivo (solo admin).
export default function RutinasPanel({ catalogos }) {
  const [plantillas, setPlantillas] = useState([]);
  const [error, setError] = useState(null);
  const [formulario, setFormulario] = useState(null); // null | "nueva" | plantilla
  const [confirmacion, setConfirmacion] = useState(null);

  useEffect(
    () =>
      suscribirPlantillas(setPlantillas, (err) => {
        console.error(err);
        setError("No se pudieron cargar las rutinas.");
      }),
    []
  );

  async function alternar(p) {
    try {
      await setPlantillaActiva(p.id, !p.activa);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
        <p style={{ margin: 0, fontSize: 13, color: colores.textoSuave, maxWidth: 560 }}>
          Mantenimiento preventivo que se repite. Cada ocurrencia aparece sola en el tablero y la agenda como tarea
          “Pendiente”, asignada a los responsables de la rutina.
        </p>
        <button type="button" onClick={() => setFormulario("nueva")} className="sda-btn sda-btn-primario" style={estiloBotonPrimario}>
          <Plus size={16} /> Nueva rutina
        </button>
      </div>
      {error && <div style={{ ...estiloMensajeError, marginBottom: 16 }}>{error}</div>}
      {plantillas.length === 0 ? (
        <div style={{ textAlign: "center", padding: 40, color: colores.textoSuave, border: `1px dashed ${colores.borde}`, borderRadius: 8, backgroundColor: "#FFFFFF" }}>
          Todavía no hay rutinas programadas.
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {plantillas.map((p) => (
            <div
              key={p.id}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
                flexWrap: "wrap",
                padding: "14px 16px",
                border: `1px solid ${colores.borde}`,
                borderRadius: 8,
                backgroundColor: "#FFFFFF",
                opacity: p.activa ? 1 : 0.65,
              }}
            >
              <div style={{ flex: "1 1 280px", minWidth: 0, display: "flex", flexDirection: "column", gap: 4 }}>
                <span style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  <Repeat size={16} color={colores.marca} />
                  <span style={{ fontWeight: 600, fontSize: 15, color: colores.texto }}>{p.titulo}</span>
                  <UrgenciaBadge urgencia={p.urgencia} tamano="chico" />
                  {!p.activa && <span style={estiloChip(colores.textoSuave, "#F1F5F9")}>Pausada</span>}
                </span>
                <span style={{ fontSize: 13, color: colores.textoSuave, display: "flex", gap: 14, flexWrap: "wrap" }}>
                  <strong style={{ color: colores.texto, fontWeight: 600 }}>{textoFrecuencia(p.frecuencia)}</strong>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                    <UserRound size={12} /> {textoAsignacion(p)}
                  </span>
                  {p.dispositivosResumen?.length > 0 && <span>{p.dispositivosResumen.length} activo(s)</span>}
                </span>
              </div>
              <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                <button type="button" onClick={() => alternar(p)} className="sda-btn-texto" style={estiloBotonTexto}>
                  {p.activa ? <Pause size={15} /> : <Play size={15} />} {p.activa ? "Pausar" : "Reanudar"}
                </button>
                <button type="button" onClick={() => setFormulario(p)} className="sda-btn-texto" style={estiloBotonTexto}>
                  <Pencil size={15} /> Editar
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setConfirmacion({
                      titulo: "Eliminar rutina",
                      mensaje: (
                        <>
                          ¿Eliminar la rutina <strong>{p.titulo}</strong>? Dejarán de generarse tareas nuevas; las ya
                          generadas y el historial se conservan.
                        </>
                      ),
                      textoConfirmar: "Eliminar",
                      onConfirmar: () => deletePlantilla(p.id),
                    })
                  }
                  style={{ ...estiloBotonTexto, color: colores.error }}
                >
                  <Trash2 size={15} /> Eliminar
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {formulario && (
        <PlantillaFormModal
          key={formulario === "nueva" ? "nueva" : formulario.id}
          plantilla={formulario === "nueva" ? null : formulario}
          catalogos={catalogos}
          onClose={() => setFormulario(null)}
        />
      )}
      {confirmacion && <ConfirmModal {...confirmacion} onClose={() => setConfirmacion(null)} />}
    </div>
  );
}
