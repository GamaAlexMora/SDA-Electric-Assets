import { useEffect, useState } from "react";
import { CheckCircle2, Info, X } from "lucide-react";
import { suscribirToasts } from "../utils/toast";
import { colores } from "../config/estilosUI";

const ESTILOS = {
  exito: { icono: CheckCircle2, color: colores.exito, borde: colores.exitoBorde },
  info: { icono: Info, color: colores.marca, borde: colores.marcaBordeSuave },
};

// Pila de avisos abajo a la derecha. role="status" para lectores de pantalla.
export default function ToastHost() {
  const [toasts, setToasts] = useState([]);

  useEffect(
    () =>
      suscribirToasts((t) => {
        setToasts((lista) => [...lista, t]);
        setTimeout(() => setToasts((lista) => lista.filter((x) => x.id !== t.id)), t.duracionMs);
      }),
    []
  );

  const cerrar = (id) => setToasts((lista) => lista.filter((x) => x.id !== id));

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: "fixed",
        right: 16,
        bottom: 16,
        zIndex: 10000,
        display: "flex",
        flexDirection: "column",
        gap: 10,
        maxWidth: "min(380px, calc(100vw - 32px))",
        pointerEvents: "none",
      }}
    >
      {toasts.map((t) => {
        const e = ESTILOS[t.tipo] ?? ESTILOS.info;
        const Icono = e.icono;
        return (
          <div
            key={t.id}
            className="sda-toast"
            style={{
              pointerEvents: "auto",
              display: "flex",
              alignItems: "flex-start",
              gap: 10,
              backgroundColor: "#FFFFFF",
              border: `1px solid ${e.borde}`,
              borderLeft: `4px solid ${e.color}`,
              borderRadius: 8,
              padding: "12px 14px",
              boxShadow: "0 10px 25px -8px rgba(15, 23, 42, 0.25)",
              fontSize: 14,
              color: colores.texto,
              lineHeight: 1.4,
            }}
          >
            <Icono size={18} color={e.color} style={{ flexShrink: 0, marginTop: 1 }} />
            <span style={{ flex: 1 }}>{t.mensaje}</span>
            <button
              type="button"
              onClick={() => cerrar(t.id)}
              aria-label="Cerrar aviso"
              className="sda-btn-icono"
              style={{ background: "none", border: "none", padding: 2, cursor: "pointer", color: colores.textoTenue, display: "flex" }}
            >
              <X size={16} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
