import { useEffect } from "react";
import { X } from "lucide-react";
import { colores } from "../config/estilosUI";

// Marco de modal compartido (mismo aspecto que RiskAnalysisUploadModal):
// cabecera, cuerpo con scroll y pie opcional para los botones.
export default function Modal({ titulo, subtitulo, onClose, children, pie, anchoMax = 600, bloqueado = false }) {
  useEffect(() => {
    const alPresionar = (e) => {
      if (e.key === "Escape" && !bloqueado) onClose?.();
    };
    window.addEventListener("keydown", alPresionar);
    return () => window.removeEventListener("keydown", alPresionar);
  }, [onClose, bloqueado]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="sda-ui"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !bloqueado) onClose?.();
      }}
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(30, 41, 59, 0.7)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 9999,
        padding: 16,
      }}
    >
      <div
        style={{
          backgroundColor: "#FFFFFF",
          borderRadius: 12,
          width: "100%",
          maxWidth: anchoMax,
          maxHeight: "90vh",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1)",
        }}
      >
        <div
          style={{
            padding: "20px 24px",
            borderBottom: `1px solid ${colores.borde}`,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            backgroundColor: colores.fondoSuave,
          }}
        >
          <div style={{ minWidth: 0 }}>
            {subtitulo && (
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: 0.8,
                  color: colores.marca,
                }}
              >
                {subtitulo}
              </span>
            )}
            <h3 style={{ margin: 0, color: colores.texto, fontSize: 18, fontWeight: "bold" }}>{titulo}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={bloqueado}
            aria-label="Cerrar"
            className="sda-btn-icono"
            style={{ background: "none", border: "none", cursor: "pointer", color: colores.textoSuave, flexShrink: 0, padding: 4, display: "flex" }}
          >
            <X size={20} />
          </button>
        </div>

        <div style={{ padding: 24, overflowY: "auto", flex: 1 }}>{children}</div>

        {pie && (
          <div
            style={{
              padding: "16px 24px",
              borderTop: `1px solid ${colores.borde}`,
              display: "flex",
              justifyContent: "flex-end",
              flexWrap: "wrap",
              gap: 12,
              backgroundColor: colores.fondoSuave,
            }}
          >
            {pie}
          </div>
        )}
      </div>
    </div>
  );
}
