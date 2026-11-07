import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getTodasLasZonas } from "../services/firestore/zonas";
import { getTodosLosDispositivos } from "../services/firestore/dispositivos";
import { TIPO_LABELS } from "../config/deviceSchemas";
import { ESTADOS } from "../config/estados";
import { theme } from "../config/theme";

export default function ListView() {
  const [zonas, setZonas] = useState([]);
  const [dispositivos, setDispositivos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelado = false;

    async function cargar() {
      setCargando(true);
      setError(null);
      try {
        const [z, d] = await Promise.all([getTodasLasZonas(), getTodosLosDispositivos()]);
        if (cancelado) return;
        setZonas(z);
        setDispositivos(d);
      } catch (err) {
        if (cancelado) return;
        setError(err.message ?? "No se pudo cargar la lista.");
      } finally {
        if (!cancelado) setCargando(false);
      }
    }

    cargar();
    return () => {
      cancelado = true;
    };
  }, []);

  if (cargando) return <p style={{ padding: 20, fontFamily: theme.fontFamily, color: theme.textSecondary }}>Cargando...</p>;
  if (error) return <p style={{ padding: 20, color: theme.danger, fontFamily: theme.fontFamily }}>{error}</p>;

  const nombrePorZona = new Map(zonas.map((z) => [z.id, z.nombre]));
  const porZona = new Map();
  for (const dispositivo of dispositivos) {
    if (!porZona.has(dispositivo.zonaId)) porZona.set(dispositivo.zonaId, []);
    porZona.get(dispositivo.zonaId).push(dispositivo);
  }
  const zonasConDispositivos = [...porZona.keys()].sort((a, b) =>
    (nombrePorZona.get(a) ?? a).localeCompare(nombrePorZona.get(b) ?? b)
  );

  if (zonasConDispositivos.length === 0) {
    return (
      <p style={{ padding: 20, fontFamily: theme.fontFamily, color: theme.textSecondary }}>
        Todavía no hay dispositivos registrados.
      </p>
    );
  }

  return (
    <div
      style={{
        padding: 24,
        overflowY: "auto",
        height: "100%",
        boxSizing: "border-box",
        fontFamily: theme.fontFamily,
        maxWidth: 720,
        margin: "0 auto",
      }}
    >
      {zonasConDispositivos.map((zonaId) => (
        <div key={zonaId} style={{ marginBottom: 28 }}>
          <h2
            style={{
              fontSize: 16,
              marginBottom: 10,
              color: theme.textSecondary,
              textTransform: "uppercase",
              letterSpacing: 0.5,
              fontWeight: 700,
            }}
          >
            {nombrePorZona.get(zonaId) ?? zonaId}
          </h2>
          <ul style={{ listStyle: "none", padding: 0, display: "flex", flexDirection: "column", gap: 8, margin: 0 }}>
            {porZona.get(zonaId).map((dispositivo) => {
              const estado = ESTADOS[dispositivo.estadoActual];
              return (
                <li key={dispositivo.id}>
                  <Link
                    to={`/dispositivo/${dispositivo.id}`}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "12px 16px",
                      background: theme.surface,
                      border: `1px solid ${theme.border}`,
                      borderRadius: 8,
                      textDecoration: "none",
                      color: "inherit",
                      boxShadow: "0 1px 2px rgba(15, 23, 42, 0.04)",
                    }}
                  >
                    <span style={{ color: theme.textPrimary }}>
                      {dispositivo.nombre}{" "}
                      <span style={{ color: theme.textSecondary, fontSize: 13 }}>
                        · {TIPO_LABELS[dispositivo.tipo]}
                      </span>
                    </span>
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 6,
                        color: estado?.color,
                        fontWeight: 700,
                        fontSize: 13,
                      }}
                    >
                      <span
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: "50%",
                          background: estado?.color,
                          display: "inline-block",
                        }}
                      />
                      {estado?.label}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}
