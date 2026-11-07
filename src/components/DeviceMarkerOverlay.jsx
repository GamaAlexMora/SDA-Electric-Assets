import { ESTADOS, ESTADO_DEFAULT } from "../config/estados";
import { DEVICE_ICONS } from "../config/deviceIcons"; // Tu nuevo diccionario
import { Zap } from "lucide-react"; // Icono de respaldo (fallback)

// Pines {x,y} (posición normalizada 0-1) sobre lo que haya renderizado
// ZonaBackground debajo. En modoColocar, un clic en espacio vacío llama a
// onColocar(x, y) — así el usuario nunca tiene que escribir coordenadas a mano.
export default function DeviceMarkerOverlay({
  dispositivos,
  onSelect,
  modoColocar = false,
  onColocar,
}) {
  const handleClickFondo = (e) => {
    if (!modoColocar) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    onColocar(x, y);
  };

  return (
    <div
      onClick={handleClickFondo}
      style={{
        position: "absolute",
        inset: 0,
        cursor: modoColocar ? "crosshair" : "default",
      }}
    >
      {dispositivos.map((dispositivo) => {
        const estado = ESTADOS[dispositivo.estadoActual] ?? ESTADOS[ESTADO_DEFAULT];
        
        // Obtenemos el icono dinámico; si falta en el diccionario, usa el rayo (Zap)
        const IconoComponente = DEVICE_ICONS[dispositivo.tipo] || Zap;

        return (
          <button
            key={dispositivo.id}
            title={dispositivo.nombre}
            onClick={(e) => {
              e.stopPropagation();
              onSelect(dispositivo.id);
            }}
            style={{
              position: "absolute",
              left: `${dispositivo.x * 100}%`,
              top: `${dispositivo.y * 100}%`,
              transform: "translate(-50%, -50%)",
              // Aumentamos ligeramente el tamaño para que el icono encaje bien
              width: 32,
              height: 32,
              borderRadius: "50%",
              background: "white", 
              border: `3px solid ${estado.color}`,
              color: estado.color, // Aplica el color de estado al SVG del icono
              boxShadow: "0 1px 4px rgba(15, 23, 42, 0.45)",
              cursor: "pointer",
              padding: 0,
              // Flex para centrar el icono de lucide perfectamente
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transition: "transform 0.1s",
            }}
            onMouseOver={(e) => (e.currentTarget.style.transform = "translate(-50%, -50%) scale(1.2)")}
            onMouseOut={(e) => (e.currentTarget.style.transform = "translate(-50%, -50%) scale(1)")}
          >
            <IconoComponente size={18} strokeWidth={2.5} />
          </button>
        );
      })}
    </div>
  );
}