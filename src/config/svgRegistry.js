import Mapa from "../assets/SDA.svg?react";
import Auditorio from "../assets/Auditorio.svg?react";
import Caseta3SVG from "../assets/Caseta_3.svg?react";
import Caseta2SVG from "../assets/Caseta_2.svg?react";

// El mapa general no es una zona en Firestore (es el punto de entrada, zonaActual = null).
export const MAPA_RAIZ = Mapa;

// Único lugar donde se registra un SVG dibujado a mano para una zona.
// Para agregar una nueva zona con arte propio: dibujar el SVG, importarlo aquí,
// y poner tieneSvgPersonalizado: true + svgAsset: "<nombre>" en su doc de Firestore.
export const svgRegistry = {
  Auditorio,
  "caseta_3": Caseta3SVG,
  "caseta_2": Caseta2SVG,
};
