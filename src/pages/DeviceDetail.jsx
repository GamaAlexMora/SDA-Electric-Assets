import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getDispositivo, updateDispositivo, deleteDispositivo } from "../services/firestore/dispositivos";
import { getReportes, createReporte, editarReporte } from "../services/firestore/reportes";
import { TIPO_LABELS } from "../config/deviceSchemas";
import { ESTADOS } from "../config/estados";
import { theme } from "../config/theme";
import DeviceCharacteristicsView from "../components/DeviceCharacteristicsView";
import DeviceCharacteristicsForm from "../components/DeviceCharacteristicsForm";
import ReportHistory from "../components/ReportHistory";
import ReportForm from "../components/ReportForm";
import RiskAnalysisPreviewModal from "../components/RiskAnalysisPreviewModal";
import TareasDeDispositivo from "../components/tareas/TareasDeDispositivo";
import { getTodasLasZonas } from "../services/firestore/zonas";
import { urlMapaDispositivo, urlListaDispositivo } from "../utils/ubicacion";

export default function DeviceDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, esAdmin, usuarioActual } = useAuth();

  const [dispositivo, setDispositivo] = useState(null);
  const [reportes, setReportes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [version, setVersion] = useState(0);
  const [borrando, setBorrando] = useState(false);
  const [editandoCaracteristicas, setEditandoCaracteristicas] = useState(false);
  const [mostrandoFormReporte, setMostrandoFormReporte] = useState(false);
  const [selectedPdfDoc, setSelectedPdfDoc] = useState(null);

  useEffect(() => {
    let cancelado = false;

    async function cargar() {
      setCargando(true);
      setError(null);
      try {
        const [d, r] = await Promise.all([getDispositivo(id), getReportes(id)]);
        if (cancelado) return;
        setDispositivo(d);
        setReportes(r);
      } catch (err) {
        if (cancelado) return;
        setError(err.message ?? "No se pudo cargar el dispositivo.");
      } finally {
        if (!cancelado) setCargando(false);
      }
    }

    cargar();
    return () => {
      cancelado = true;
    };
  }, [id, version]);

  const recargar = () => setVersion((v) => v + 1);

  const guardarCaracteristicas = async (caracteristicas, estadoActual) => {
    const cambios = { caracteristicas };
    if (estadoActual && estadoActual !== dispositivo.estadoActual) cambios.estadoActual = estadoActual;
    await updateDispositivo(id, cambios);
    setEditandoCaracteristicas(false);
    recargar();
  };

  const agregarReporte = async ({ descripcion, estadoResultante, camposAActualizar, analisisRiesgo }) => {
    await createReporte(id, {
      descripcion,
      estadoResultante,
      tecnicoUid: user?.uid,
      tecnicoNombre: user?.email,
      caracteristicasActuales: dispositivo.caracteristicas,
      camposAActualizar,
      analisisRiesgo,
    });
    setMostrandoFormReporte(false);
    recargar();
  };

  const editarUnReporte = async (reporte, { descripcion, camposAActualizar }) => {
    await editarReporte(
      id,
      reporte,
      { descripcion, camposAActualizar, caracteristicasActuales: dispositivo.caracteristicas ?? {} },
      usuarioActual
    );
    recargar();
  };

  const verEnMapa = async () => {
    const zonas = await getTodasLasZonas();
    navigate(urlMapaDispositivo(dispositivo, zonas));
  };

  const eliminar = async () => {
    if (!confirm(`¿Eliminar "${dispositivo.nombre}"? Esto también borra su historial de reportes. No se puede deshacer.`)) {
      return;
    }
    setBorrando(true);
    try {
      await deleteDispositivo(id);
      navigate(-1);
    } catch (err) {
      setBorrando(false);
      alert(err.message ?? "No se pudo eliminar el dispositivo.");
    }
  };

  if (cargando) return <p style={{ padding: 24, fontFamily: theme.fontFamily, color: theme.textSecondary }}>Cargando...</p>;
  if (error) return <p style={{ padding: 24, color: theme.danger, fontFamily: theme.fontFamily }}>{error}</p>;
  if (!dispositivo) return <p style={{ padding: 24, fontFamily: theme.fontFamily }}>Dispositivo no encontrado.</p>;

  const estado = ESTADOS[dispositivo.estadoActual];
  const esTablero = dispositivo.tipo === "tablero";
  const cantidadPastillas = dispositivo.caracteristicas?.pastillas?.length ?? 0;
  const cantidadEspacios = dispositivo.caracteristicas?.cantidadEspacios;

  const h2Style = { fontSize: 16, marginTop: 32, marginBottom: 12, color: theme.textPrimary };
  const botonSecundario = {
    padding: "8px 16px",
    background: theme.surface,
    border: `1px solid ${theme.accent}`,
    color: theme.accent,
    borderRadius: 6,
    cursor: "pointer",
    fontWeight: 600,
  };

  return (
    <div
      style={{
        maxWidth: 640,
        margin: "0 auto",
        padding: "24px 24px 64px",
        fontFamily: theme.fontFamily,
        background: theme.bg,
        height: "100%",
        overflowY: "auto",
        boxSizing: "border-box",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <button
          onClick={() => navigate(-1)}
          style={{
            padding: "6px 14px",
            background: theme.surface,
            border: `1px solid ${theme.border}`,
            borderRadius: 6,
            cursor: "pointer",
            fontSize: 14,
          }}
        >
          ← Volver
        </button>

        {/* Eliminar dispositivos es exclusivo de administradores (firestore.rules) */}
        {esAdmin && (
          <button
            onClick={eliminar}
            disabled={borrando}
            style={{
              padding: "6px 14px",
              background: "white",
              border: `1px solid ${theme.danger}`,
              color: theme.danger,
              borderRadius: 6,
              cursor: "pointer",
              fontSize: 14,
            }}
          >
            {borrando ? "Eliminando..." : "Eliminar dispositivo"}
          </button>
        )}
      </div>

      <h1 style={{ fontSize: 24, margin: "0 0 6px", color: theme.textPrimary }}>{dispositivo.nombre}</h1>
      <p style={{ margin: 0, color: theme.textSecondary, fontSize: 14 }}>
        {TIPO_LABELS[dispositivo.tipo] ?? dispositivo.tipo} ·{" "}
        <span style={{ color: estado?.color, fontWeight: 700 }}>{estado?.label}</span>
      </p>
      <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
        <button onClick={verEnMapa} style={{ ...botonSecundario, padding: "5px 12px", fontSize: 13 }}>
          📍 Ver en mapa
        </button>
        <button onClick={() => navigate(urlListaDispositivo(dispositivo.id))} style={{ ...botonSecundario, padding: "5px 12px", fontSize: 13 }}>
          Ver en lista
        </button>
      </div>

      {esTablero && cantidadEspacios != null && (
        <p style={{ marginTop: 8, fontSize: 14, color: theme.textSecondary }}>
          Espacios ocupados: <strong style={{ color: theme.textPrimary }}>{cantidadPastillas}</strong> / libres:{" "}
          <strong style={{ color: theme.textPrimary }}>{Math.max(cantidadEspacios - cantidadPastillas, 0)}</strong> de{" "}
          {cantidadEspacios}
        </p>
      )}

      <h2 style={h2Style}>Características</h2>
      {editandoCaracteristicas ? (
        <DeviceCharacteristicsForm
          key={dispositivo.id}
          tipo={dispositivo.tipo}
          valores={dispositivo.caracteristicas}
          estadoActual={dispositivo.estadoActual ?? null}
          onGuardar={guardarCaracteristicas}
          onCancelar={() => setEditandoCaracteristicas(false)}
        />
      ) : (
        <DeviceCharacteristicsView
          tipo={dispositivo.tipo}
          valores={dispositivo.caracteristicas}
          onEditar={() => setEditandoCaracteristicas(true)}
        />
      )}

      <h2 style={h2Style}>Tareas de este activo</h2>
      <TareasDeDispositivo dispositivoId={dispositivo.id} />

      <h2 style={h2Style}>Reportes de mantenimiento</h2>
      {mostrandoFormReporte ? (
        <ReportForm
          tipo={dispositivo.tipo}
          estadoActual={dispositivo.estadoActual}
          dispositivoId={dispositivo.id}
          onSubmit={agregarReporte}
          onCancelar={() => setMostrandoFormReporte(false)}
          onOpenPreviewPdf={(doc) => setSelectedPdfDoc(doc)}
        />
      ) : (
        <button onClick={() => setMostrandoFormReporte(true)} style={botonSecundario}>
          + Nuevo reporte
        </button>
      )}

      <div style={{ marginTop: 24 }}>
        <p style={{ fontSize: 13, color: theme.textSecondary, marginBottom: 10 }}>
          Historial ({reportes.length} {reportes.length === 1 ? "reporte" : "reportes"})
        </p>
        <ReportHistory
          reportes={reportes}
          tipo={dispositivo.tipo}
          onOpenPreviewPdf={(doc) => setSelectedPdfDoc(doc)}
          // Mismo criterio que firestore.rules: quien hizo el reporte o un admin.
          puedeEditar={(r) => esAdmin || r.tecnicoUid === user?.uid}
          onEditar={editarUnReporte}
        />
      </div>

      {selectedPdfDoc && (
        <RiskAnalysisPreviewModal
          document={selectedPdfDoc}
          onClose={() => setSelectedPdfDoc(null)}
        />
      )}
    </div>
  );
}
