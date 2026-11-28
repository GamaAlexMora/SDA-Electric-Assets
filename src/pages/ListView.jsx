import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { getTodasLasZonas } from "../services/firestore/zonas";
import { getTodosLosDispositivos } from "../services/firestore/dispositivos";
import { TIPO_LABELS } from "../config/deviceSchemas";
import { ESTADOS } from "../config/estados";
import { theme } from "../config/theme";

function DispositivoCard({ dispositivo, resaltado = false }) {
  const [isHovered, setIsHovered] = useState(false);
  const ref = useRef(null);
  // Llegada desde una tarea (?resaltar=id): centrar y hacer pulsar la tarjeta.
  useEffect(() => {
    if (resaltado) ref.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [resaltado]);
  const estado = ESTADOS[dispositivo.estadoActual];

  return (
    <li ref={ref}>
      <Link
        to={`/dispositivo/${dispositivo.id}`}
        className={resaltado ? "sda-resaltado" : undefined}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "12px 16px",
          backgroundColor: isHovered ? "#F0FDFA" : theme.surface,
          border: `${resaltado ? 2 : 1}px solid ${isHovered || resaltado ? "#0F766E" : theme.border}`,
          borderRadius: "8px",
          textDecoration: "none",
          color: "inherit",
          cursor: "pointer",
          boxShadow: isHovered
            ? "0 4px 12px -2px rgba(15, 118, 110, 0.15)"
            : "0 1px 2px rgba(15, 23, 42, 0.04)",
          transform: isHovered ? "translateY(-1px)" : "none",
          transition: "all 0.18s ease-in-out",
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
}

export default function ListView() {
  const [searchParams] = useSearchParams();
  const resaltadoId = searchParams.get("resaltar");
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
            {porZona.get(zonaId).map((dispositivo) => (
              <DispositivoCard key={dispositivo.id} dispositivo={dispositivo} resaltado={dispositivo.id === resaltadoId} />
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
