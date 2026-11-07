import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
} from "firebase/firestore";
import { db } from "../../firebase";

const zonasRef = collection(db, "zonas");

export async function getZonasHijas(zonaPadreId) {
  const q = query(
    zonasRef,
    where("zonaPadreId", "==", zonaPadreId),
    orderBy("orden")
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function getZona(zonaId) {
  const snap = await getDoc(doc(db, "zonas", zonaId));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function getTodasLasZonas() {
  const snap = await getDocs(query(zonasRef, orderBy("nombre")));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}
