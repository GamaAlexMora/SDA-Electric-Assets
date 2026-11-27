import { useEffect, useMemo } from "react";
import { Camera, X } from "lucide-react";
import { FOTOS_MAX_POR_TAREA } from "../../config/tareas";
import { colores } from "../../config/estilosUI";

// Selección local de fotos (antes de subir). `archivos` es un array de File.
export default function SelectorFotos({ archivos, onChange, maximo = FOTOS_MAX_POR_TAREA }) {
  const previas = useMemo(() => archivos.map((f) => URL.createObjectURL(f)), [archivos]);
  useEffect(() => () => previas.forEach((u) => URL.revokeObjectURL(u)), [previas]);

  function agregar(e) {
    const nuevos = [...e.target.files].filter((f) => f.type.startsWith("image/"));
    onChange([...archivos, ...nuevos].slice(0, maximo));
    e.target.value = "";
  }

  return (
    <div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {previas.map((url, i) => (
          <div key={url} style={{ position: "relative", width: 84, height: 84 }}>
            <img
              src={url}
              alt={`Foto ${i + 1}`}
              style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 6, border: `1px solid ${colores.borde}` }}
            />
            <button
              type="button"
              onClick={() => onChange(archivos.filter((_, j) => j !== i))}
              aria-label="Quitar foto"
              style={{
                position: "absolute",
                top: -6,
                right: -6,
                width: 22,
                height: 22,
                borderRadius: "50%",
                border: "none",
                backgroundColor: colores.texto,
                color: "#FFFFFF",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <X size={13} />
            </button>
          </div>
        ))}
        {archivos.length < maximo && (
          <label
            style={{
              width: 84,
              height: 84,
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
              cursor: "pointer",
            }}
          >
            <Camera size={20} />
            Agregar
            <input type="file" accept="image/*" multiple onChange={agregar} style={{ display: "none" }} />
          </label>
        )}
      </div>
      <p style={{ margin: "6px 0 0", fontSize: 12, color: colores.textoSuave }}>
        Hasta {maximo} fotos. Se optimizan automáticamente antes de subir.
      </p>
    </div>
  );
}
