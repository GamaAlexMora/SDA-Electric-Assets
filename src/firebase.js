import { initializeApp } from "firebase/app";
import { getAuth, connectAuthEmulator } from "firebase/auth";
import { getFirestore, connectFirestoreEmulator } from "firebase/firestore";
import { getStorage, connectStorageEmulator } from "firebase/storage";

// `npm run dev:emu` arranca Vite en modo "emulator": la app apunta al
// Firebase Emulator Suite local (ver `npm run emuladores`) con un proyecto
// "demo-*", que el SDK nunca puede resolver contra producción.
export const USANDO_EMULADORES = import.meta.env.MODE === "emulator";
export const PROYECTO_DEMO = "demo-sda-electric-assets";

export const firebaseConfig = USANDO_EMULADORES
  ? {
      apiKey: "demo-api-key",
      authDomain: `${PROYECTO_DEMO}.firebaseapp.com`,
      projectId: PROYECTO_DEMO,
      storageBucket: `${PROYECTO_DEMO}.appspot.com`,
      appId: "demo-app-id",
    }
  : {
      apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
      authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
      storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      appId: import.meta.env.VITE_FIREBASE_APP_ID,
    };

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

if (USANDO_EMULADORES) {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
  connectStorageEmulator(storage, "127.0.0.1", 9199);
}
