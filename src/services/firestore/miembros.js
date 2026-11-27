import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  writeBatch,
  arrayRemove,
  serverTimestamp,
  limit,
} from "firebase/firestore";
import { initializeApp, deleteApp } from "firebase/app";
import { getAuth, connectAuthEmulator, createUserWithEmailAndPassword, signOut } from "firebase/auth";
import { db, firebaseConfig, USANDO_EMULADORES } from "../../firebase";

// `miembros` = integrantes del equipo de mantenimiento. No todos inician
// sesión: los que sí tienen `uid` (cuenta de Firebase Auth) y su
// /usuarios/{uid} apunta de vuelta con `miembroId`.

const miembrosRef = collection(db, "miembros");

const mapDoc = (d) => ({ id: d.id, ...d.data() });

export function suscribirMiembros(callback, onError) {
  const q = query(miembrosRef, orderBy("nombre"));
  return onSnapshot(q, (snap) => callback(snap.docs.map(mapDoc)), onError);
}

export async function getMiembros() {
  const snap = await getDocs(query(miembrosRef, orderBy("nombre")));
  return snap.docs.map(mapDoc);
}

export async function getMiembro(id) {
  const snap = await getDoc(doc(db, "miembros", id));
  return snap.exists() ? mapDoc(snap) : null;
}

export async function getMiembroPorUid(uid) {
  const snap = await getDocs(query(miembrosRef, where("uid", "==", uid), limit(1)));
  return snap.empty ? null : mapDoc(snap.docs[0]);
}

function validarMiembro({ nombre }) {
  if (!nombre?.trim()) throw new Error("El nombre es obligatorio.");
}

export async function createMiembro({ nombre, puesto, telefono, email }) {
  validarMiembro({ nombre });
  const ref = await addDoc(miembrosRef, {
    nombre: nombre.trim(),
    puesto: puesto?.trim() || null,
    telefono: telefono?.trim() || null,
    email: email?.trim() || null,
    uid: null,
    equipoIds: [],
    activo: true,
    creadoEn: serverTimestamp(),
    actualizadoEn: serverTimestamp(),
  });
  return ref.id;
}

export async function updateMiembro(id, { nombre, puesto, telefono, email, activo }) {
  const cambios = { actualizadoEn: serverTimestamp() };
  if (nombre !== undefined) {
    validarMiembro({ nombre });
    cambios.nombre = nombre.trim();
  }
  if (puesto !== undefined) cambios.puesto = puesto?.trim() || null;
  if (telefono !== undefined) cambios.telefono = telefono?.trim() || null;
  if (email !== undefined) cambios.email = email?.trim() || null;
  if (activo !== undefined) cambios.activo = Boolean(activo);

  // Si tiene cuenta, el nombre del perfil (el que queda en "completada por")
  // se mantiene igual al de la ficha.
  const miembro = cambios.nombre ? await getMiembro(id) : null;
  if (miembro?.uid) {
    const batch = writeBatch(db);
    batch.update(doc(db, "miembros", id), cambios);
    batch.update(doc(db, "usuarios", miembro.uid), { nombre: cambios.nombre, actualizadoEn: serverTimestamp() });
    await batch.commit();
  } else {
    await updateDoc(doc(db, "miembros", id), cambios);
  }
}

// Elimina la ficha del miembro y lo saca de sus equipos. Si tenía cuenta,
// la cuenta se desactiva (desde el navegador no se puede borrar un usuario
// de Firebase Auth; las reglas bloquean cuentas con activo == false).
// Las tareas ya asignadas conservan su nombre desnormalizado.
export async function deleteMiembro(id) {
  const miembro = await getMiembro(id);
  if (!miembro) return;
  const batch = writeBatch(db);
  for (const equipoId of miembro.equipoIds ?? []) {
    batch.update(doc(db, "equipos", equipoId), {
      miembroIds: arrayRemove(id),
      actualizadoEn: serverTimestamp(),
    });
  }
  const lideres = await getDocs(query(collection(db, "equipos"), where("liderId", "==", id)));
  for (const e of lideres.docs) {
    batch.update(e.ref, { liderId: null, actualizadoEn: serverTimestamp() });
  }
  if (miembro.uid) {
    batch.set(
      doc(db, "usuarios", miembro.uid),
      { activo: false, miembroId: null, actualizadoEn: serverTimestamp() },
      { merge: true }
    );
  }
  batch.delete(doc(db, "miembros", id));
  await batch.commit();
}

// Crea una cuenta de acceso (correo/contraseña) para un miembro existente.
// Usa una instancia secundaria de Firebase para que el admin NO pierda su
// propia sesión (createUserWithEmailAndPassword inicia sesión con la
// cuenta nueva en la instancia donde se llama).
export async function crearCuentaParaMiembro(miembroId, { email, password, rol = "tecnico" }) {
  if (!["tecnico", "administrador"].includes(rol)) throw new Error("Rol inválido.");
  if (!email?.trim()) throw new Error("El correo es obligatorio.");
  if (!password || password.length < 6) throw new Error("La contraseña debe tener al menos 6 caracteres.");

  const miembro = await getMiembro(miembroId);
  if (!miembro) throw new Error("El miembro no existe.");
  if (miembro.uid) throw new Error("Este miembro ya tiene una cuenta.");

  const appSecundaria = initializeApp(firebaseConfig, `alta-cuenta-${Date.now()}`);
  try {
    const authSecundaria = getAuth(appSecundaria);
    if (USANDO_EMULADORES) connectAuthEmulator(authSecundaria, "http://127.0.0.1:9099", { disableWarnings: true });
    const cred = await createUserWithEmailAndPassword(authSecundaria, email.trim(), password);
    await signOut(authSecundaria);

    const batch = writeBatch(db);
    batch.set(doc(db, "usuarios", cred.user.uid), {
      nombre: miembro.nombre,
      email: email.trim(),
      rol,
      miembroId,
      activo: true,
      actualizadoEn: serverTimestamp(),
    });
    batch.update(doc(db, "miembros", miembroId), {
      uid: cred.user.uid,
      email: email.trim(),
      actualizadoEn: serverTimestamp(),
    });
    await batch.commit();
    return cred.user.uid;
  } finally {
    await deleteApp(appSecundaria);
  }
}

// ─── Cuentas de acceso (/usuarios) — lectura solo para admin ───

export function suscribirUsuarios(callback, onError) {
  return onSnapshot(collection(db, "usuarios"), (snap) => callback(snap.docs.map(mapDoc)), onError);
}

// Vincula una cuenta que ya existía (p. ej. técnicos dados de alta antes
// de este módulo desde la consola de Firebase) con una ficha de miembro.
export async function vincularCuentaAMiembro(miembroId, uid) {
  const [miembro, cuentaSnap] = await Promise.all([getMiembro(miembroId), getDoc(doc(db, "usuarios", uid))]);
  if (!miembro) throw new Error("El miembro no existe.");
  if (miembro.uid) throw new Error("Este miembro ya tiene una cuenta vinculada.");
  if (!cuentaSnap.exists()) throw new Error("La cuenta no existe.");
  if (cuentaSnap.data().miembroId) throw new Error("Esa cuenta ya está vinculada a otro miembro.");

  const batch = writeBatch(db);
  batch.update(doc(db, "usuarios", uid), { miembroId, actualizadoEn: serverTimestamp() });
  batch.update(doc(db, "miembros", miembroId), {
    uid,
    email: miembro.email || cuentaSnap.data().email || null,
    actualizadoEn: serverTimestamp(),
  });
  await batch.commit();
}

// Crea la ficha de miembro a partir de una cuenta existente sin ficha.
export async function crearMiembroDesdeCuenta(cuenta) {
  if (cuenta.miembroId) throw new Error("Esa cuenta ya tiene ficha de miembro.");
  const ref = doc(miembrosRef);
  const batch = writeBatch(db);
  batch.set(ref, {
    nombre: cuenta.nombre || cuenta.email || "Sin nombre",
    puesto: null,
    telefono: null,
    email: cuenta.email ?? null,
    uid: cuenta.id,
    equipoIds: [],
    activo: true,
    creadoEn: serverTimestamp(),
    actualizadoEn: serverTimestamp(),
  });
  batch.set(doc(db, "usuarios", cuenta.id), { miembroId: ref.id, actualizadoEn: serverTimestamp() }, { merge: true });
  await batch.commit();
  return ref.id;
}

// Activa / desactiva el acceso de la cuenta vinculada a un miembro.
export async function setCuentaActiva(uid, activo) {
  await updateDoc(doc(db, "usuarios", uid), { activo: Boolean(activo), actualizadoEn: serverTimestamp() });
}

export async function setRolCuenta(uid, rol) {
  if (!["tecnico", "administrador"].includes(rol)) throw new Error("Rol inválido.");
  await updateDoc(doc(db, "usuarios", uid), { rol, actualizadoEn: serverTimestamp() });
}
