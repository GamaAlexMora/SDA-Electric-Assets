import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  limit,
  startAfter,
  onSnapshot,
  writeBatch,
  arrayUnion,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL, deleteObject } from "firebase/storage";
import { db, storage } from "../../firebase";
import { URGENCIAS, TIPOS_TAREA, ESTADOS_TAREA, URGENCIA_DEFAULT, FOTOS_MAX_POR_TAREA } from "../../config/tareas";
import { comprimirImagen } from "../../utils/imagenes";
import { construirReportesDesdeTarea } from "./reportesDesdeTarea";

// Colección `tareas`. Una tarea completada NO se mueve a otra colección:
// queda con estado "completada" (las reglas la congelan) y la pestaña
// Historial la consulta por `completadaEn`. Cada cambio relevante deja un
// registro inmutable en tareas/{id}/eventos para auditoría.
//
// `usuario` en todas las funciones = { uid, nombre } de quien actúa.

const tareasRef = collection(db, "tareas");
const mapDoc = (d) => ({ id: d.id, ...d.data() });

// ─── Helpers de armado ─────────────────────────────────────────

// Arma `asignacion` (lo que se muestra) + `asignadoA` (índice para
// "Mis Tareas" con array-contains-any: "m:<miembroId>" / "e:<equipoId>").
export function construirAsignacion({ modo = "sin_asignar", miembros = [], equipo = null } = {}) {
  if (modo === "personas") {
    if (!miembros.length) throw new Error("Selecciona al menos una persona.");
    return {
      asignacion: {
        modo,
        miembroIds: miembros.map((m) => m.id),
        nombres: miembros.map((m) => m.nombre),
        equipoId: null,
        equipoNombre: null,
      },
      asignadoA: miembros.map((m) => `m:${m.id}`),
    };
  }
  if (modo === "equipo") {
    if (!equipo) throw new Error("Selecciona un equipo.");
    return {
      asignacion: { modo, miembroIds: [], nombres: [], equipoId: equipo.id, equipoNombre: equipo.nombre },
      asignadoA: [`e:${equipo.id}`],
    };
  }
  return {
    asignacion: { modo: "sin_asignar", miembroIds: [], nombres: [], equipoId: null, equipoNombre: null },
    asignadoA: [],
  };
}

// Resúmenes desnormalizados: la tarjeta y el PDF no necesitan releer
// cada dispositivo / DC-85 para mostrar su nombre.
export function resumirDispositivos(dispositivos = []) {
  return {
    dispositivoIds: dispositivos.map((d) => d.id),
    dispositivosResumen: dispositivos.map((d) => ({
      id: d.id,
      nombre: d.nombre ?? "Sin nombre",
      tipo: d.tipo ?? null,
      zonaId: d.zonaId ?? null,
    })),
  };
}

export function resumirAnalisis(analisis = []) {
  return {
    analisisRiesgoIds: analisis.map((a) => a.id),
    analisisResumen: analisis.map((a) => ({
      id: a.id,
      titulo: a.titulo || a.fileName || "DC-85 sin título",
      fileUrl: a.fileUrl ?? null,
    })),
  };
}

function validarBase({ titulo, tipo, urgencia }) {
  if (!titulo?.trim()) throw new Error("El título es obligatorio.");
  if (titulo.trim().length > 200) throw new Error("El título no puede pasar de 200 caracteres.");
  if (!TIPOS_TAREA[tipo]) throw new Error("Tipo de tarea inválido.");
  if (!URGENCIAS[urgencia]) throw new Error("Nivel de urgencia inválido.");
}

function eventoRef(tareaId) {
  return doc(collection(db, "tareas", tareaId, "eventos"));
}

function datosEvento(usuario, tipo, extra = {}) {
  return { tipo, uid: usuario.uid, nombre: usuario.nombre ?? null, fecha: serverTimestamp(), ...extra };
}

// ─── Lecturas ──────────────────────────────────────────────────

export async function getTarea(id) {
  const snap = await getDoc(doc(db, "tareas", id));
  return snap.exists() ? mapDoc(snap) : null;
}

export function suscribirTarea(id, callback, onError) {
  return onSnapshot(doc(db, "tareas", id), (snap) => callback(snap.exists() ? mapDoc(snap) : null), onError);
}

// Kanban: todo lo que no está cerrado.
export function suscribirTareasActivas(callback, onError) {
  const q = query(tareasRef, where("estado", "in", ["pendiente", "en_progreso"]));
  return onSnapshot(q, (snap) => callback(snap.docs.map(mapDoc)), onError);
}

// "Mis Tareas": claves = ["m:<miembroId>", "e:<equipoId>", ...] (máx. 30).
export function suscribirMisTareas(claves, callback, onError) {
  if (!claves.length) {
    callback([]);
    return () => {};
  }
  const q = query(tareasRef, where("asignadoA", "array-contains-any", claves.slice(0, 30)));
  return onSnapshot(q, (snap) => callback(snap.docs.map(mapDoc)), onError);
}

// Agenda semanal / mensual y PDF por rango: [desde, hasta).
export async function getTareasEnRango(desde, hasta) {
  const q = query(
    tareasRef,
    where("fechaProgramada", ">=", Timestamp.fromDate(desde)),
    where("fechaProgramada", "<", Timestamp.fromDate(hasta)),
    orderBy("fechaProgramada")
  );
  const snap = await getDocs(q);
  return snap.docs.map(mapDoc);
}

export function suscribirTareasEnRango(desde, hasta, callback, onError) {
  const q = query(
    tareasRef,
    where("fechaProgramada", ">=", Timestamp.fromDate(desde)),
    where("fechaProgramada", "<", Timestamp.fromDate(hasta)),
    orderBy("fechaProgramada")
  );
  return onSnapshot(q, (snap) => callback(snap.docs.map(mapDoc)), onError);
}

// Historial paginado (más reciente primero). `despuesDe` = último
// DocumentSnapshot de la página anterior.
export async function getHistorial({ pageSize = 25, despuesDe = null } = {}) {
  const partes = [where("estado", "==", "completada"), orderBy("completadaEn", "desc")];
  if (despuesDe) partes.push(startAfter(despuesDe));
  partes.push(limit(pageSize));
  const snap = await getDocs(query(tareasRef, ...partes));
  return {
    tareas: snap.docs.map(mapDoc),
    ultimo: snap.docs.at(-1) ?? null,
    hayMas: snap.docs.length === pageSize,
  };
}

export function suscribirTareasPorDispositivo(dispositivoId, callback, onError) {
  const q = query(tareasRef, where("dispositivoIds", "array-contains", dispositivoId));
  return onSnapshot(q, (snap) => callback(snap.docs.map(mapDoc)), onError);
}

export async function getTareasPorDispositivo(dispositivoId) {
  const snap = await getDocs(query(tareasRef, where("dispositivoIds", "array-contains", dispositivoId)));
  return snap.docs.map(mapDoc);
}

export function suscribirEventos(tareaId, callback, onError) {
  const q = query(collection(db, "tareas", tareaId, "eventos"), orderBy("fecha", "desc"));
  return onSnapshot(q, (snap) => callback(snap.docs.map(mapDoc)), onError);
}

// ─── Escrituras ────────────────────────────────────────────────

// Crea una tarea (correctiva normalmente; las rutinarias las genera
// plantillas.js). `dispositivos` y `analisis` son objetos completos.
export async function createTarea(
  {
    titulo,
    descripcion = "",
    tipo = "correctiva",
    urgencia = URGENCIA_DEFAULT,
    fechaProgramada = new Date(),
    asignacion: entradaAsignacion,
    dispositivos = [],
    analisis = [],
  },
  usuario
) {
  validarBase({ titulo, tipo, urgencia });
  const { asignacion, asignadoA } = construirAsignacion(entradaAsignacion);

  const ref = doc(tareasRef);
  const batch = writeBatch(db);
  batch.set(ref, {
    titulo: titulo.trim(),
    descripcion: descripcion?.trim() ?? "",
    tipo,
    urgencia,
    estado: "pendiente",
    fechaProgramada: Timestamp.fromDate(new Date(fechaProgramada)),
    asignacion,
    asignadoA,
    ...resumirDispositivos(dispositivos),
    ...resumirAnalisis(analisis),
    fotos: [],
    plantillaId: null,
    creadoPor: usuario.uid,
    creadoPorNombre: usuario.nombre ?? null,
    creadoEn: serverTimestamp(),
    actualizadoEn: serverTimestamp(),
    iniciadaEn: null,
    completadaEn: null,
    completadaPor: null,
    notasCierre: null,
  });
  batch.set(eventoRef(ref.id), datosEvento(usuario, "creada", { a: "pendiente" }));
  await batch.commit();
  return ref.id;
}

// Edición desde el formulario. Solo se envían los campos presentes en
// `cambios`; las reglas deciden qué puede tocar cada rol.
export async function updateTarea(tareaId, cambios, usuario) {
  const payload = { actualizadoEn: serverTimestamp() };
  const evento = {};

  if (cambios.titulo !== undefined) {
    if (!cambios.titulo?.trim()) throw new Error("El título es obligatorio.");
    payload.titulo = cambios.titulo.trim();
  }
  if (cambios.descripcion !== undefined) payload.descripcion = cambios.descripcion?.trim() ?? "";
  if (cambios.urgencia !== undefined) {
    if (!URGENCIAS[cambios.urgencia]) throw new Error("Nivel de urgencia inválido.");
    payload.urgencia = cambios.urgencia;
  }
  if (cambios.fechaProgramada !== undefined) {
    payload.fechaProgramada = Timestamp.fromDate(new Date(cambios.fechaProgramada));
  }
  if (cambios.asignacion !== undefined) {
    Object.assign(payload, construirAsignacion(cambios.asignacion));
    evento.asignada = true;
  }
  if (cambios.dispositivos !== undefined) Object.assign(payload, resumirDispositivos(cambios.dispositivos));
  if (cambios.analisis !== undefined) Object.assign(payload, resumirAnalisis(cambios.analisis));

  const batch = writeBatch(db);
  batch.update(doc(db, "tareas", tareaId), payload);
  batch.set(
    eventoRef(tareaId),
    datosEvento(usuario, evento.asignada ? "asignada" : "editada", {
      detalle: evento.asignada ? payload.asignacion.modo : null,
    })
  );
  await batch.commit();
}

// Mueve la tarea entre columnas. Completar registra quién y cuándo
// (las reglas exigen que completadaPor sea quien hace la petición).
// Reabrir una completada solo lo permite un admin.
export async function cambiarEstadoTarea(tarea, estadoNuevo, usuario, { notasCierre = null } = {}) {
  if (!ESTADOS_TAREA[estadoNuevo]) throw new Error("Estado inválido.");
  if (tarea.estado === estadoNuevo) return;

  const payload = { estado: estadoNuevo, actualizadoEn: serverTimestamp() };
  if (estadoNuevo === "en_progreso" && !tarea.iniciadaEn) payload.iniciadaEn = serverTimestamp();
  if (estadoNuevo === "completada") {
    payload.completadaEn = serverTimestamp();
    payload.completadaPor = { uid: usuario.uid, nombre: usuario.nombre ?? null };
    payload.notasCierre = notasCierre?.trim() || null;
  }
  if (tarea.estado === "completada") {
    payload.completadaEn = null;
    payload.completadaPor = null;
  }

  const batch = writeBatch(db);
  batch.update(doc(db, "tareas", tarea.id), payload);
  batch.set(eventoRef(tarea.id), datosEvento(usuario, "estado", { de: tarea.estado, a: estadoNuevo }));
  await batch.commit();
}

// Completar + generar automáticamente un Reporte de Mantenimiento por cada
// activo vinculado (ver reportesDesdeTarea.js). Todo va en UNA escritura
// atómica: o queda la tarea cerrada con sus reportes, o no se guarda nada.
// Devuelve { reportesCreados, activosOmitidos }.
export async function completarTarea(tarea, usuario, { notasCierre = null } = {}) {
  if (tarea.estado === "completada") return { reportesCreados: 0, activosOmitidos: 0 };

  // Activos borrados después de vincularlos: se omiten (escribir en un
  // documento inexistente haría fallar todo el cierre).
  const dispositivoIds = tarea.dispositivoIds ?? [];
  const existentes = await Promise.all(
    dispositivoIds.map(async (id) => ((await getDoc(doc(db, "dispositivos", id))).exists() ? id : null))
  );
  const idsVigentes = existentes.filter(Boolean);

  // deviceIds de cada DC-85 para elegir el que cubre a cada activo.
  const deviceIdsPorAnalisis = {};
  if (idsVigentes.length) {
    await Promise.all(
      (tarea.analisisRiesgoIds ?? []).map(async (id) => {
        try {
          const snap = await getDoc(doc(db, "analisis_riesgos", id));
          if (snap.exists()) deviceIdsPorAnalisis[id] = snap.data().deviceIds ?? [];
        } catch {
          // Sin el detalle se usa el primer DC-85 de la tarea.
        }
      })
    );
  }

  const reportes = construirReportesDesdeTarea(
    { ...tarea, dispositivoIds: idsVigentes },
    usuario,
    { notasCierre, deviceIdsPorAnalisis }
  );

  const batch = writeBatch(db);
  batch.update(doc(db, "tareas", tarea.id), {
    estado: "completada",
    actualizadoEn: serverTimestamp(),
    completadaEn: serverTimestamp(),
    completadaPor: { uid: usuario.uid, nombre: usuario.nombre ?? null },
    notasCierre: notasCierre?.trim() || null,
  });
  batch.set(eventoRef(tarea.id), datosEvento(usuario, "estado", { de: tarea.estado, a: "completada" }));
  for (const { dispositivoId, datos } of reportes) {
    batch.set(doc(collection(db, "dispositivos", dispositivoId, "reportes")), {
      ...datos,
      fecha: serverTimestamp(),
      creadoEn: serverTimestamp(),
    });
    batch.update(doc(db, "dispositivos", dispositivoId), {
      estadoActual: datos.estadoResultante,
      actualizadoEn: serverTimestamp(),
    });
  }
  if (reportes.length) {
    batch.set(eventoRef(tarea.id), datosEvento(usuario, "reporte", { detalle: `${reportes.length} reporte(s) de mantenimiento` }));
  }
  await batch.commit();
  return { reportesCreados: reportes.length, activosOmitidos: dispositivoIds.length - idsVigentes.length };
}

// ─── Fotos de evidencia ────────────────────────────────────────

export async function subirFotoTarea(tarea, file, usuario) {
  if ((tarea.fotos?.length ?? 0) >= FOTOS_MAX_POR_TAREA) {
    throw new Error(`Máximo ${FOTOS_MAX_POR_TAREA} fotos por tarea.`);
  }
  const { blob, ancho, alto } = await comprimirImagen(file);
  const path = `tareas/${tarea.id}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.jpg`;
  const archivoRef = ref(storage, path);
  await uploadBytes(archivoRef, blob, {
    contentType: "image/jpeg",
    customMetadata: { subidoPor: usuario.uid },
  });
  const url = await getDownloadURL(archivoRef);

  const foto = {
    path,
    url,
    nombre: file.name ?? null,
    ancho,
    alto,
    subidaPorUid: usuario.uid,
    subidaPorNombre: usuario.nombre ?? null,
    // serverTimestamp() no está permitido dentro de arrays.
    subidaEn: Timestamp.now(),
  };
  const batch = writeBatch(db);
  batch.update(doc(db, "tareas", tarea.id), { fotos: arrayUnion(foto), actualizadoEn: serverTimestamp() });
  batch.set(eventoRef(tarea.id), datosEvento(usuario, "foto", { detalle: "agregada" }));
  await batch.commit();
  return foto;
}

export async function eliminarFotoTarea(tarea, foto, usuario) {
  const restantes = (tarea.fotos ?? []).filter((f) => f.path !== foto.path);
  const batch = writeBatch(db);
  batch.update(doc(db, "tareas", tarea.id), { fotos: restantes, actualizadoEn: serverTimestamp() });
  batch.set(eventoRef(tarea.id), datosEvento(usuario, "foto", { detalle: "eliminada" }));
  await batch.commit();
  try {
    await deleteObject(ref(storage, foto.path));
  } catch (err) {
    // El registro ya no apunta al archivo; un huérfano en Storage no rompe nada.
    console.warn("No se pudo borrar la foto de Storage:", err);
  }
}

// Solo administradores (reglas). Borra fotos, bitácora y la tarea.
export async function deleteTarea(tarea) {
  await Promise.allSettled((tarea.fotos ?? []).map((f) => deleteObject(ref(storage, f.path))));
  const eventos = await getDocs(collection(db, "tareas", tarea.id, "eventos"));
  const batch = writeBatch(db);
  eventos.docs.forEach((e) => batch.delete(e.ref));
  batch.delete(doc(db, "tareas", tarea.id));
  await batch.commit();
}
