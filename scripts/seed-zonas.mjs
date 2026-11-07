// Uso: node scripts/seed-zonas.mjs <correo-admin> <contraseña>
//
// Crea/actualiza los documentos de la colección `zonas` en Firestore:
// 1) las 52 salas raíz del plano general (src/assets/SDA.svg)
// 2) las subzonas conocidas hasta ahora (Auditorio -> Arriba/Abajo,
//    Estacionamiento -> Norte/Sur/Este/Oeste)
//
// Seguro de volver a correr - usa merge, no duplica documentos.
// Requiere una cuenta con rol "administrador" (las reglas de Firestore
// restringen la escritura de zonas a administradores).
//
// Si más adelante otra zona necesita más desglose: cambia su esHoja a
// false en la consola de Firestore y crea sus zonas hijas con
// zonaPadreId apuntando al id de esta zona — no hace falta tocar código.

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { initializeApp } from "firebase/app";
import { getAuth, signInWithEmailAndPassword } from "firebase/auth";
import { getFirestore, doc, setDoc, serverTimestamp } from "firebase/firestore";

const __dirname = dirname(fileURLToPath(import.meta.url));

function cargarEnvLocal() {
  const envPath = join(__dirname, "..", ".env.local");
  const contenido = readFileSync(envPath, "utf-8");
  const env = {};
  for (const linea of contenido.split("\n")) {
    const limpia = linea.trim();
    if (!limpia || limpia.startsWith("#")) continue;
    const idx = limpia.indexOf("=");
    if (idx === -1) continue;
    env[limpia.slice(0, idx).trim()] = limpia.slice(idx + 1).trim();
  }
  return env;
}

function slugify(nombre) {
  return nombre
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

const [correo, password] = process.argv.slice(2);
if (!correo || !password) {
  console.error("Uso: node scripts/seed-zonas.mjs <correo-admin> <contraseña>");
  process.exit(1);
}

const env = cargarEnvLocal();
const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Nombre tal como aparece (bonito, con acentos) en la app. `svgElementId`,
// cuando se especifica, es el `id` ASCII-seguro del elemento en SDA.svg
// (vite-plugin-svgr rompe los ids con acentos - ver README). Cuando no se
// especifica, svgElementId = nombre (no tiene acentos, es seguro usarlo tal cual).
// ancho/alto: dimensiones reales del rect/path de esa sala en SDA.svg
// (mismas unidades para todas, así que la proporción entre ellas es real) -
// se usan para dibujar el marco genérico con la forma correcta en vez de
// siempre un cuadrado (ver src/components/ZonaStage.jsx).
const salas = [
  { nombre: "Estacionamiento", ancho: 1920, alto: 1080 },
  { nombre: "Salon de asambleas", ancho: 1330, alto: 582 },
  { nombre: "Vestibulo principal", ancho: 985, alto: 162 },
  { nombre: "Vestibulo Norte", ancho: 203, alto: 372 },
  { nombre: "Vestibulo Sur", ancho: 201, alto: 373 },
  { nombre: "Cuarto electrico", ancho: 30, alto: 62 },
  { nombre: "Primeros Auxilios", ancho: 35, alto: 46 },
  { nombre: "Comedor", ancho: 58, alto: 122 },
  { nombre: "Baño hombres", svgElementId: "Bano_hombres", ancho: 125, alto: 60 },
  { nombre: "Baños mujeres", svgElementId: "Banos_mujeres", ancho: 125, alto: 60 },
  { nombre: "Bodega 2", ancho: 65, alto: 49 },
  { nombre: "Oficina 2", ancho: 59, alto: 49 },
  { nombre: "Amas de Llaves", ancho: 57, alto: 45 },
  { nombre: "Plataforma", ancho: 922, alto: 107 },
  { nombre: "Portico principal", ancho: 790, alto: 48 },
  { nombre: "Patio Mesas", ancho: 790, alto: 169 },
  { nombre: "Jardinera trasera", ancho: 1330, alto: 48 },
  { nombre: "Auditorio", ancho: 922, alto: 312 },
  { nombre: "Acomodadores", ancho: 133, alto: 84 },
  { nombre: "Suministros", ancho: 133, alto: 84 },
  { nombre: "Hospedaje Julian", ancho: 204, alto: 86 },
  { nombre: "Lavadero Norte", ancho: 204, alto: 43 },
  { nombre: "Salon de clases", ancho: 204, alto: 43 },
  { nombre: "Objetos perdidos", ancho: 187, alto: 84 },
  { nombre: "Bodega 3", ancho: 95, alto: 84 },
  { nombre: "Cocina exterior", ancho: 58, alto: 122 },
  { nombre: "Cocina interior", ancho: 58, alto: 122 },
  { nombre: "Traila 1", ancho: 58, alto: 122 },
  { nombre: "Traila 2", ancho: 58, alto: 122 },
  { nombre: "Hospedaje 3", ancho: 58, alto: 122 },
  { nombre: "Bautismo", ancho: 58, alto: 122 },
  { nombre: "Hospedaje 2", ancho: 58, alto: 122 },
  { nombre: "Bebederos Sur", ancho: 44, alto: 15 },
  { nombre: "Bebederos Norte", ancho: 34, alto: 15 },
  { nombre: "Portico Sur 1", ancho: 24, alto: 82 },
  { nombre: "Portico Sur 2", ancho: 24, alto: 82 },
  { nombre: "Portico Norte 1", ancho: 24, alto: 82 },
  { nombre: "Portico Norte 2", ancho: 24, alto: 82 },
  { nombre: "Hospedaje Instructor 1", ancho: 87, alto: 97 },
  { nombre: "Hospedaje Instructor 2", ancho: 87, alto: 97 },
  { nombre: "Planta de Emergencia", ancho: 87, alto: 97 },
  { nombre: "Cuarto de Bombas", ancho: 87, alto: 97 },
  { nombre: "Bodega Literatura", ancho: 87, alto: 97 },
  { nombre: "Bodega Mantenimiento", ancho: 87, alto: 97 },
  { nombre: "Caseta 3", ancho: 61, alto: 63 },
  { nombre: "Baños Caseta", svgElementId: "Banos_Caseta", ancho: 61, alto: 63 },
  { nombre: "Caseta 1", ancho: 61, alto: 63 },
  { nombre: "Caseta 2", ancho: 61, alto: 63 },
  { nombre: "Lavanderia", ancho: 61, alto: 63 },
  { nombre: "Bodega Jardineria", ancho: 61, alto: 63 },
  { nombre: "Caseta 4", ancho: 61, alto: 63 },
  { nombre: "Salón del Reino", svgElementId: "Salon_del_Reino", ancho: 121, alto: 128 },
];

// Zonas raíz que ahora tienen subzonas conocidas: dejan de ser hoja y
// pierden su svg propio (no hay arte dibujado con regiones separables
// para "Arriba/Abajo" o "Norte/Sur/Este/Oeste" todavía).
const conSubzonas = new Set(["auditorio", "estacionamiento"]);

// zonaPadreId, nombre, y si esa subzona en particular tiene svg propio.
const subzonas = [
  { zonaPadreId: "auditorio", nombre: "Auditorio - Abajo", tieneSvgPersonalizado: true, svgAsset: "Auditorio" },
  { zonaPadreId: "auditorio", nombre: "Auditorio - Arriba", tieneSvgPersonalizado: false, svgAsset: null },
  { zonaPadreId: "estacionamiento", nombre: "Estacionamiento - Norte", tieneSvgPersonalizado: false, svgAsset: null },
  { zonaPadreId: "estacionamiento", nombre: "Estacionamiento - Sur", tieneSvgPersonalizado: false, svgAsset: null },
  { zonaPadreId: "estacionamiento", nombre: "Estacionamiento - Este", tieneSvgPersonalizado: false, svgAsset: null },
  { zonaPadreId: "estacionamiento", nombre: "Estacionamiento - Oeste", tieneSvgPersonalizado: false, svgAsset: null },
];

async function main() {
  await signInWithEmailAndPassword(auth, correo, password);

  let orden = 0;
  for (const { nombre, svgElementId, ancho, alto } of salas) {
    const slug = slugify(nombre);
    const tieneSub = conSubzonas.has(slug);

    await setDoc(
      doc(db, "zonas", slug),
      {
        nombre,
        zonaPadreId: null,
        orden: orden++,
        esHoja: !tieneSub,
        tieneSvgPersonalizado: false,
        svgAsset: null,
        svgElementId: svgElementId ?? nombre,
        fotoFondoUrl: null,
        anchoRelativo: ancho ?? null,
        altoRelativo: alto ?? null,
        descripcion: null,
        creadoEn: serverTimestamp(),
        actualizadoEn: serverTimestamp(),
      },
      { merge: true }
    );
    console.log("Zona sembrada:", slug);
  }

  let ordenSub = 0;
  for (const sub of subzonas) {
    const slug = slugify(sub.nombre);
    await setDoc(
      doc(db, "zonas", slug),
      {
        nombre: sub.nombre,
        zonaPadreId: sub.zonaPadreId,
        orden: ordenSub++,
        esHoja: true,
        tieneSvgPersonalizado: sub.tieneSvgPersonalizado,
        svgAsset: sub.svgAsset,
        svgElementId: null,
        fotoFondoUrl: null,
        anchoRelativo: null,
        altoRelativo: null,
        descripcion: null,
        creadoEn: serverTimestamp(),
        actualizadoEn: serverTimestamp(),
      },
      { merge: true }
    );
    console.log("Subzona sembrada:", slug, "->", sub.zonaPadreId);
  }

  console.log(`Listo: ${salas.length} zonas raíz + ${subzonas.length} subzonas sembradas/actualizadas.`);
  process.exit(0);
}

main().catch((err) => {
  console.error("ERROR:", err);
  process.exit(1);
});
