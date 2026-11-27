import { useMemo, useState } from "react";
import { ChevronDown, ChevronRight, Search, X } from "lucide-react";
import { TIPO_LABELS } from "../../config/deviceSchemas";
import { colores, estiloInput, estiloChip } from "../../config/estilosUI";

// Buscador múltiple de activos eléctricos, agrupado por zona (mismo patrón
// visual que el selector del modal DC-85). Opcional: la tarea puede no
// tener activos y vincularlos después.
export default function SelectorDispositivos({ dispositivos, seleccion, onChange, deshabilitado = false }) {
  const [busqueda, setBusqueda] = useState("");
  const [abiertas, setAbiertas] = useState({});

  const porId = useMemo(() => new Map(dispositivos.map((d) => [d.id, d])), [dispositivos]);
  const termino = busqueda.trim().toLowerCase();

  const porZona = useMemo(() => {
    const grupos = new Map();
    for (const d of dispositivos) {
      const coincide =
        !termino ||
        d.nombre?.toLowerCase().includes(termino) ||
        d.zonaNombre?.toLowerCase().includes(termino) ||
        TIPO_LABELS[d.tipo]?.toLowerCase().includes(termino);
      if (!coincide) continue;
      if (!grupos.has(d.zonaNombre)) grupos.set(d.zonaNombre, []);
      grupos.get(d.zonaNombre).push(d);
    }
    return [...grupos.entries()];
  }, [dispositivos, termino]);

  const alternar = (id) => onChange(seleccion.includes(id) ? seleccion.filter((x) => x !== id) : [...seleccion, id]);

  return (
    <div>
      {seleccion.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
          {seleccion.map((id) => (
            <span key={id} style={estiloChip()}>
              {porId.get(id)?.nombre ?? "Activo eliminado"}
              {!deshabilitado && (
                <button
                  type="button"
                  onClick={() => alternar(id)}
                  aria-label="Quitar"
                  style={{ background: "none", border: "none", padding: 0, cursor: "pointer", color: "inherit", display: "flex" }}
                >
                  <X size={12} />
                </button>
              )}
            </span>
          ))}
        </div>
      )}
      {!deshabilitado && (
        <>
          <div style={{ position: "relative", marginBottom: 8 }}>
            <Search size={16} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: colores.textoTenue }} />
            <input
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por nombre, zona o tipo…"
              style={{ ...estiloInput, paddingLeft: 36 }}
            />
          </div>
          <div
            style={{
              border: `1px solid ${colores.borde}`,
              borderRadius: 6,
              padding: 12,
              maxHeight: 220,
              overflowY: "auto",
              backgroundColor: colores.fondoSuave,
            }}
          >
            {porZona.length === 0 && <span style={{ fontSize: 14, color: colores.textoSuave }}>Sin resultados.</span>}
            {porZona.map(([zona, lista]) => {
              const abierta = termino ? true : abiertas[zona] ?? false;
              const marcados = lista.filter((d) => seleccion.includes(d.id)).length;
              return (
                <div key={zona} style={{ marginBottom: 8 }}>
                  <button
                    type="button"
                    onClick={() => setAbiertas((a) => ({ ...a, [zona]: !abierta }))}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      background: "none",
                      border: "none",
                      padding: 0,
                      cursor: "pointer",
                      color: colores.marca,
                      fontSize: 13,
                      fontWeight: "bold",
                      textTransform: "uppercase",
                    }}
                  >
                    {abierta ? <ChevronDown size={14} /> : <ChevronRight size={14} />} {zona}
                    <span style={{ color: colores.textoTenue, fontWeight: 500 }}>
                      ({lista.length}
                      {marcados ? ` · ${marcados} sel.` : ""})
                    </span>
                  </button>
                  {abierta && (
                    <div style={{ display: "flex", flexDirection: "column", gap: 6, padding: "6px 0 0 20px" }}>
                      {lista.map((d) => (
                        <label key={d.id} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, color: colores.texto, cursor: "pointer" }}>
                          <input type="checkbox" checked={seleccion.includes(d.id)} onChange={() => alternar(d.id)} />
                          {d.nombre}
                          <span style={{ color: colores.textoTenue, fontSize: 12 }}>{TIPO_LABELS[d.tipo]}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
