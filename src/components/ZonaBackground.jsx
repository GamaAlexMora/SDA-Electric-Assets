import { MAPA_RAIZ, svgRegistry } from "../config/svgRegistry";
import { theme } from "../config/theme";

const estiloFondo = { width: "100%", height: "100%", display: "block" };

// Elige el SVG dibujado a mano (mapa general o zona con tieneSvgPersonalizado),
// o cae en un fondo genérico (foto, si existe, si no un marco simple con el
// nombre) para las zonas que todavía no tienen arte propio.
export default function ZonaBackground({ zona, onClick, onMouseOver, onMouseOut }) {
  if (!zona) {
    const Componente = MAPA_RAIZ;
    return (
      <Componente
        onClick={onClick}
        onMouseOver={onMouseOver}
        onMouseOut={onMouseOut}
        style={estiloFondo}
      />
    );
  }

  if (zona.tieneSvgPersonalizado && svgRegistry[zona.svgAsset]) {
    const Componente = svgRegistry[zona.svgAsset];
    return (
      <Componente
        onClick={onClick}
        onMouseOver={onMouseOver}
        onMouseOut={onMouseOut}
        style={estiloFondo}
      />
    );
  }

  if (zona.fotoFondoUrl) {
    return <img src={zona.fotoFondoUrl} alt={zona.nombre} style={{ ...estiloFondo, objectFit: "contain" }} />;
  }

  return (
    <div
      style={{
        ...estiloFondo,
        background: `repeating-linear-gradient(45deg, ${theme.bg}, ${theme.bg} 10px, #F1F5F9 10px, #F1F5F9 20px)`,
        border: `2px dashed ${theme.borderStrong}`,
        boxSizing: "border-box",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: theme.textSecondary,
        fontSize: 22,
        fontWeight: 600,
        fontFamily: theme.fontFamily,
      }}
    >
      {zona.nombre}
    </div>
  );
}
