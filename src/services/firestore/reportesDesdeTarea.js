// Adaptador Tarea → Reporte de Mantenimiento.
//
// Al completar una tarea con activos vinculados se genera un reporte por
// cada dispositivo en dispositivos/{id}/reportes, con el MISMO esquema que
// los reportes manuales (ver reportes.js / ReportHistory.jsx) más un campo
// extra `origen` que los identifica. Funciones puras: no escriben nada.

import { textoAsignacion } from "../../components/tareas/textoAsignacion";

// Al cerrar una tarea el activo queda "optimo"; si no es así se corrige
// desde la ficha del dispositivo (Características → Estado).
export const ESTADO_RESULTANTE_TAREA = "optimo";
const NOMBRE_DC85_DEFAULT = "DC-85_Analisis.pdf";

function descripcionReporte(tarea, notasCierre) {
  const trabajo =
    notasCierre?.trim() || tarea.descripcion?.trim() || "Completado desde el panel de Tareas.";
  return `[Tarea] ${tarea.titulo} — Trabajo realizado: ${trabajo}`;
}

// La tarea puede tener varios DC-85 y el reporte admite uno: se prefiere
// el que cubre a ese dispositivo; si ninguno lo cubre, el primero.
function analisisParaDispositivo(analisisResumen, dispositivoId, deviceIdsPorAnalisis) {
  if (!analisisResumen?.length) return null;
  const elegido =
    analisisResumen.find((a) => deviceIdsPorAnalisis?.[a.id]?.includes(dispositivoId)) ?? analisisResumen[0];
  return {
    id: elegido.id,
    titulo: elegido.titulo || "Sin título",
    fileName: elegido.fileName || NOMBRE_DC85_DEFAULT,
    fileUrl: elegido.fileUrl ?? null,
  };
}

function fotosParaReporte(fotos) {
  // Mismas fotos de Storage (no se duplican archivos).
  return (fotos ?? []).map((f) => ({
    url: f.url,
    path: f.path,
    subidaPorNombre: f.subidaPorNombre ?? null,
    subidaEn: f.subidaEn ?? null,
  }));
}

/**
 * @param tarea      tarea tal como está en Firestore (con dispositivoIds, fotos, analisisResumen…)
 * @param usuario    { uid, nombre } de quien la completa
 * @param opciones   { notasCierre, deviceIdsPorAnalisis: { [analisisId]: string[] } }
 * @returns [{ dispositivoId, datos }]  `datos` sin fecha: la pone quien escribe (hora del servidor).
 */
export function construirReportesDesdeTarea(tarea, usuario, { notasCierre = null, deviceIdsPorAnalisis = {} } = {}) {
  const dispositivoIds = tarea.dispositivoIds ?? [];
  if (!dispositivoIds.length) return [];

  const comun = {
    tecnicoUid: usuario.uid,
    tecnicoNombre: usuario.nombre ?? null,
    descripcion: descripcionReporte(tarea, notasCierre),
    estadoResultante: ESTADO_RESULTANTE_TAREA,
    repuestos: [],
    costoTotal: null,
    fotos: fotosParaReporte(tarea.fotos),
    origen: {
      tipo: "tarea",
      tareaId: tarea.id,
      titulo: tarea.titulo,
      tipoTarea: tarea.tipo ?? null,
      urgencia: tarea.urgencia ?? null,
      asignadoA: textoAsignacion(tarea),
      analisisIds: tarea.analisisRiesgoIds ?? [],
    },
  };

  return dispositivoIds.map((dispositivoId) => ({
    dispositivoId,
    datos: {
      ...comun,
      analisisRiesgo: analisisParaDispositivo(tarea.analisisResumen, dispositivoId, deviceIdsPorAnalisis),
    },
  }));
}
