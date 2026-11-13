#!/usr/bin/env node
/**
 * set-admin.js — Asigna el Custom Claim { rol: "administrador" } a un usuario.
 *
 * USO:
 *   node scripts/set-admin.js <email-del-usuario>
 *
 * REQUISITOS:
 *   1. Tener instalado firebase-admin:
 *        npm install --save-dev firebase-admin
 *
 *   2. Descargar la clave de servicio desde la consola de Firebase:
 *        Console → Configuración del proyecto → Cuentas de servicio
 *        → Generar nueva clave privada
 *
 *   3. Guardar el archivo JSON como:
 *        scripts/serviceAccountKey.json
 *      (este archivo está en .gitignore para no exponerlo).
 *
 * EJEMPLO:
 *   node scripts/set-admin.js alexgmty2020@gmail.com
 */

const admin = require("firebase-admin");
const path = require("path");

// ── Inicialización ──────────────────────────────────────────────
const serviceAccountPath = path.join(__dirname, "serviceAccountKey.json");

try {
  const serviceAccount = require(serviceAccountPath);
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
} catch (err) {
  console.error(
    "\n❌ No se encontró scripts/serviceAccountKey.json.\n" +
      "   Descárgalo desde la consola de Firebase:\n" +
      "   Configuración → Cuentas de servicio → Generar nueva clave privada.\n"
  );
  process.exit(1);
}

// ── Lógica principal ────────────────────────────────────────────
async function setAdmin(email) {
  // 1. Buscar al usuario por email
  const userRecord = await admin.auth().getUserByEmail(email);
  console.log(`\n✔ Usuario encontrado: ${userRecord.uid} (${userRecord.email})`);

  // 2. Asignar el custom claim
  await admin.auth().setCustomUserClaims(userRecord.uid, {
    rol: "administrador",
  });

  console.log(`✔ Custom Claim asignado: { rol: "administrador" }`);

  // 3. También actualizar/crear el doc en Firestore para consistencia
  const db = admin.firestore();
  await db.collection("usuarios").doc(userRecord.uid).set(
    {
      email: userRecord.email,
      rol: "administrador",
      actualizadoEn: admin.firestore.FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  console.log(`✔ Documento /usuarios/${userRecord.uid} actualizado en Firestore.`);
  console.log(
    "\n⚠  El usuario debe cerrar sesión y volver a iniciar para que\n" +
      "   el claim surta efecto en el token de autenticación.\n"
  );
}

// ── Ejecución ───────────────────────────────────────────────────
const email = process.argv[2];
if (!email) {
  console.error("\n⚠  Uso: node scripts/set-admin.js <email-del-usuario>\n");
  process.exit(1);
}

setAdmin(email)
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("\n❌ Error:", err.message);
    process.exit(1);
  });
