import { useEffect, useState } from "react";
import { Camera, ChevronLeft, ChevronRight, Loader2, Trash2, X } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { subirFotoTarea, eliminarFotoTarea } from "../../services/firestore/tareas";
import { FOTOS_MAX_POR_TAREA } from "../../config/tareas";
import { formatearFechaHora } from "../../utils/fechas";
import { colores, estiloMensajeError } from "../../config/estilosUI";

// Fotos de evidencia de una tarea: miniaturas, visor a pantalla completa,
// subir (si puede operar) y borrar (admin o quien la subió).
export default function GaleriaFotos({ tarea, puedeSubir }) {
  const { usuarioActual, esAdmin } = useAuth();
  const fotos = tarea.fotos ?? [];
  const [indice, setIndice] = useState(null);
  const [subiendo, setSubiendo] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (indice === null) return undefined;
    const tecla = (e) => {
      if (e.key === "Escape") setIndice(null);
      if (e.key === "ArrowRight") setIndice((i) => (i + 1) % fotos.length);
      if (e.key === "ArrowLeft") setIndice((i) => (i - 1 + fotos.length) % fotos.length);
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [indice, fotos.length]);

  async function subir(e) {
    const archivos = [...e.target.files].filter((f) => f.type.startsWith("image/"));
    e.target.value = "";
    const disponibles = FOTOS_MAX_POR_TAREA - fotos.length;
    setError(archivos.length > disponibles ? `Solo se agregaron ${disponibles} (máximo ${FOTOS_MAX_POR_TAREA}).` : null);
    const lote = archivos.slice(0, Math.max(0, disponibles));
    try {
      for (let i = 0; i < lote.length; i++) {
        setSubiendo(`${i + 1}/${lote.length}`);
        await subirFotoTarea({ ...tarea, fotos: [...fotos, ...Array(i)] }, lote[i], usuarioActual);
      }
    } catch (err) {
      setError(err.message ?? "No se pudo subir la foto.");
    } finally {
      setSubiendo(null);
    }
  }

  async function borrar(foto) {
    setIndice(null);
    try {
      await eliminarFotoTarea(tarea, foto, usuarioActual);
    } catch (err) {
      setError(err.message ?? "No se pudo eliminar la foto.");
    }
  }

  const actual = indice !== null ? fotos[indice] : null;
  const puedeBorrar = (foto) => puedeSubir && (esAdmin || foto.subidaPorUid === usuarioActual?.uid);

  return (
    <div>
      {error && <div style={{ ...estiloMensajeError, marginBottom: 10 }}>{error}</div>}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {fotos.length === 0 && !puedeSubir && <span style={{ fontSize: 14, color: colores.textoSuave }}>Sin fotos.</span>}
        {fotos.map((f, i) => (
          <button
            key={f.path}
            type="button"
            onClick={() => setIndice(i)}
            style={{ padding: 0, border: `1px solid ${colores.borde}`, borderRadius: 6, overflow: "hidden", width: 96, height: 96, cursor: "zoom-in", background: colores.fondoSuave }}
          >
            <img src={f.url} alt={`Evidencia ${i + 1}`} loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
          </button>
        ))}
        {puedeSubir && fotos.length < FOTOS_MAX_POR_TAREA && (
          <label
            style={{
              width: 96,
              height: 96,
              borderRadius: 6,
              border: `1px dashed ${colores.marca}`,
              backgroundColor: colores.fondoSuave,
              color: colores.marca,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 4,
              fontSize: 12,
              fontWeight: 600,
              cursor: subiendo ? "wait" : "pointer",
            }}
          >
            {subiendo ? <Loader2 size={20} className="animate-spin" /> : <Camera size={20} />}
            {subiendo ? subiendo : "Agregar"}
            <input type="file" accept="image/*" multiple onChange={subir} disabled={Boolean(subiendo)} style={{ display: "none" }} />
          </label>
        )}
      </div>

      {actual && (
        <div
          role="dialog"
          aria-modal="true"
          onMouseDown={(e) => e.target === e.currentTarget && setIndice(null)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 10000,
            backgroundColor: "rgba(15, 23, 42, 0.92)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
        >
          <div style={{ position: "absolute", top: 12, right: 12, display: "flex", gap: 8 }}>
            {puedeBorrar(actual) && (
              <button type="button" onClick={() => borrar(actual)} aria-label="Eliminar foto" style={botonVisor}>
                <Trash2 size={18} />
              </button>
            )}
            <button type="button" onClick={() => setIndice(null)} aria-label="Cerrar" style={botonVisor}>
              <X size={20} />
            </button>
          </div>
          {fotos.length > 1 && (
            <>
              <button type="button" onClick={() => setIndice((indice - 1 + fotos.length) % fotos.length)} aria-label="Anterior" style={{ ...botonVisor, position: "absolute", left: 12 }}>
                <ChevronLeft size={22} />
              </button>
              <button type="button" onClick={() => setIndice((indice + 1) % fotos.length)} aria-label="Siguiente" style={{ ...botonVisor, position: "absolute", right: 12 }}>
                <ChevronRight size={22} />
              </button>
            </>
          )}
          <img src={actual.url} alt="Evidencia ampliada" style={{ maxWidth: "100%", maxHeight: "82vh", objectFit: "contain", borderRadius: 6 }} />
          <div style={{ color: "#E2E8F0", fontSize: 13, marginTop: 10, textAlign: "center" }}>
            {indice + 1} / {fotos.length} · {actual.subidaPorNombre ?? "—"} · {formatearFechaHora(actual.subidaEn)}
          </div>
        </div>
      )}
    </div>
  );
}

const botonVisor = {
  width: 40,
  height: 40,
  borderRadius: "50%",
  border: "none",
  backgroundColor: "rgba(255,255,255,0.15)",
  color: "#FFFFFF",
  cursor: "pointer",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
};
