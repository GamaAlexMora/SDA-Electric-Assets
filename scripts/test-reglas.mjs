// Uso: npm run test:reglas
//   (con `npm run emuladores` corriendo y `npm run seed:emu` recién ejecutado)
//
// Verifica firestore.rules y storage.rules contra el Emulator Suite usando
// las cuentas de prueba: cada caso declara si DEBE permitirse o rechazarse.
// Solo habla con los emuladores (proyecto demo-*), nunca con producción.
// Modifica datos de prueba: vuelve a correr seed:emu antes de repetirlo.

import { initializeApp } from "firebase/app";
import {
  getAuth,
  connectAuthEmulator,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
} from "firebase/auth";
import {
  getFirestore,
  connectFirestoreEmulator,
  setLogLevel,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  addDoc,
  writeBatch,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";
import { getStorage, connectStorageEmulator, ref, uploadBytes, deleteObject } from "firebase/storage";

const PROYECTO = "demo-sda-electric-assets";
const PASSWORD = "prueba123";
const config = {
  apiKey: "demo-api-key",
  projectId: PROYECTO,
  storageBucket: `${PROYECTO}.appspot.com`,
  appId: "demo-app-id",
};

let n = 0;
async function sesion(email, { crear = false } = {}) {
  const app = initializeApp(config, `test-${n++}`);
  const auth = getAuth(app);
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  const db = getFirestore(app);
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
  const storage = getStorage(app);
  connectStorageEmulator(storage, "127.0.0.1", 9199);
  const cred = crear
    ? await createUserWithEmailAndPassword(auth, email, PASSWORD)
    : await signInWithEmailAndPassword(auth, email, PASSWORD);
  return { db, storage, uid: cred.user.uid };
}

const resultados = [];
async function caso(nombre, debePermitir, fn) {
  let permitido;
  let detalle = "";
  try {
    await fn();
    permitido = true;
  } catch (err) {
    permitido = false;
    detalle = err.code ?? err.message;
    if (!/permission|unauthorized|denied/i.test(detalle)) detalle = `ERROR INESPERADO: ${detalle}`;
  }
  const ok = permitido === debePermitir && !detalle.startsWith("ERROR INESPERADO");
  resultados.push(ok);
  console.log(`${ok ? "✔" : "✘"} ${nombre}  →  ${permitido ? "permitido" : "rechazado"}${ok ? "" : `  (${detalle || "se esperaba rechazo"})`}`);
}

const sinAsignar = {
  asignacion: { modo: "sin_asignar", miembroIds: [], nombres: [], equipoId: null, equipoNombre: null },
  asignadoA: [],
};

function tareaNueva(uid, extra = {}) {
  return {
    titulo: "Prueba de reglas",
    descripcion: "",
    tipo: "correctiva",
    urgencia: "media",
    estado: "pendiente",
    fechaProgramada: Timestamp.now(),
    ...sinAsignar,
    dispositivoIds: [],
    dispositivosResumen: [],
    analisisRiesgoIds: [],
    analisisResumen: [],
    fotos: [],
    plantillaId: null,
    creadoPor: uid,
    creadoPorNombre: "test",
    creadoEn: serverTimestamp(),
    actualizadoEn: serverTimestamp(),
    iniciadaEn: null,
    completadaEn: null,
    completadaPor: null,
    notasCierre: null,
    ...extra,
  };
}

// Los rechazos esperados no deben ensuciar la salida con logs del SDK.
setLogLevel("silent");

const PNG = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);

async function main() {
  const admin = await sesion("admin@sda.test");
  const tec = await sesion("tecnico@sda.test"); // m-tecnico, equipo eq-electricos
  const tec2 = await sesion("tecnico2@sda.test"); // m-tecnico2, sin equipo

  console.log("\n— Panel de Personal (solo admin) —");
  await caso("admin crea un miembro", true, () =>
    addDoc(collection(admin.db, "miembros"), { nombre: "Nuevo", equipoIds: [], uid: null, activo: true })
  );
  await caso("técnico NO crea miembros", false, () =>
    addDoc(collection(tec.db, "miembros"), { nombre: "Intruso", equipoIds: [], uid: null, activo: true })
  );
  await caso("técnico NO edita equipos", false, () =>
    updateDoc(doc(tec.db, "equipos/eq-electricos"), { nombre: "Hackeado" })
  );
  await caso("técnico NO crea plantillas", false, () =>
    addDoc(collection(tec.db, "plantillas_mantenimiento"), { titulo: "x", activa: true })
  );
  await caso("técnico SÍ lee equipos y miembros", true, async () => {
    await getDocs(collection(tec.db, "equipos"));
    await getDocs(collection(tec.db, "miembros"));
  });
  await caso("técnico NO lee el perfil de otro usuario", false, () => getDoc(doc(tec.db, `usuarios/${admin.uid}`)));
  await caso("técnico NO lista las cuentas (/usuarios)", false, () => getDocs(collection(tec.db, "usuarios")));
  await caso("admin SÍ lista las cuentas (/usuarios)", true, () => getDocs(collection(admin.db, "usuarios")));
  await caso("técnico NO se cambia el rol a sí mismo", false, () =>
    updateDoc(doc(tec.db, `usuarios/${tec.uid}`), { rol: "administrador" })
  );

  console.log("\n— Crear tareas —");
  await caso("admin crea tarea asignada a una persona", true, () =>
    setDoc(
      doc(admin.db, "tareas/t-test-admin"),
      tareaNueva(admin.uid, {
        asignacion: { modo: "personas", miembroIds: ["m-tecnico2"], nombres: ["Técnico Dos"], equipoId: null, equipoNombre: null },
        asignadoA: ["m:m-tecnico2"],
      })
    )
  );
  await caso("técnico crea correctiva sin asignar", true, () => setDoc(doc(tec.db, "tareas/t-test-tec"), tareaNueva(tec.uid)));
  await caso("técnico NO crea tarea ya asignada", false, () =>
    setDoc(
      doc(tec.db, "tareas/t-test-tec-asig"),
      tareaNueva(tec.uid, {
        asignacion: { modo: "personas", miembroIds: ["m-tecnico"], nombres: ["x"], equipoId: null, equipoNombre: null },
        asignadoA: ["m:m-tecnico"],
      })
    )
  );
  await caso("técnico NO crea tarea a nombre de otro", false, () =>
    setDoc(doc(tec.db, "tareas/t-test-suplanta"), tareaNueva(admin.uid))
  );
  await caso("técnico NO crea tarea ya completada", false, () =>
    setDoc(doc(tec.db, "tareas/t-test-cerrada"), tareaNueva(tec.uid, { estado: "completada" }))
  );

  console.log("\n— Rutinas generadas desde el panel —");
  const rutina = {
    tipo: "rutinaria",
    plantillaId: "rutina-tableros",
    titulo: "Inspección semanal de tableros",
    urgencia: "media",
    asignacion: { modo: "equipo", miembroIds: [], nombres: [], equipoId: "eq-electricos", equipoNombre: "Cuadrilla Eléctrica" },
    asignadoA: ["e:eq-electricos"],
  };
  await caso("técnico genera ocurrencia fiel de una rutina", true, () =>
    setDoc(doc(tec.db, "tareas/rutina-tableros_2099-01-05"), tareaNueva(tec.uid, rutina))
  );
  await caso("técnico NO genera rutina con asignación alterada", false, () =>
    setDoc(doc(tec.db, "tareas/rutina-tableros_2099-01-12"), tareaNueva(tec.uid, { ...rutina, asignadoA: ["m:m-tecnico"] }))
  );
  await caso("técnico NO genera rutina con id arbitrario", false, () =>
    setDoc(doc(tec.db, "tareas/cualquier-id"), tareaNueva(tec.uid, rutina))
  );

  console.log("\n— Actualizar tareas (técnico) —");
  await caso("técnico mueve a En Progreso una tarea asignada a él", true, () =>
    updateDoc(doc(tec.db, "tareas/t-led-pasillo"), { estado: "en_progreso", actualizadoEn: serverTimestamp() })
  );
  await caso("técnico actualiza una tarea de su EQUIPO", true, () =>
    updateDoc(doc(tec.db, "tareas/rutina-tableros_2099-01-05"), {
      estado: "en_progreso",
      iniciadaEn: serverTimestamp(),
      actualizadoEn: serverTimestamp(),
    })
  );
  await caso("técnico NO toca una tarea asignada a otra persona", false, () =>
    updateDoc(doc(tec.db, "tareas/t-comedor"), { estado: "en_progreso" })
  );
  await caso("técnico NO toma tareas sin asignar ajenas", false, () =>
    updateDoc(doc(tec2.db, "tareas/t-reflector-norte"), { estado: "en_progreso" })
  );
  await caso("técnico NO se reasigna tareas", false, () =>
    updateDoc(doc(tec.db, "tareas/t-led-pasillo"), { asignadoA: ["m:m-tecnico", "m:m-tecnico2"] })
  );
  await caso("técnico NO cambia el título de una tarea que no creó", false, () =>
    updateDoc(doc(tec.db, "tareas/t-led-pasillo"), { titulo: "otro" })
  );
  await caso("técnico SÍ corrige el título de su propia correctiva", true, () =>
    updateDoc(doc(tec.db, "tareas/t-test-tec"), { titulo: "Título corregido", actualizadoEn: serverTimestamp() })
  );
  await caso("técnico NO completa a nombre de otro", false, () =>
    updateDoc(doc(tec.db, "tareas/t-led-pasillo"), {
      estado: "completada",
      completadaEn: serverTimestamp(),
      completadaPor: { uid: admin.uid, nombre: "otro" },
    })
  );
  await caso("técnico NO completa con fecha falsa", false, () =>
    updateDoc(doc(tec.db, "tareas/t-led-pasillo"), {
      estado: "completada",
      completadaEn: Timestamp.fromDate(new Date(2020, 0, 1)),
      completadaPor: { uid: tec.uid, nombre: "Técnico Prueba" },
    })
  );
  await caso("técnico completa su tarea correctamente", true, () =>
    updateDoc(doc(tec.db, "tareas/t-led-pasillo"), {
      estado: "completada",
      completadaEn: serverTimestamp(),
      completadaPor: { uid: tec.uid, nombre: "Técnico Prueba" },
      notasCierre: "Driver reemplazado",
      actualizadoEn: serverTimestamp(),
    })
  );
  await caso("técnico NO edita una tarea completada (auditoría)", false, () =>
    updateDoc(doc(tec.db, "tareas/t-led-pasillo"), { notasCierre: "cambio posterior" })
  );
  await caso("técnico NO borra tareas", false, () => deleteDoc(doc(tec.db, "tareas/t-test-tec")));
  await caso("admin reabre una tarea completada", true, () =>
    updateDoc(doc(admin.db, "tareas/t-planta"), { estado: "pendiente", completadaEn: null, completadaPor: null })
  );
  await caso("admin borra una tarea", true, () => deleteDoc(doc(admin.db, "tareas/t-test-admin")));

  console.log("\n— Bitácora de eventos —");
  let eventoId;
  await caso("técnico registra un evento firmado por él", true, async () => {
    const r = await addDoc(collection(tec.db, "tareas/t-test-tec/eventos"), {
      tipo: "estado",
      uid: tec.uid,
      fecha: serverTimestamp(),
    });
    eventoId = r.id;
  });
  await caso("técnico NO registra eventos a nombre de otro", false, () =>
    addDoc(collection(tec.db, "tareas/t-test-tec/eventos"), { tipo: "estado", uid: admin.uid, fecha: serverTimestamp() })
  );
  await caso("nadie edita un evento (ni admin)", false, () =>
    updateDoc(doc(admin.db, `tareas/t-test-tec/eventos/${eventoId}`), { tipo: "otro" })
  );

  console.log("\n— DC-85 (corrección 4) —");
  await caso("técnico NO edita un DC-85 que no subió", false, () =>
    updateDoc(doc(tec.db, "analisis_riesgos/dc85-tableros"), { titulo: "cambiado" })
  );
  await caso("técnico crea DC-85 propio", true, () =>
    setDoc(doc(tec.db, "analisis_riesgos/dc85-test"), {
      titulo: "DC-85 prueba",
      deviceIds: [],
      subidoPor: tec.uid,
      fileName: "x.pdf",
      fileUrl: "about:blank",
    })
  );
  await caso("técnico edita el título de su propio DC-85", true, () =>
    updateDoc(doc(tec.db, "analisis_riesgos/dc85-test"), { titulo: "DC-85 prueba v2", actualizadoEn: serverTimestamp() })
  );
  await caso("técnico NO cambia el archivo de su DC-85", false, () =>
    updateDoc(doc(tec.db, "analisis_riesgos/dc85-test"), { fileUrl: "https://malicioso" })
  );
  await caso("admin edita cualquier DC-85", true, () =>
    updateDoc(doc(admin.db, "analisis_riesgos/dc85-tableros"), { titulo: "DC-85 Tableros (rev)" })
  );

  console.log("\n— Storage: fotos de tareas y PDFs —");
  const fotoTec = ref(tec.storage, "tareas/t-test-tec/foto-tec.jpg");
  await caso("técnico sube una foto firmada", true, () =>
    uploadBytes(fotoTec, PNG, { contentType: "image/jpeg", customMetadata: { subidoPor: tec.uid } })
  );
  await caso("técnico NO sube un PDF como foto", false, () =>
    uploadBytes(ref(tec.storage, "tareas/t-test-tec/doc.pdf"), PNG, {
      contentType: "application/pdf",
      customMetadata: { subidoPor: tec.uid },
    })
  );
  await caso("técnico NO sube foto firmada por otro", false, () =>
    uploadBytes(ref(tec.storage, "tareas/t-test-tec/x.jpg"), PNG, {
      contentType: "image/jpeg",
      customMetadata: { subidoPor: admin.uid },
    })
  );
  await caso("otro técnico NO borra la foto ajena", false, () =>
    deleteObject(ref(tec2.storage, "tareas/t-test-tec/foto-tec.jpg"))
  );
  await caso("autor borra su propia foto", true, () => deleteObject(fotoTec));

  // Admin definido SOLO por /usuarios (sin Custom Claim): antes de la
  // corrección 4 no podía borrar PDFs de DC-85 en Storage.
  const pdfPath = "analisis_riesgos/prueba.pdf";
  await caso("técnico sube un PDF de DC-85", true, () =>
    uploadBytes(ref(tec.storage, pdfPath), PNG, { contentType: "application/pdf" })
  );
  await caso("técnico NO borra PDFs de DC-85", false, () => deleteObject(ref(tec.storage, pdfPath)));
  const correoAdmin2 = `admin-solo-doc-${Date.now()}@sda.test`;
  const admin2 = await sesion(correoAdmin2, { crear: true });
  await setDoc(doc(admin.db, `usuarios/${admin2.uid}`), { rol: "administrador", email: correoAdmin2, activo: true });
  await caso("admin sin Custom Claim (solo /usuarios) borra un PDF", true, () =>
    deleteObject(ref(admin2.storage, pdfPath))
  );

  console.log("\n— Reporte de mantenimiento automático al completar —");
  // Misma escritura atómica que completarTarea(): cierre + reporte + estado del activo.
  let reporteTec2;
  await caso("técnico completa su tarea + crea reporte + actualiza activo (una escritura)", true, async () => {
    const batch = writeBatch(tec2.db);
    batch.update(doc(tec2.db, "tareas/t-comedor"), {
      estado: "completada",
      completadaEn: serverTimestamp(),
      completadaPor: { uid: tec2.uid, nombre: "Técnico Dos" },
      notasCierre: "Balastro reemplazado",
      actualizadoEn: serverTimestamp(),
    });
    batch.set(doc(collection(tec2.db, "tareas/t-comedor/eventos")), {
      tipo: "estado", uid: tec2.uid, nombre: "Técnico Dos", fecha: serverTimestamp(), de: "pendiente", a: "completada",
    });
    reporteTec2 = doc(collection(tec2.db, "dispositivos/disp-fluo-01/reportes"));
    batch.set(reporteTec2, {
      fecha: serverTimestamp(),
      creadoEn: serverTimestamp(),
      tecnicoUid: tec2.uid,
      tecnicoNombre: "Técnico Dos",
      descripcion: "[Tarea] Fluorescente del comedor parpadea — Trabajo realizado: Balastro reemplazado",
      estadoResultante: "optimo",
      repuestos: [],
      costoTotal: null,
      fotos: [],
      analisisRiesgo: null,
      origen: { tipo: "tarea", tareaId: "t-comedor" },
    });
    batch.update(doc(tec2.db, "dispositivos/disp-fluo-01"), { estadoActual: "optimo", actualizadoEn: serverTimestamp() });
    await batch.commit();
  });
  await caso("técnico edita su reporte y actualiza fechas del activo", true, async () => {
    const batch = writeBatch(tec2.db);
    batch.update(reporteTec2, { descripcion: "Balastro y tubos reemplazados", editadoEn: serverTimestamp() });
    batch.update(doc(tec2.db, "dispositivos/disp-fluo-01"), {
      caracteristicas: { ultimoReemplazo: "2026-11-27" },
      actualizadoEn: serverTimestamp(),
    });
    await batch.commit();
  });
  await caso("otro técnico NO edita un reporte ajeno", false, () =>
    updateDoc(doc(tec.db, reporteTec2.path), { descripcion: "cambiado por otro" })
  );
  await caso("técnico corrige el estado del activo desde la ficha", true, () =>
    updateDoc(doc(tec2.db, "dispositivos/disp-fluo-01"), { estadoActual: "regular", actualizadoEn: serverTimestamp() })
  );

  console.log("\n— Cuentas desactivadas —");
  await updateDoc(doc(admin.db, `usuarios/${tec2.uid}`), { activo: false });
  await caso("cuenta desactivada NO puede leer tareas", false, () => getDocs(collection(tec2.db, "tareas")));
  await caso("cuenta desactivada NO puede leer dispositivos", false, () => getDocs(collection(tec2.db, "dispositivos")));

  const fallos = resultados.filter((r) => !r).length;
  console.log(`\n${resultados.length - fallos}/${resultados.length} casos correctos.`);
  process.exit(fallos ? 1 : 0);
}

main().catch((err) => {
  console.error("ERROR:", err);
  process.exit(1);
});
