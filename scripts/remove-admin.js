#!/usr/bin/env node
/**
 * remove-admin.js — Remueve el rol de administrador de un usuario.
 *
 * USO:
 *   node scripts/remove-admin.js <email-del-usuario>
 */

const admin = require("firebase-admin");
const path = require("path");

const serviceAccountPath = path.join(__dirname, "serviceAccountKey.json");

try {
  const serviceAccount = require(serviceAccountPath);
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
} catch (err) {
  console.error(
    "\n❌ No se encontró scripts/serviceAccountKey.json.\n" +
      "   Descárgalo desde la consola de Firebase.\n"
  );
  process.exit(1);
}

async function removeAdmin(email) {
  const userRecord = await admin.auth().getUserByEmail(email);
  console.log(`\n✔ Usuario encontrado: ${userRecord.uid} (${userRecord.email})`);

  // Limpiar custom claims
  await admin.auth().setCustomUserClaims(userRecord.uid, {});
  console.log(`✔ Custom Claims eliminados.`);

  // Actualizar doc en Firestore
  const db = admin.firestore();
  await db.collection("usuarios").doc(userRecord.uid).set(
    {
      email: userRecord.email,
      rol: "tecnico",
      actualizadoEn: admin.firestore.FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  console.log(`✔ Rol cambiado a "tecnico" en /usuarios/${userRecord.uid}.`);
  console.log(
    "\n⚠  El usuario debe cerrar sesión y volver a iniciar sesión.\n"
  );
}

const email = process.argv[2];
if (!email) {
  console.error("\n⚠  Uso: node scripts/remove-admin.js <email-del-usuario>\n");
  process.exit(1);
}

removeAdmin(email)
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("\n❌ Error:", err.message);
    process.exit(1);
  });
