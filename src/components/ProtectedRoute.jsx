import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { theme } from "../config/theme";

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading)
    return (
      <p style={{ padding: 20, fontFamily: theme.fontFamily, color: theme.textSecondary }}>Cargando...</p>
    );
  if (!user) return <Navigate to="/login" replace />;

  return children;
}
