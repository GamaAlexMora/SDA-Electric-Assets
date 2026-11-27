import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  serverTimestamp,
  limit,
} from "firebase/firestore";
import { db } from "../../firebase";
import { ESTADO_DEFAULT } from "../../config/estados";

const dispositivosRef = collection(db, "dispositivos");

export async function getDispositivosPorZona(zonaId) {
  const q = query(dispositivosRef, where("zonaId", "==", zonaId));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function getDispositivo(id) {
  const snap = await getDoc(doc(db, "dispositivos", id));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

// Sin límite por defecto: la Lista y los selectores de activos necesitan el
// catálogo completo (antes cortaba en 100 y ocultaba dispositivos sin aviso).
export async function getTodosLosDispositivos(maxResults) {
  const q = maxResults ? query(dispositivosRef, limit(maxResults)) : dispositivosRef;
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function createDispositivo({ zonaId, tipo, nombre, x, y, uid }) {
  const ref = await addDoc(dispositivosRef, {
    zonaId,
    tipo,
    nombre,
    x,
    y,
    estadoActual: ESTADO_DEFAULT,
    caracteristicas: {},
    fotoUrl: null,
    creadoPor: uid,
    creadoEn: serverTimestamp(),
    actualizadoEn: serverTimestamp(),
  });
  return ref.id;
}

export async function updateDispositivo(id, cambios) {
  await updateDoc(doc(db, "dispositivos", id), {
    ...cambios,
    actualizadoEn: serverTimestamp(),
  });
}

export async function deleteDispositivo(id) {
  const reportesSnap = await getDocs(collection(db, "dispositivos", id, "reportes"));
  await Promise.all(reportesSnap.docs.map((r) => deleteDoc(r.ref)));
  await deleteDoc(doc(db, "dispositivos", id));
}
