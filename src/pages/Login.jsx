import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { theme } from "../config/theme";

export default function Login() {
  const { login, avisoSesion } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const destino = location.state?.from ?? "/";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setEnviando(true);
    try {
      await login(email, password);
      navigate(destino, { replace: true });
    } catch {
      setError("Correo o contraseña incorrectos.");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div
      style={{
        width: "100vw",
        height: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: theme.fontFamily,
        background: theme.bg,
      }}
    >
      <form
        onSubmit={handleSubmit}
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 14,
          width: 340,
          padding: 32,
          background: theme.surface,
          border: `1px solid ${theme.border}`,
          borderRadius: 12,
          boxShadow: "0 4px 16px rgba(15, 23, 42, 0.08)",
        }}
      >
        <div style={{ marginBottom: 8 }}>
          <div
            style={{
              width: 40,
              height: 4,
              background: theme.accent,
              borderRadius: 2,
              marginBottom: 12,
            }}
          />
          <h1 style={{ fontSize: 22, margin: 0, color: theme.textPrimary }}>SDA</h1>
          <p style={{ margin: "4px 0 0", color: theme.textSecondary, fontSize: 14 }}>
            Sistema de Mantenimiento Eléctrico
          </p>
        </div>

        <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 14, color: theme.textPrimary }}>
          Correo
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            style={{
              width: "100%",
              padding: "10px 12px",
              border: `1px solid ${theme.border}`,
              borderRadius: 8,
              fontSize: 14,
              boxSizing: "border-box",
            }}
          />
        </label>

        <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 14, color: theme.textPrimary }}>
          Contraseña
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            style={{
              width: "100%",
              padding: "10px 12px",
              border: `1px solid ${theme.border}`,
              borderRadius: 8,
              fontSize: 14,
              boxSizing: "border-box",
            }}
          />
        </label>

        {(error || avisoSesion) && <p style={{ color: theme.danger, margin: 0, fontSize: 14 }}>{error || avisoSesion}</p>}

        <button
          type="submit"
          disabled={enviando}
          style={{
            padding: 12,
            background: theme.accent,
            color: "white",
            border: "none",
            borderRadius: 8,
            fontSize: 15,
            fontWeight: 600,
            cursor: enviando ? "default" : "pointer",
            opacity: enviando ? 0.7 : 1,
          }}
        >
          {enviando ? "Entrando..." : "Entrar"}
        </button>
      </form>
    </div>
  );
}
