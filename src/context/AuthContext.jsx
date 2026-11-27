import { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import { doc, getDoc, onSnapshot } from "firebase/firestore";
import { auth, db } from "../firebase";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [perfil, setPerfil] = useState(null); // doc /usuarios/{uid}
  const [loading, setLoading] = useState(true);
  const [avisoSesion, setAvisoSesion] = useState(null);

  useEffect(() => {
    return onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const snap = await getDoc(doc(db, "usuarios", firebaseUser.uid));
        const datos = snap.exists() ? snap.data() : null;
        // Cuenta desactivada por un administrador: se cierra la sesión
        // (las reglas de Firestore también la bloquean).
        if (datos?.activo === false) {
          setAvisoSesion("Tu cuenta fue desactivada. Contacta a un administrador.");
          await signOut(auth);
          return;
        }
        setPerfil(datos);
        setUser(firebaseUser);
      } else {
        setUser(null);
        setPerfil(null);
      }
      setLoading(false);
    });
  }, []);

  // Ficha de miembro vinculada, en vivo: si el admin lo agrega o quita de
  // un equipo, "Mis Tareas" y los permisos de la UI se actualizan solos.
  const miembroIdPerfil = perfil?.miembroId ?? null;
  const [miembro, setMiembro] = useState(null);
  useEffect(() => {
    if (!miembroIdPerfil) return undefined;
    return onSnapshot(
      doc(db, "miembros", miembroIdPerfil),
      (snap) => setMiembro(snap.exists() ? { id: snap.id, ...snap.data() } : null),
      () => setMiembro(null)
    );
  }, [miembroIdPerfil]);

  const login = (email, password) => {
    setAvisoSesion(null);
    return signInWithEmailAndPassword(auth, email, password);
  };

  // Recarga completa al salir: vacía la caché en memoria de Firestore para
  // que la siguiente persona que inicie sesión en esta pestaña no vea, ni
  // por un instante, datos que solo podía leer la cuenta anterior.
  const logout = async () => {
    await signOut(auth);
    window.location.assign("/login");
  };

  const rol = perfil?.rol ?? null;
  const esAdmin = rol === "administrador";
  // Ficha en la colección `miembros` vinculada a esta cuenta (si existe):
  // es la base del filtro "Mis Tareas".
  const miembroId = miembroIdPerfil;
  const miembroActual = miembroId && miembro?.id === miembroId ? miembro : null;
  // Claves de "Mis Tareas": mi ficha + mis equipos (mismo índice asignadoA).
  const clavesAsignacion = miembroActual
    ? [`m:${miembroActual.id}`, ...(miembroActual.equipoIds ?? []).map((e) => `e:${e}`)]
    : [];
  // Identidad que se guarda en tareas/eventos (quién creó, quién completó).
  // Memorizado: es dependencia de efectos (p. ej. generación de rutinas).
  const uid = user?.uid ?? null;
  const nombreUsuario = perfil?.nombre || user?.email || null;
  const usuarioActual = useMemo(() => (uid ? { uid, nombre: nombreUsuario } : null), [uid, nombreUsuario]);

  return (
    <AuthContext.Provider
      value={{
        user,
        perfil,
        rol,
        esAdmin,
        miembroId,
        miembro: miembroActual,
        clavesAsignacion,
        usuarioActual,
        loading,
        avisoSesion,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext);
}
