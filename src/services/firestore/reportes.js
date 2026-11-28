import {
  collection,
  getDocs,
  addDoc,
  query,
  orderBy,
  serverTimestamp,
  doc,
  writeBatch,
  arrayUnion,
} from "firebase/firestore";
import { db } from "../../firebase";
import { updateDispositivo } from "./dispositivos";
import { claveFecha } from "../../utils/fechas";

function reportesRef(dispositivoId) {
  return collection(db, "dispositivos", dispositivoId, "reportes");
}

export async function getReportes(dispositivoId) {
  const q = query(reportesRef(dispositivoId), orderBy("fecha", "desc"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function createReporte(
  dispositivoId,
  {
    descripcion,
    estadoResultante,
    tecnicoUid,
    tecnicoNombre,
    repuestos,
    costoTotal,
    caracteristicasActuales,
    camposAActualizar,
    analisisRiesgo,
  }
) {
  const ref = await addDoc(reportesRef(dispositivoId), {
    fecha: serverTimestamp(),
    tecnicoUid,
    tecnicoNombre,
    descripcion,
    estadoResultante,
    repuestos: repuestos ?? [],
    costoTotal: costoTotal ?? null,
    fotos: [],
    analisisRiesgo: analisisRiesgo ? {
      id: analisisRiesgo.id,
      titulo: analisisRiesgo.titulo || analisisRiesgo.fileName || "Sin título",
      fileName: analisisRiesgo.fileName || "DC-85_Analisis.pdf",
      fileUrl: analisisRiesgo.fileUrl,
    } : null,
    creadoEn: serverTimestamp(),
  });

  const cambios = { estadoActual: estadoResultante };
  if (camposAActualizar?.length) {
    const hoy = new Date().toISOString().slice(0, 10);
    const nuevasCaracteristicas = { ...caracteristicasActuales };
    for (const key of camposAActualizar) nuevasCaracteristicas[key] = hoy;
    cambios.caracteristicas = nuevasCaracteristicas;
  }
  await updateDispositivo(dispositivoId, cambios);

  return ref.id;
}

// Edición posterior de un reporte (quien lo hizo o un admin, ver reglas):
// corrige la descripción y, opcionalmente, pone a la FECHA DEL REPORTE las
// fechas de características marcadas (p. ej. "último mantenimiento").
// Reporte y dispositivo se actualizan en una sola escritura.
export async function editarReporte(
  dispositivoId,
  reporte,
  { descripcion, camposAActualizar = [], caracteristicasActuales = {} },
  usuario
) {
  if (!descripcion?.trim()) throw new Error("La descripción es obligatoria.");
  const batch = writeBatch(db);
  const cambiosReporte = {
    descripcion: descripcion.trim(),
    editadoEn: serverTimestamp(),
    editadoPor: { uid: usuario.uid, nombre: usuario.nombre ?? null },
  };
  if (camposAActualizar.length) {
    const base = reporte.fecha?.toDate ? reporte.fecha.toDate() : new Date();
    const fechaReporte = claveFecha(base);
    const nuevas = { ...caracteristicasActuales };
    for (const key of camposAActualizar) nuevas[key] = fechaReporte;
    cambiosReporte.camposActualizados = arrayUnion(...camposAActualizar);
    batch.update(doc(db, "dispositivos", dispositivoId), {
      caracteristicas: nuevas,
      actualizadoEn: serverTimestamp(),
    });
  }
  batch.update(doc(db, "dispositivos", dispositivoId, "reportes", reporte.id), cambiosReporte);
  await batch.commit();
}
