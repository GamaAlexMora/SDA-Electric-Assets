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

  const adminUid = await crearCuenta("admin@sda.test", "Admin Prueba", "administrador");
  await crearCuenta("tecnico@sda.test", "Técnico Prueba", "tecnico");
  await crearCuenta("tecnico2@sda.test", "Técnico Dos", "tecnico");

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

  console.log(
    `Listo: 3 cuentas, ${zonas.length + subzonas.length} zonas, ${dispositivos.length} dispositivos, ${analisis.length} DC-85.\n` +
      `Ingresa con admin@sda.test / ${PASSWORD} en http://localhost:5173 (npm run dev:emu).`
  );
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("ERROR:", err);
    process.exit(1);
  });
