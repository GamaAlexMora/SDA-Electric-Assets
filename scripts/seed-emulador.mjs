// Uso: npm run seed:emu   (con `npm run emuladores` corriendo en otra terminal)
//
// Siembra datos de PRUEBA en el Firebase Emulator Suite local. Se niega a
// correr si no detecta los emuladores: nunca escribe en producción.
//
// Cuentas que crea (contraseña para todas: "prueba123"):
//   admin@sda.test    -> rol administrador
//   tecnico@sda.test  -> rol tecnico
//   tecnico2@sda.test -> rol tecnico

process.env.FIRESTORE_EMULATOR_HOST ??= "127.0.0.1:8080";
process.env.FIREBASE_AUTH_EMULATOR_HOST ??= "127.0.0.1:9099";
process.env.FIREBASE_STORAGE_EMULATOR_HOST ??= "127.0.0.1:9199";

const PROYECTO = "demo-sda-electric-assets";
const PASSWORD = "prueba123";

const { initializeApp } = await import("firebase-admin/app");
const { getAuth } = await import("firebase-admin/auth");
const { getFirestore, FieldValue } = await import("firebase-admin/firestore");

initializeApp({ projectId: PROYECTO });
const auth = getAuth();
const db = getFirestore();
const ahora = FieldValue.serverTimestamp();

async function emuladoresActivos() {
  try {
    const res = await fetch(`http://${process.env.FIRESTORE_EMULATOR_HOST}/`);
    return res.ok;
  } catch {
    return false;
  }
}

async function crearCuenta(email, nombre, rol) {
  let user;
  try {
    user = await auth.getUserByEmail(email);
  } catch {
    user = await auth.createUser({ email, password: PASSWORD, displayName: nombre });
  }
  await auth.setCustomUserClaims(user.uid, rol === "administrador" ? { rol } : {});
  await db.doc(`usuarios/${user.uid}`).set(
    { nombre, email, rol, actualizadoEn: ahora },
    { merge: true }
  );
  return user.uid;
}

// Subconjunto del plano general (mismos nombres/ids que seed-zonas.mjs para
// que los clics del mapa coincidan con SDA.svg).
const zonas = [
  { id: "salon-de-asambleas", nombre: "Salon de asambleas", ancho: 1330, alto: 582 },
  { id: "cuarto-electrico", nombre: "Cuarto electrico", ancho: 30, alto: 62 },
  { id: "comedor", nombre: "Comedor", ancho: 58, alto: 122 },
  { id: "planta-de-emergencia", nombre: "Planta de Emergencia", ancho: 87, alto: 97 },
  { id: "estacionamiento", nombre: "Estacionamiento", ancho: 1920, alto: 1080, esHoja: false },
  { id: "auditorio", nombre: "Auditorio", ancho: 922, alto: 312, esHoja: false },
];
const subzonas = [
  { id: "auditorio-abajo", padre: "auditorio", nombre: "Auditorio - Abajo", svgAsset: "Auditorio" },
  { id: "auditorio-arriba", padre: "auditorio", nombre: "Auditorio - Arriba" },
  { id: "estacionamiento-norte", padre: "estacionamiento", nombre: "Estacionamiento - Norte" },
  { id: "estacionamiento-sur", padre: "estacionamiento", nombre: "Estacionamiento - Sur" },
];

const dispositivos = [
  { id: "disp-led-01", zonaId: "salon-de-asambleas", tipo: "luminaria_led", nombre: "LED Pasillo 1", x: 0.2, y: 0.3, estadoActual: "optimo" },
  { id: "disp-led-02", zonaId: "salon-de-asambleas", tipo: "luminaria_led", nombre: "LED Pasillo 2", x: 0.5, y: 0.3, estadoActual: "requiere_mantenimiento" },
  { id: "disp-fluo-01", zonaId: "comedor", tipo: "luminaria_fluorescente_2x32", nombre: "Fluorescente Comedor A", x: 0.4, y: 0.5, estadoActual: "regular" },
  { id: "disp-tab-01", zonaId: "cuarto-electrico", tipo: "tablero", nombre: "Tablero General TG-1", x: 0.5, y: 0.5, estadoActual: "optimo" },
  { id: "disp-planta-01", zonaId: "planta-de-emergencia", tipo: "planta_emergencia", nombre: "Planta de emergencia 150 kVA", x: 0.5, y: 0.5, estadoActual: "optimo" },
  { id: "disp-refl-01", zonaId: "estacionamiento-norte", tipo: "esfera_suburbana_reflector", nombre: "Reflector Norte 1", x: 0.3, y: 0.4, estadoActual: "fuera_de_servicio" },
  { id: "disp-refl-02", zonaId: "estacionamiento-sur", tipo: "esfera_suburbana_reflector", nombre: "Reflector Sur 1", x: 0.6, y: 0.4, estadoActual: "optimo" },
  { id: "disp-spot-01", zonaId: "auditorio-abajo", tipo: "luminaria_spot", nombre: "Spot Escenario 1", x: 0.5, y: 0.2, estadoActual: "regular" },
];

async function main() {
  if (!(await emuladoresActivos())) {
    console.error("No se detectan los emuladores. Corre primero: npm run emuladores");
    process.exit(1);
  }

  // Empezar de cero: vacía la Firestore del EMULADOR (endpoint exclusivo
  // del emulador; no existe en producción).
  await fetch(
    `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${PROYECTO}/databases/(default)/documents`,
    { method: "DELETE" }
  );

  const adminUid = await crearCuenta("admin@sda.test", "Admin Prueba", "administrador");
  const tecnicoUid = await crearCuenta("tecnico@sda.test", "Técnico Prueba", "tecnico");
  const tecnico2Uid = await crearCuenta("tecnico2@sda.test", "Técnico Dos", "tecnico");

  let orden = 0;
  for (const z of zonas) {
    await db.doc(`zonas/${z.id}`).set({
      nombre: z.nombre,
      zonaPadreId: null,
      orden: orden++,
      esHoja: z.esHoja ?? true,
      tieneSvgPersonalizado: false,
      svgAsset: null,
      svgElementId: z.nombre,
      fotoFondoUrl: null,
      anchoRelativo: z.ancho,
      altoRelativo: z.alto,
      descripcion: null,
      creadoEn: ahora,
      actualizadoEn: ahora,
    });
  }
  let ordenSub = 0;
  for (const s of subzonas) {
    await db.doc(`zonas/${s.id}`).set({
      nombre: s.nombre,
      zonaPadreId: s.padre,
      orden: ordenSub++,
      esHoja: true,
      tieneSvgPersonalizado: Boolean(s.svgAsset),
      svgAsset: s.svgAsset ?? null,
      svgElementId: null,
      fotoFondoUrl: null,
      anchoRelativo: null,
      altoRelativo: null,
      descripcion: null,
      creadoEn: ahora,
      actualizadoEn: ahora,
    });
  }

  for (const { id, ...d } of dispositivos) {
    await db.doc(`dispositivos/${id}`).set({
      ...d,
      caracteristicas: {},
      fotoUrl: null,
      creadoPor: adminUid,
      creadoEn: ahora,
      actualizadoEn: ahora,
    });
  }

  const analisis = [
    { id: "dc85-tableros", titulo: "DC-85 Tableros Cuarto Eléctrico", deviceIds: ["disp-tab-01"] },
    { id: "dc85-alturas", titulo: "DC-85 Trabajo en alturas - Reflectores", deviceIds: ["disp-refl-01", "disp-refl-02"] },
  ];
  for (const { id, ...a } of analisis) {
    await db.doc(`analisis_riesgos/${id}`).set({
      ...a,
      fileName: `${id}.pdf`,
      fileUrl: "about:blank",
      uploadedAt: ahora,
      actualizadoEn: ahora,
    });
  }

  // ─── Personal ─────────────────────────────────────────────
  // m-tecnico y m-tecnico2 inician sesión; m-sin-cuenta no (solo aparece
  // en asignaciones y en el PDF).
  const miembros = [
    { id: "m-tecnico", nombre: "Técnico Prueba", puesto: "Electricista", uid: tecnicoUid, equipoIds: ["eq-electricos"] },
    { id: "m-tecnico2", nombre: "Técnico Dos", puesto: "Ayudante", uid: tecnico2Uid, equipoIds: [] },
    { id: "m-sin-cuenta", nombre: "Juan Sin Cuenta", puesto: "Ayudante", uid: null, equipoIds: ["eq-electricos"] },
  ];
  for (const { id, ...m } of miembros) {
    await db.doc(`miembros/${id}`).set({
      ...m,
      telefono: null,
      email: null,
      activo: true,
      creadoEn: ahora,
      actualizadoEn: ahora,
    });
  }
  await db.doc(`usuarios/${tecnicoUid}`).set({ miembroId: "m-tecnico", activo: true }, { merge: true });
  await db.doc(`usuarios/${tecnico2Uid}`).set({ miembroId: "m-tecnico2", activo: true }, { merge: true });

  await db.doc("equipos/eq-electricos").set({
    nombre: "Cuadrilla Eléctrica",
    descripcion: "Mantenimiento de tableros y alumbrado",
    liderId: "m-tecnico",
    miembroIds: ["m-tecnico", "m-sin-cuenta"],
    activo: true,
    creadoEn: ahora,
    actualizadoEn: ahora,
  });

  // ─── Rutina semanal (lunes) ───────────────────────────────
  const asignacionEquipo = {
    asignacion: { modo: "equipo", miembroIds: [], nombres: [], equipoId: "eq-electricos", equipoNombre: "Cuadrilla Eléctrica" },
    asignadoA: ["e:eq-electricos"],
  };
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  await db.doc("plantillas_mantenimiento/rutina-tableros").set({
    titulo: "Inspección semanal de tableros",
    descripcion: "Revisar temperatura, apriete de conexiones y señalización.",
    urgencia: "media",
    frecuencia: { tipo: "semanal", diaSemana: 1, diaMes: null },
    ...asignacionEquipo,
    dispositivoIds: ["disp-tab-01"],
    dispositivosResumen: [{ id: "disp-tab-01", nombre: "Tablero General TG-1", tipo: "tablero", zonaId: "cuarto-electrico" }],
    analisisRiesgoIds: ["dc85-tableros"],
    analisisResumen: [{ id: "dc85-tableros", titulo: "DC-85 Tableros Cuarto Eléctrico", fileUrl: "about:blank" }],
    inicio: hoy,
    activa: true,
    creadoPor: adminUid,
    creadoEn: ahora,
    actualizadoEn: ahora,
  });

  // ─── Tareas de ejemplo ────────────────────────────────────
  const enDias = (n) => new Date(hoy.getTime() + n * 86400000);
  const base = {
    descripcion: "",
    fotos: [],
    plantillaId: null,
    analisisRiesgoIds: [],
    analisisResumen: [],
    creadoPor: adminUid,
    creadoPorNombre: "Admin Prueba",
    creadoEn: ahora,
    actualizadoEn: ahora,
    iniciadaEn: null,
    completadaEn: null,
    completadaPor: null,
    notasCierre: null,
  };
  const sinAsignar = {
    asignacion: { modo: "sin_asignar", miembroIds: [], nombres: [], equipoId: null, equipoNombre: null },
    asignadoA: [],
  };
  const resumen = (id) => {
    const d = dispositivos.find((x) => x.id === id);
    return { id, nombre: d.nombre, tipo: d.tipo, zonaId: d.zonaId };
  };
  const tareas = [
    {
      id: "t-reflector-norte",
      titulo: "Reflector Norte 1 no enciende",
      descripcion: "Reportado por seguridad: el reflector del estacionamiento norte no enciende de noche.",
      tipo: "correctiva",
      urgencia: "critica",
      estado: "pendiente",
      fechaProgramada: hoy,
      ...sinAsignar,
      dispositivoIds: ["disp-refl-01"],
      dispositivosResumen: [resumen("disp-refl-01")],
      analisisRiesgoIds: ["dc85-alturas"],
      analisisResumen: [{ id: "dc85-alturas", titulo: "DC-85 Trabajo en alturas - Reflectores", fileUrl: "about:blank" }],
    },
    {
      id: "t-led-pasillo",
      titulo: "Cambiar driver LED Pasillo 2",
      tipo: "correctiva",
      urgencia: "alta",
      estado: "en_progreso",
      fechaProgramada: enDias(1),
      asignacion: { modo: "personas", miembroIds: ["m-tecnico"], nombres: ["Técnico Prueba"], equipoId: null, equipoNombre: null },
      asignadoA: ["m:m-tecnico"],
      dispositivoIds: ["disp-led-02"],
      dispositivosResumen: [resumen("disp-led-02")],
      iniciadaEn: ahora,
    },
    {
      id: "t-comedor",
      titulo: "Fluorescente del comedor parpadea",
      tipo: "correctiva",
      urgencia: "baja",
      estado: "pendiente",
      fechaProgramada: enDias(3),
      asignacion: { modo: "personas", miembroIds: ["m-tecnico2"], nombres: ["Técnico Dos"], equipoId: null, equipoNombre: null },
      asignadoA: ["m:m-tecnico2"],
      dispositivoIds: ["disp-fluo-01"],
      dispositivosResumen: [resumen("disp-fluo-01")],
    },
    {
      id: "t-planta",
      titulo: "Prueba mensual de planta de emergencia",
      tipo: "correctiva",
      urgencia: "media",
      estado: "completada",
      fechaProgramada: enDias(-2),
      ...asignacionEquipo,
      dispositivoIds: ["disp-planta-01"],
      dispositivosResumen: [resumen("disp-planta-01")],
      completadaEn: enDias(-1),
      completadaPor: { uid: tecnicoUid, nombre: "Técnico Prueba" },
      notasCierre: "Arranque correcto, 15 min con carga.",
    },
  ];
  for (const { id, ...t } of tareas) {
    await db.doc(`tareas/${id}`).set({ ...base, ...t });
  }

  console.log(
    `Listo: 3 cuentas, ${zonas.length + subzonas.length} zonas, ${dispositivos.length} dispositivos, ${analisis.length} DC-85,\n` +
      `${miembros.length} miembros, 1 equipo, 1 rutina, ${tareas.length} tareas.\n` +
      `Ingresa con admin@sda.test / ${PASSWORD} en http://localhost:5173 (npm run dev:emu).`
  );
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("ERROR:", err);
    process.exit(1);
  });
