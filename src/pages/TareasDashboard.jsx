import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, CalendarDays, FileDown, History, LayoutGrid, Plus, Repeat, Search, Zap } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCatalogosTareas } from "../hooks/useCatalogosTareas";
import { suscribirTareasActivas, suscribirCompletadasDesde, cambiarEstadoTarea } from "../services/firestore/tareas";
import { getPlantillasActivas, materializarTareasRutinarias } from "../services/firestore/plantillas";
import KanbanTareas from "../components/tareas/KanbanTareas";
import AgendaTareas from "../components/tareas/AgendaTareas";
import HistorialTareas from "../components/tareas/HistorialTareas";
import RutinasPanel from "../components/tareas/RutinasPanel";
import ExportarPDFModal from "../components/tareas/ExportarPDFModal";
import TareaFormModal from "../components/tareas/TareaFormModal";
import TareaDetalleModal from "../components/tareas/TareaDetalleModal";
import CompletarTareaModal from "../components/tareas/CompletarTareaModal";
import { URGENCIAS, ORDEN_URGENCIAS } from "../config/tareas";
import { puedeOperar, estaAsignadaA } from "../utils/permisosTareas";
import { inicioDia, sumarDias } from "../utils/fechas";
import {
  colores,
  estiloPagina,
  estiloInput,
  estiloBotonPrimario,
  estiloBotonSecundario,
  estiloMensajeError,
  estiloPestana,
} from "../config/estilosUI";

const DIAS_COMPLETADAS_KANBAN = 7;
const VISTAS = [
  { id: "tablero", label: "Tablero", icono: LayoutGrid },
  { id: "agenda", label: "Agenda", icono: CalendarDays },
  { id: "historial", label: "Historial", icono: History },
  { id: "rutinas", label: "Rutinas", icono: Repeat, soloAdmin: true },
];

export default function TareasDashboard() {
  const sesion = useAuth();
  const { esAdmin, miembro } = sesion;
  const catalogos = useCatalogosTareas();

  const [activas, setActivas] = useState([]);
  const [completadas, setCompletadas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  const [busqueda, setBusqueda] = useState("");
  const [filtroUrgencia, setFiltroUrgencia] = useState("");
  // Técnicos con ficha de miembro ven por defecto solo lo suyo ("Mis Tareas").
  const [soloMias, setSoloMias] = useState(!esAdmin);

  const [vista, setVista] = useState("tablero");
  const [formulario, setFormulario] = useState(null); // null | "rapido" | "completo"
  const [detalleId, setDetalleId] = useState(null);
  const [completando, setCompletando] = useState(null);
  const [exportando, setExportando] = useState(false);
  const [desde] = useState(() => sumarDias(inicioDia(), -DIAS_COMPLETADAS_KANBAN));

  useEffect(() => {
    const alFallar = (err) => {
      console.error(err);
      setError("No se pudieron cargar las tareas. Verifica tu conexión y permisos.");
      setCargando(false);
    };
    const a = suscribirTareasActivas((lista) => {
      setActivas(lista);
      setCargando(false);
    }, alFallar);
    const c = suscribirCompletadasDesde(desde, setCompletadas, alFallar);
    return () => {
      a();
      c();
    };
  }, [desde]);

  // ─── Mantenimiento rutinario ───
  // Sin Cloud Functions: al abrir el panel (y al navegar la agenda) se
  // generan las ocurrencias de las rutinas activas que falten. Los ids son
  // deterministas, así que repetirlo o hacerlo desde dos equipos no duplica.
  const rangosGenerados = useRef(new Set());
  const usuarioActual = sesion.usuarioActual;
  const generarRutinas = useCallback(
    async (desdeR, hastaR) => {
      const clave = `${desdeR.getTime()}-${hastaR.getTime()}`;
      if (!usuarioActual || rangosGenerados.current.has(clave)) return;
      rangosGenerados.current.add(clave);
      try {
        const plantillas = await getPlantillasActivas();
        await materializarTareasRutinarias(plantillas, desdeR, hastaR, usuarioActual);
      } catch (err) {
        console.warn("No se pudieron generar las rutinas:", err);
      }
    },
    [usuarioActual]
  );
  useEffect(() => {
    const hoy = inicioDia();
    generarRutinas(hoy, sumarDias(hoy, 7));
  }, [generarRutinas]);

  const filtroMiasDisponible = Boolean(miembro);
  const termino = busqueda.trim().toLowerCase();
  // Mismo filtro para Tablero, Agenda e Historial.
  const filtrar = useCallback(
    (t) => {
      if (soloMias && filtroMiasDisponible && !estaAsignadaA(t, sesion)) return false;
      if (filtroUrgencia && t.urgencia !== filtroUrgencia) return false;
      if (!termino) return true;
      return (
        t.titulo?.toLowerCase().includes(termino) ||
        t.descripcion?.toLowerCase().includes(termino) ||
        t.dispositivosResumen?.some((d) => d.nombre?.toLowerCase().includes(termino))
      );
    },
    [soloMias, filtroMiasDisponible, filtroUrgencia, termino, sesion]
  );
  const visibles = useMemo(() => [...activas, ...completadas].filter(filtrar), [activas, completadas, filtrar]);

  async function iniciar(tarea) {
    try {
      await cambiarEstadoTarea(tarea, "en_progreso", sesion.usuarioActual);
    } catch (err) {
      setError(err.code === "permission-denied" ? "No tienes permiso para mover esta tarea." : err.message);
    }
  }

  const pendientesSinAsignar = activas.filter((t) => t.asignacion?.modo === "sin_asignar").length;

  return (
    <div style={estiloPagina}>
      <div style={{ maxWidth: 1200, margin: "0 auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 16, marginBottom: 20 }}>
          <div>
            <h2 style={{ color: colores.texto, fontSize: 24, fontWeight: "bold", margin: "0 0 8px" }}>Tareas y Mantenimiento</h2>
            <p style={{ color: colores.textoSuave, fontSize: 14, margin: 0 }}>
              Mantenimiento rutinario y correctivo del complejo.
              {esAdmin && pendientesSinAsignar > 0 && (
                <strong style={{ color: "#C2410C" }}> {pendientesSinAsignar} pendiente(s) por asignar.</strong>
              )}
            </p>
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button type="button" onClick={() => setExportando(true)} style={{ ...estiloBotonSecundario, height: 45 }}>
              <FileDown size={18} /> Exportar PDF
            </button>
            <button type="button" onClick={() => setFormulario("rapido")} style={{ ...estiloBotonSecundario, height: 45, borderColor: "#FDBA74", color: "#C2410C" }}>
              <Zap size={18} /> Reportar falla
            </button>
            <button type="button" onClick={() => setFormulario("completo")} style={{ ...estiloBotonPrimario, height: 45, padding: "0 20px" }}>
              <Plus size={18} /> Nueva tarea
            </button>
          </div>
        </div>

        <div style={{ display: "flex", gap: 22, borderBottom: `1px solid ${colores.borde}`, marginBottom: 18, overflowX: "auto" }}>
          {VISTAS.filter((v) => !v.soloAdmin || esAdmin).map(({ id, label, icono: Icono }) => (
            <button key={id} type="button" onClick={() => setVista(id)} style={estiloPestana(vista === id)}>
              <Icono size={16} /> {label}
            </button>
          ))}
        </div>

        {vista !== "rutinas" && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBottom: 20, alignItems: "center" }}>
          <div style={{ flex: "1 1 260px", position: "relative" }}>
            <Search size={18} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: colores.textoTenue }} />
            <input
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por título, descripción o activo…"
              style={{ ...estiloInput, paddingLeft: 40, height: 42 }}
            />
          </div>
          <select value={filtroUrgencia} onChange={(e) => setFiltroUrgencia(e.target.value)} style={{ ...estiloInput, width: "auto", height: 42 }}>
            <option value="">Todas las urgencias</option>
            {ORDEN_URGENCIAS.map((u) => (
              <option key={u} value={u}>{URGENCIAS[u].label}</option>
            ))}
          </select>
          {filtroMiasDisponible && (
            <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 14, color: colores.texto, cursor: "pointer", userSelect: "none" }}>
              <input type="checkbox" checked={soloMias} onChange={(e) => setSoloMias(e.target.checked)} />
              Solo mis tareas
            </label>
          )}
        </div>
        )}

        {!esAdmin && !miembro && (
          <div style={{ ...estiloMensajeError, color: "#92400e", backgroundColor: "#fffbeb", borderColor: "#fcd34d", marginBottom: 16 }}>
            Tu cuenta aún no está vinculada a una ficha de miembro, así que no podemos mostrarte “Mis Tareas”. Pide a un administrador que la vincule en el panel Personal.
          </div>
        )}
        {error && (
          <div style={{ ...estiloMensajeError, display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
            <AlertCircle size={20} /> {error}
          </div>
        )}

        {vista === "agenda" && <AgendaTareas filtrar={filtrar} onAbrir={(t) => setDetalleId(t.id)} onRango={generarRutinas} />}
        {vista === "historial" && <HistorialTareas filtrar={filtrar} onAbrir={(t) => setDetalleId(t.id)} />}
        {vista === "rutinas" && esAdmin && <RutinasPanel catalogos={catalogos} />}
        {vista === "tablero" && (cargando ? (
          <div style={{ color: colores.textoSuave, textAlign: "center", padding: 40 }}>Cargando tareas…</div>
        ) : (
          <KanbanTareas
            tareas={visibles}
            puedeOperar={(t) => puedeOperar(t, sesion)}
            onAbrir={(t) => setDetalleId(t.id)}
            onIniciar={iniciar}
            onCompletar={(t) => setCompletando(t)}
            notaCompletadas={`Cerradas en los últimos ${DIAS_COMPLETADAS_KANBAN} días · todas en Historial.`}
          />
        ))}
      </div>

      {formulario && (
        <TareaFormModal
          modo={formulario}
          catalogos={catalogos}
          onClose={() => setFormulario(null)}
          onGuardada={(id) => setDetalleId(id)}
        />
      )}
      {detalleId && <TareaDetalleModal key={detalleId} tareaId={detalleId} catalogos={catalogos} onClose={() => setDetalleId(null)} />}
      {completando && <CompletarTareaModal tarea={completando} onClose={() => setCompletando(null)} />}
      {exportando && (
        <ExportarPDFModal
          tareasDisponibles={[...activas, ...completadas]}
          catalogos={catalogos}
          onClose={() => setExportando(false)}
        />
      )}
    </div>
  );
}
