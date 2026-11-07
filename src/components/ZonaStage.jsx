// Envuelve el contenido de una zona hoja (fondo + marcadores de dispositivos)
// en un recuadro que respeta la proporción real de la sala (ancho/alto
// tomados del plano original SDA.svg) cuando no tiene SVG propio ni foto —
// así el marco se ve cuadrado, rectangular angosto, etc. según corresponda,
// en vez de siempre estirarse a pantalla completa. Los dispositivos se
// posicionan (0-1) relativos a este mismo recuadro, no al contenedor
// completo, para que "colocar" y "ver" coincidan.
export default function ZonaStage({ zona, children }) {
  const tieneFormaPropia = zona?.tieneSvgPersonalizado || zona?.fotoFondoUrl;
  const tieneProporcion = zona?.anchoRelativo && zona?.altoRelativo;

  if (tieneFormaPropia || !tieneProporcion) {
    return <div style={{ position: "relative", width: "100%", height: "100%" }}>{children}</div>;
  }

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        boxSizing: "border-box",
        padding: 24,
      }}
    >
      <div
        style={{
          position: "relative",
          width: "92%",
          maxWidth: "92%",
          maxHeight: "92%",
          aspectRatio: `${zona.anchoRelativo} / ${zona.altoRelativo}`,
        }}
      >
        {children}
      </div>
    </div>
  );
}
