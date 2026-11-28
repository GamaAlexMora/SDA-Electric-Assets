// Navegación rápida de un activo a su ubicación en Mapa o Lista.
//
// El mapa guarda la pila de zonas en la URL (?ruta=raiz,hija,nieta — ver
// pages/mapa.jsx), así que basta con reconstruir la cadena de zonaPadreId
// desde la zona del dispositivo hasta la raíz.

export function rutaDeZona(zonaId, zonas) {
  const porId = new Map(zonas.map((z) => [z.id, z]));
  const ruta = [];
  const vistos = new Set();
  let actual = porId.get(zonaId);
  while (actual && !vistos.has(actual.id)) {
    vistos.add(actual.id);
    ruta.unshift(actual.id);
    actual = actual.zonaPadreId ? porId.get(actual.zonaPadreId) : null;
  }
  // Si la zona no está en el catálogo, al menos intentamos abrirla directo.
  return ruta.length ? ruta : zonaId ? [zonaId] : [];
}

// /?ruta=a,b&resaltar=<dispositivoId>: abre la sala y hace pulsar el pin.
export function urlMapaDispositivo(dispositivo, zonas) {
  const params = new URLSearchParams();
  const ruta = rutaDeZona(dispositivo.zonaId, zonas);
  if (ruta.length) params.set("ruta", ruta.join(","));
  params.set("resaltar", dispositivo.id);
  return `/?${params.toString()}`;
}

export function urlListaDispositivo(dispositivoId) {
  return `/lista?resaltar=${encodeURIComponent(dispositivoId)}`;
}
