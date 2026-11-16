import {
  collection,
  getDocs,
  addDoc,
  query,
  orderBy,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../../firebase";
import { updateDispositivo } from "./dispositivos";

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
      fileName: analisisRiesgo.fileName || "DC-83_Analisis.pdf",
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
