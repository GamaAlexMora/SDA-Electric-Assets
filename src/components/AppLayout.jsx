import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { theme } from "../config/theme";
import ToastHost from "./ToastHost";

export default function AppLayout() {
  const { logout, esAdmin } = useAuth();

  const estiloTab = ({ isActive }) => ({
    fontWeight: isActive ? 700 : 500,
    textDecoration: "none",
    color: isActive ? theme.accent : theme.textSecondary,
    fontSize: 15,
    padding: "6px 2px",
    borderBottom: isActive ? `2px solid ${theme.accent}` : "2px solid transparent",
  });

  return (
    <div
      style={{
        width: "100vw",
        height: "100vh",
        display: "flex",
        flexDirection: "column",
        background: theme.bg,
      }}
    >
      <header
        style={{
          minHeight: 64,
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          padding: "12px 24px",
          boxSizing: "border-box",
          fontFamily: theme.fontFamily,
          background: theme.primary,
          color: "white",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div
            style={{
              width: 10,
              height: 10,
              borderRadius: "50%",
              background: theme.accent,
              flexShrink: 0,
            }}
          />
          <div>
            <h1 style={{ fontSize: "clamp(15px, 3.5vw, 20px)", fontWeight: 700, margin: 0, lineHeight: 1.2 }}>
              SDA - Mantenimiento Eléctrico
            </h1>
            <span style={{ fontSize: 11, color: theme.accentSoft, letterSpacing: 0.4 }}>
              {esAdmin ? "ADMINISTRADOR" : "TÉCNICO"}
            </span>
          </div>
        </div>
        <nav style={{ display: "flex", gap: 20, alignItems: "center", flexWrap: "wrap" }}>
          <NavLink to="/" end style={estiloTab}>
            Mapa
          </NavLink>
          <NavLink to="/lista" style={estiloTab}>
            Lista
          </NavLink>
          <NavLink to="/riesgos" style={estiloTab}>
            DC-85
          </NavLink>
          <NavLink to="/tareas" style={estiloTab}>
            Tareas
          </NavLink>
          {esAdmin && (
            <NavLink to="/personal" style={estiloTab}>
              Personal
            </NavLink>
          )}
          <button
            onClick={logout}
            style={{
              padding: "6px 14px",
              background: "transparent",
              border: `1px solid ${theme.borderStrong}`,
              color: "white",
              borderRadius: 6,
              cursor: "pointer",
              fontSize: 14,
            }}
          >
            Salir
          </button>
        </nav>
      </header>
      <div style={{ flex: 1, position: "relative", overflow: "hidden" }}>
        <Outlet />
      </div>
      <ToastHost />
    </div>
  );
}
