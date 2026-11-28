import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  orderBy,
  onSnapshot,
  writeBatch,
  arrayUnion,
  arrayRemove,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../../firebase";

// `equipos`: grupos de trabajo con un líder y sus miembros (ids de la
// colección `miembros`). Cada miembro guarda `equipoIds` desnormalizado,
// que es lo que usan "Mis Tareas" y las reglas de Firestore; este servicio
// mantiene ambos lados sincronizados en un mismo batch.

const equiposRef = collection(db, "equipos");
const mapDoc = (d) => ({ id: d.id, ...d.data() });

export function suscribirEquipos(callback, onError) {
  return onSnapshot(query(equiposRef, orderBy("nombre")), (snap) => callback(snap.docs.map(mapDoc)), onError);
}

export async function getEquipos() {
  const snap = await getDocs(query(equiposRef, orderBy("nombre")));
  return snap.docs.map(mapDoc);
}

export async function getEquipo(id) {
  const snap = await getDoc(doc(db, "equipos", id));
  return snap.exists() ? mapDoc(snap) : null;
}

function normalizar({ nombre, descripcion, liderId, miembroIds }) {
  if (!nombre?.trim()) throw new Error("El nombre del equipo es obligatorio.");
  const ids = [...new Set(miembroIds ?? [])];
  // El líder siempre forma parte del equipo.
  if (liderId && !ids.includes(liderId)) ids.push(liderId);
  return {
    nombre: nombre.trim(),
    descripcion: descripcion?.trim() || null,
    liderId: liderId || null,
    miembroIds: ids,
  };
}

export async function createEquipo(datos) {
  const equipo = normalizar(datos);
  const ref = doc(equiposRef);
  const batch = writeBatch(db);
  batch.set(ref, { ...equipo, activo: true, creadoEn: serverTimestamp(), actualizadoEn: serverTimestamp() });
  for (const miembroId of equipo.miembroIds) {
    batch.update(doc(db, "miembros", miembroId), { equipoIds: arrayUnion(ref.id) });
  }
  await batch.commit();
  return ref.id;
}

export async function updateEquipo(id, datos) {
  const anterior = await getEquipo(id);
  if (!anterior) throw new Error("El equipo no existe.");
  const equipo = normalizar(datos);
  const antes = new Set(anterior.miembroIds ?? []);
  const despues = new Set(equipo.miembroIds);

  const batch = writeBatch(db);
  batch.update(doc(db, "equipos", id), { ...equipo, actualizadoEn: serverTimestamp() });
  for (const m of despues) if (!antes.has(m)) batch.update(doc(db, "miembros", m), { equipoIds: arrayUnion(id) });
  for (const m of antes) if (!despues.has(m)) batch.update(doc(db, "miembros", m), { equipoIds: arrayRemove(id) });
  await batch.commit();
}

// Las tareas ya asignadas a este equipo conservan `equipoNombre`
// desnormalizado, pero dejan de aparecer en "Mis Tareas" de sus miembros.
export async function deleteEquipo(id) {
  const equipo = await getEquipo(id);
  if (!equipo) return;
  const batch = writeBatch(db);
  for (const m of equipo.miembroIds ?? []) batch.update(doc(db, "miembros", m), { equipoIds: arrayRemove(id) });
  batch.delete(doc(db, "equipos", id));
  await batch.commit();
}
