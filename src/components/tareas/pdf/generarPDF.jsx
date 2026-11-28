import { pdf } from "@react-pdf/renderer";
import OrdenTrabajoPDF from "./OrdenTrabajoPDF";

// Este módulo se importa de forma diferida (import()) desde ExportarPDFModal:
// @react-pdf/renderer pesa bastante y solo se descarga al exportar.

async function aDataUrl(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const blob = await res.blob();
  return new Promise((resolve, reject) => {
    const lector = new FileReader();
    lector.onload = () => resolve(lector.result);
    lector.onerror = reject;
    lector.readAsDataURL(blob);
  });
}

// Descarga las fotos y las incrusta como data URL. Si alguna falla (red,
// CORS del bucket en producción) se marca como "no disponible" y el PDF se
// genera igual; se devuelve cuántas fallaron para avisar al usuario.
async function precargarFotos(tareas, onProgreso) {
  const todas = tareas.flatMap((t) => t.fotos ?? []);
  const mapa = new Map();
  let fallidas = 0;
  let hechas = 0;
  const LOTE = 4;
  for (let i = 0; i < todas.length; i += LOTE) {
    await Promise.all(
      todas.slice(i, i + LOTE).map(async (f) => {
        try {
          mapa.set(f.path, await aDataUrl(f.url));
        } catch (err) {
          console.warn("Foto no incluida en el PDF:", f.path, err);
          fallidas++;
        } finally {
          hechas++;
          onProgreso?.(`Preparando fotos ${hechas}/${todas.length}…`);
        }
      })
    );
  }
  return { mapa, fallidas };
}

export async function generarPDFOrdenTrabajo({ tareas, filtro, emitidoPor, zonas, incluirAnexo, onProgreso }) {
  const { mapa, fallidas } = incluirAnexo ? await precargarFotos(tareas, onProgreso) : { mapa: new Map(), fallidas: 0 };
  let logo = null;
  try {
    logo = await aDataUrl("/lightning.png");
  } catch {
    // Sin logo el encabezado sigue siendo legible.
  }
  onProgreso?.("Generando PDF…");
  const fechaEmision = new Date().toLocaleString("es-MX", { dateStyle: "long", timeStyle: "short" });
  const blob = await pdf(
    <OrdenTrabajoPDF
      tareas={tareas}
      filtro={filtro}
      emitidoPor={emitidoPor}
      fechaEmision={fechaEmision}
      zonas={zonas}
      fotos={mapa}
      logo={logo}
      incluirAnexo={incluirAnexo}
    />
  ).toBlob();
  return { blob, fotosFallidas: fallidas };
}
