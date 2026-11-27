import { useState } from "react";
import { FileText, Search } from "lucide-react";
import { colores, estiloInput } from "../../config/estilosUI";

// Selector múltiple opcional de documentos DC-85 (Análisis de Riesgos).
export default function SelectorAnalisis({ analisis, seleccion, onChange }) {
  const [busqueda, setBusqueda] = useState("");
  const termino = busqueda.trim().toLowerCase();
  const visibles = analisis.filter(
    (a) => !termino || (a.titulo || a.fileName || "").toLowerCase().includes(termino)
  );
  const alternar = (id) => onChange(seleccion.includes(id) ? seleccion.filter((x) => x !== id) : [...seleccion, id]);

  return (
    <div>
      {analisis.length > 6 && (
        <div style={{ position: "relative", marginBottom: 8 }}>
          <Search size={16} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: colores.textoTenue }} />
          <input
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar DC-85…"
            style={{ ...estiloInput, paddingLeft: 36 }}
          />
        </div>
      )}
      <div
        style={{
          border: `1px solid ${colores.borde}`,
          borderRadius: 6,
          padding: 12,
          maxHeight: 180,
          overflowY: "auto",
          backgroundColor: colores.fondoSuave,
          display: "flex",
          flexDirection: "column",
          gap: 8,
        }}
      >
        {analisis.length === 0 && (
          <span style={{ fontSize: 14, color: colores.textoSuave }}>No hay documentos DC-85 registrados.</span>
        )}
        {visibles.map((a) => (
          <label key={a.id} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, color: colores.texto, cursor: "pointer" }}>
            <input type="checkbox" checked={seleccion.includes(a.id)} onChange={() => alternar(a.id)} />
            <FileText size={15} color={colores.marca} style={{ flexShrink: 0 }} />
            {a.titulo || a.fileName}
          </label>
        ))}
      </div>
    </div>
  );
}
