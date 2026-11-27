import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// Envuelve rutas exclusivas de administradores. Es la capa de interfaz:
// la protección real está en firestore.rules (esAdmin()), que rechaza
// cualquier escritura de un no-admin aunque llegue a esta pantalla.
export default function AdminRoute({ children }) {
  const { esAdmin, loading } = useAuth();
  if (loading) return null;
  if (!esAdmin) return <Navigate to="/" replace />;
  return children;
}
