import { FOTO_CALIDAD_JPEG, FOTO_MAX_LADO_PX } from "../config/tareas";

// Reduce una foto del celular (a menudo 4000px / 5MB) a un JPEG de lado
// máximo FOTO_MAX_LADO_PX antes de subirla: ahorra Storage, datos móviles
// en campo y hace que el anexo fotográfico del PDF pese poco.
// Sin dependencias: usa createImageBitmap + canvas del navegador.
export async function comprimirImagen(file, { maxLado = FOTO_MAX_LADO_PX, calidad = FOTO_CALIDAD_JPEG } = {}) {
  if (!file?.type?.startsWith("image/")) throw new Error("El archivo no es una imagen.");

  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const escala = Math.min(1, maxLado / Math.max(bitmap.width, bitmap.height));
  const ancho = Math.round(bitmap.width * escala);
  const alto = Math.round(bitmap.height * escala);

  const canvas = document.createElement("canvas");
  canvas.width = ancho;
  canvas.height = alto;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#FFFFFF"; // PNG con transparencia -> fondo blanco en JPEG
  ctx.fillRect(0, 0, ancho, alto);
  ctx.drawImage(bitmap, 0, 0, ancho, alto);
  bitmap.close?.();

  const blob = await new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("No se pudo procesar la imagen."))), "image/jpeg", calidad)
  );
  return { blob, ancho, alto };
}
