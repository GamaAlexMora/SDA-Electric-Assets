// Uso: node scripts/set-rol.mjs <correo> <password> <administrador|tecnico>
//
// Asigna el rol al perfil (colección `usuarios`) de la cuenta que inicia
// sesión con ese correo/password - es decir, solo se puede auto-asignar
// rol una cuenta a sí misma. Sirve para crear al primer administrador
// (bootstrap) mientras las reglas de Firestore todavía permiten que un
// usuario escriba su propio documento de perfil.
//
// Para agregar técnicos DESPUÉS de que exista un administrador (las reglas
// ya no permiten auto-asignación en ese punto): un administrador crea a
// mano el documento en la consola de Firebase, colección `usuarios`, con
// id = el UID de esa cuenta (visible en Authentication -> Users), campos
// { rol: "tecnico", nombre: "...", email: "..." }.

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

const [correo, password, rol] = process.argv.slice(2);
if (!correo || !password || !["administrador", "tecnico"].includes(rol)) {
  console.error("Uso: node scripts/set-rol.mjs <correo> <password> <administrador|tecnico>");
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

async function main() {
  const cred = await signInWithEmailAndPassword(auth, correo, password);
  await setDoc(
    doc(db, "usuarios", cred.user.uid),
    {
      rol,
      nombre: cred.user.email,
      email: cred.user.email,
      actualizadoEn: serverTimestamp(),
    },
    { merge: true }
  );
  console.log(`Rol "${rol}" asignado a ${cred.user.email} (uid: ${cred.user.uid})`);
  process.exit(0);
}

main().catch((err) => {
  console.error("ERROR:", err);
  process.exit(1);
});
