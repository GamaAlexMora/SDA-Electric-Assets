import { useEffect, useState } from "react";
import { getTodosLosDispositivos } from "../services/firestore/dispositivos";
import { getTodasLasZonas } from "../services/firestore/zonas";
import { getTodosLosAnalisisRiesgos } from "../services/firestore/riskAnalysisService";
import { getMiembros } from "../services/firestore/miembros";
import { getEquipos } from "../services/firestore/equipos";

// Catálogos que necesitan los formularios de tareas: activos (con nombre de
// zona), DC-85, miembros y equipos. Se cargan una vez por pantalla.
export function useCatalogosTareas() {
  const [catalogos, setCatalogos] = useState({
    dispositivos: [],
    zonas: [],
    analisis: [],
    miembros: [],
    equipos: [],
    cargando: true,
    error: null,
  });

  useEffect(() => {
    let cancelado = false;
    Promise.all([
      getTodosLosDispositivos(),
      getTodasLasZonas(),
      getTodosLosAnalisisRiesgos(),
      getMiembros(),
      getEquipos(),
    ])
      .then(([dispositivos, zonas, analisis, miembros, equipos]) => {
        if (cancelado) return;
        const nombreZona = new Map(zonas.map((z) => [z.id, z.nombre]));
        setCatalogos({
          dispositivos: dispositivos
            .map((d) => ({ ...d, zonaNombre: nombreZona.get(d.zonaId) ?? "Sin zona" }))
            .sort((a, b) => a.zonaNombre.localeCompare(b.zonaNombre) || (a.nombre ?? "").localeCompare(b.nombre ?? "")),
          zonas,
          analisis,
          miembros: miembros.filter((m) => m.activo !== false),
          equipos: equipos.filter((e) => e.activo !== false),
          cargando: false,
          error: null,
        });
      })
      .catch((err) => {
        if (cancelado) return;
        console.error("Error al cargar catálogos de tareas:", err);
        setCatalogos((c) => ({ ...c, cargando: false, error: "No se pudieron cargar activos, DC-85 o personal." }));
      });
    return () => {
      cancelado = true;
    };
  }, []);

  return catalogos;
}
