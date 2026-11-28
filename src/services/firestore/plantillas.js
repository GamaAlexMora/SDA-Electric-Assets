import {
  collection,
  doc,
  getDocs,
  query,
  where,
  orderBy,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  runTransaction,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";
import { db } from "../../firebase";
import { URGENCIAS, FRECUENCIAS, URGENCIA_DEFAULT } from "../../config/tareas";
import { construirAsignacion, resumirDispositivos, resumirAnalisis } from "./tareas";
import { inicioDia, sumarDias, claveFecha, aDate } from "../../utils/fechas";

// `plantillas_mantenimiento`: mantenimiento rutinario (preventivo) que se
// repite cada semana o cada mes. No hay Cloud Functions, así que las
// tareas concretas se generan desde el navegador al abrir el panel
// (materializarTareasRutinarias). Cada ocurrencia tiene id determinista
// "<plantillaId>_<AAAA-MM-DD>", así que aunque dos personas abran el panel
// al mismo tiempo no se duplica nada.

const plantillasRef = collection(db, "plantillas_mantenimiento");
const mapDoc = (d) => ({ id: d.id, ...d.data() });

// Hasta cuántos días hacia adelante se generan tareas rutinarias.
export const HORIZONTE_RUTINAS_DIAS = 35;

export function suscribirPlantillas(callback, onError) {
  return onSnapshot(query(plantillasRef, orderBy("titulo")), (snap) => callback(snap.docs.map(mapDoc)), onError);
}

export async function getPlantillasActivas() {
  const snap = await getDocs(query(plantillasRef, where("activa", "==", true)));
  return snap.docs.map(mapDoc);
}

function normalizarFrecuencia(frecuencia) {
  if (!FRECUENCIAS[frecuencia?.tipo]) throw new Error("Frecuencia inválida.");
  if (frecuencia.tipo === "semanal") {
    const dia = Number(frecuencia.diaSemana);
    if (!(dia >= 0 && dia <= 6)) throw new Error("Día de la semana inválido.");
    return { tipo: "semanal", diaSemana: dia, diaMes: null };
  }
  // 1-28 para que exista en todos los meses.
  const dia = Number(frecuencia.diaMes);
  if (!(dia >= 1 && dia <= 28)) throw new Error("El día del mes debe estar entre 1 y 28.");
  return { tipo: "mensual", diaSemana: null, diaMes: dia };
}

function armarPlantilla({ titulo, descripcion, urgencia, frecuencia, asignacion, dispositivos, analisis, inicio }) {
  if (!titulo?.trim()) throw new Error("El título es obligatorio.");
  if (!URGENCIAS[urgencia]) throw new Error("Nivel de urgencia inválido.");
  return {
    titulo: titulo.trim(),
    descripcion: descripcion?.trim() ?? "",
    urgencia,
    frecuencia: normalizarFrecuencia(frecuencia),
    ...construirAsignacion(asignacion),
    ...resumirDispositivos(dispositivos ?? []),
    ...resumirAnalisis(analisis ?? []),
    inicio: Timestamp.fromDate(inicioDia(inicio ?? new Date())),
  };
}

export async function createPlantilla(datos, usuario) {
  const ref = await addDoc(plantillasRef, {
    ...armarPlantilla({ urgencia: URGENCIA_DEFAULT, ...datos }),
    activa: true,
    creadoPor: usuario.uid,
    creadoEn: serverTimestamp(),
    actualizadoEn: serverTimestamp(),
  });
  return ref.id;
}

// Los cambios aplican a las ocurrencias que se generen de aquí en adelante;
// las tareas ya generadas conservan sus datos.
export async function updatePlantilla(id, datos) {
  await updateDoc(doc(db, "plantillas_mantenimiento", id), {
    ...armarPlantilla(datos),
    actualizadoEn: serverTimestamp(),
  });
}

export async function setPlantillaActiva(id, activa) {
  await updateDoc(doc(db, "plantillas_mantenimiento", id), { activa: Boolean(activa), actualizadoEn: serverTimestamp() });
}

export async function deletePlantilla(id) {
  await deleteDoc(doc(db, "plantillas_mantenimiento", id));
}

// Fechas (inicio de día) en que toca la plantilla dentro de [desde, hasta).
export function ocurrencias(plantilla, desde, hasta) {
  const inicio = inicioDia(aDate(plantilla.inicio) ?? desde);
  const fechas = [];
  for (let d = inicioDia(desde > inicio ? desde : inicio); d < hasta; d = sumarDias(d, 1)) {
    const f = plantilla.frecuencia;
    if (f.tipo === "semanal" && d.getDay() === f.diaSemana) fechas.push(d);
    if (f.tipo === "mensual" && d.getDate() === f.diaMes) fechas.push(d);
  }
  return fechas;
}

export function idOcurrencia(plantillaId, fecha) {
  return `${plantillaId}_${claveFecha(fecha)}`;
}

// Genera las tareas rutinarias que falten en [desde, hasta), sin crear
// nada en el pasado ni más allá de HORIZONTE_RUTINAS_DIAS. Devuelve
// cuántas creó. Los conflictos (otra persona la creó primero) se ignoran.
export async function materializarTareasRutinarias(plantillas, desde, hasta, usuario) {
  const hoy = inicioDia();
  const limiteSuperior = sumarDias(hoy, HORIZONTE_RUTINAS_DIAS);
  const rangoDesde = desde > hoy ? desde : hoy;
  const rangoHasta = hasta < limiteSuperior ? hasta : limiteSuperior;
  if (rangoDesde >= rangoHasta) return 0;

  let creadas = 0;
  for (const p of plantillas) {
    if (!p.activa) continue;
    for (const fecha of ocurrencias(p, rangoDesde, rangoHasta)) {
      const tareaRef = doc(db, "tareas", idOcurrencia(p.id, fecha));
      try {
        const creada = await runTransaction(db, async (tx) => {
          const snap = await tx.get(tareaRef);
          if (snap.exists()) return false;
          tx.set(tareaRef, {
            titulo: p.titulo,
            descripcion: p.descripcion ?? "",
            tipo: "rutinaria",
            urgencia: p.urgencia,
            estado: "pendiente",
            fechaProgramada: Timestamp.fromDate(fecha),
            asignacion: p.asignacion,
            asignadoA: p.asignadoA,
            dispositivoIds: p.dispositivoIds ?? [],
            dispositivosResumen: p.dispositivosResumen ?? [],
            analisisRiesgoIds: p.analisisRiesgoIds ?? [],
            analisisResumen: p.analisisResumen ?? [],
            fotos: [],
            plantillaId: p.id,
            creadoPor: usuario.uid,
            creadoPorNombre: "Programación automática",
            creadoEn: serverTimestamp(),
            actualizadoEn: serverTimestamp(),
            iniciadaEn: null,
            completadaEn: null,
            completadaPor: null,
            notasCierre: null,
          });
          return true;
        });
        if (creada) creadas++;
      } catch (err) {
        console.warn(`No se pudo generar la rutina ${tareaRef.id}:`, err);
      }
    }
  }
  return creadas;
}
