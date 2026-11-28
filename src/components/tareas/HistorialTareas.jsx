import { useCallback, useEffect, useState } from "react";
import { Camera, CheckCircle2, ChevronDown, Cpu, Loader2, UserRound } from "lucide-react";
import UrgenciaBadge from "./UrgenciaBadge";
import { textoAsignacion } from "./textoAsignacion";
import { getHistorial } from "../../services/firestore/tareas";
import { formatearFechaHora } from "../../utils/fechas";
import { colores, estiloBotonSecundario, estiloMensajeError, deshabilitado } from "../../config/estilosUI";

const PAGINA = 25;

// Registro histórico de tareas completadas, para consulta y auditoría:
// fecha/hora de cierre, quién completó, responsables, activos y fotos.
export default function HistorialTareas({ filtrar, onAbrir }) {
  const [tareas, setTareas] = useState([]);
  const [ultimo, setUltimo] = useState(null);
  const [hayMas, setHayMas] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [cargandoMas, setCargandoMas] = useState(false);
  const [error, setError] = useState(null);

  const aplicar = useCallback((r, agregar) => {
    setTareas((prev) => (agregar ? [...prev, ...r.tareas] : r.tareas));
    setUltimo(r.ultimo);
    setHayMas(r.hayMas);
    setError(null);
  }, []);

  useEffect(() => {
    let cancelado = false;
    getHistorial({ pageSize: PAGINA })
      .then((r) => !cancelado && aplicar(r, false))
      .catch((err) => {
        console.error(err);
        if (!cancelado) setError("No se pudo cargar el historial.");
      })
      .finally(() => !cancelado && setCargando(false));
    return () => {
      cancelado = true;
    };
  }, [aplicar]);

  async function cargarMas() {
    setCargandoMas(true);
    try {
      aplicar(await getHistorial({ pageSize: PAGINA, despuesDe: ultimo }), true);
    } catch (err) {
      console.error(err);
      setError("No se pudieron cargar más tareas.");
    } finally {
      setCargandoMas(false);
    }
  }

  const visibles = tareas.filter(filtrar);

  if (cargando) {
    return (
      <div style={{ display: "flex", justifyContent: "center", padding: 40, color: colores.textoSuave }}>
        <Loader2 className="animate-spin" />
      </div>
    );
  }

  return (
    <div>
      {error && <div style={{ ...estiloMensajeError, marginBottom: 16 }}>{error}</div>}
      <div style={{ fontSize: 13, color: colores.textoSuave, marginBottom: 12 }}>
        Tareas completadas, de la más reciente a la más antigua. Los filtros de arriba se aplican a lo cargado.
      </div>
      {visibles.length === 0 ? (
        <div style={{ textAlign: "center", padding: 40, color: colores.textoSuave, border: `1px dashed ${colores.borde}`, borderRadius: 8, backgroundColor: "#FFFFFF" }}>
          {tareas.length === 0 ? "Aún no hay tareas completadas." : "Ninguna tarea completada coincide con los filtros."}
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {visibles.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onAbrir(t)}
              style={{
                display: "flex",
                gap: 14,
                alignItems: "flex-start",
                flexWrap: "wrap",
                textAlign: "left",
                padding: "14px 16px",
                border: `1px solid ${colores.borde}`,
                borderRadius: 8,
                backgroundColor: "#FFFFFF",
                cursor: "pointer",
              }}
            >
              <CheckCircle2 size={22} color="#16A34A" style={{ flexShrink: 0, marginTop: 2 }} />
              <div style={{ flex: "1 1 260px", minWidth: 0, display: "flex", flexDirection: "column", gap: 4 }}>
                <span style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  <span style={{ fontWeight: 600, fontSize: 15, color: colores.texto }}>{t.titulo}</span>
                  <UrgenciaBadge urgencia={t.urgencia} tamano="chico" />
                </span>
                <span style={{ fontSize: 13, color: "#15803d", fontWeight: 600 }}>
                  Completada {formatearFechaHora(t.completadaEn)} por {t.completadaPor?.nombre ?? "—"}
                </span>
                <span style={{ fontSize: 13, color: colores.textoSuave, display: "flex", gap: 14, flexWrap: "wrap" }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                    <UserRound size={12} /> {textoAsignacion(t)}
                  </span>
                  {t.dispositivosResumen?.length > 0 && (
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                      <Cpu size={12} /> {t.dispositivosResumen.map((d) => d.nombre).join(", ")}
                    </span>
                  )}
                </span>
                {t.notasCierre && (
                  <span style={{ fontSize: 13, color: colores.texto, fontStyle: "italic", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    “{t.notasCierre}”
                  </span>
                )}
              </div>
              {t.fotos?.length > 0 && (
                <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
                  {t.fotos.slice(0, 3).map((f) => (
                    <img key={f.path} src={f.url} alt="" loading="lazy" style={{ width: 44, height: 44, objectFit: "cover", borderRadius: 4, border: `1px solid ${colores.borde}` }} />
                  ))}
                  {t.fotos.length > 3 && (
                    <span style={{ fontSize: 12, color: colores.textoSuave, display: "inline-flex", alignItems: "center", gap: 2 }}>
                      <Camera size={12} /> +{t.fotos.length - 3}
                    </span>
                  )}
                </div>
              )}
            </button>
          ))}
        </div>
      )}
      {hayMas && (
        <div style={{ textAlign: "center", marginTop: 20 }}>
          <button type="button" onClick={cargarMas} disabled={cargandoMas} className="sda-btn sda-btn-secundario" style={deshabilitado(estiloBotonSecundario, cargandoMas)}>
            {cargandoMas ? <Loader2 size={16} className="animate-spin" /> : <ChevronDown size={16} />}
            {cargandoMas ? "Cargando…" : "Cargar más"}
          </button>
        </div>
      )}
    </div>
  );
}
