import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { collection, addDoc, doc, updateDoc, getDocs, query, orderBy, serverTimestamp } from 'firebase/firestore';
import { storage, db, auth } from "../../firebase";

export const uploadRiskAnalysisPDF = async (file, titulo, selectedDeviceIds) => {
  if (!file || file.type !== 'application/pdf') throw new Error("Archivo inválido.");
  if (!titulo) throw new Error("Debes proporcionar un título.");
  if (!selectedDeviceIds || selectedDeviceIds.length === 0) throw new Error("Selecciona al menos un dispositivo.");

  // Crea la ruta en Firebase Storage
  const storagePath = `analisis_riesgos/${Date.now()}_${file.name}`;
  const fileRef = ref(storage, storagePath);

  // Sube el archivo físico
  await uploadBytes(fileRef, file);
  
  // Obtiene la URL pública
  const downloadURL = await getDownloadURL(fileRef);

  // Guarda la referencia en Firestore
  const docRef = await addDoc(collection(db, 'analisis_riesgos'), {
    titulo: titulo.trim(),
    deviceIds: selectedDeviceIds,
    fileName: file.name,
    fileUrl: downloadURL,
    // Quién lo subió: las reglas solo dejan editarlo a esa persona o a un admin.
    subidoPor: auth.currentUser?.uid ?? null,
    uploadedAt: serverTimestamp(),
    actualizadoEn: serverTimestamp(),
  });

  return { id: docRef.id, url: downloadURL };
};

export const updateRiskAnalysis = async (docId, { titulo, deviceIds }) => {
  if (!docId) throw new Error("ID de documento requerido.");
  const docRef = doc(db, 'analisis_riesgos', docId);
  
  const payload = {
    actualizadoEn: serverTimestamp(),
  };

  if (titulo !== undefined) {
    if (!titulo.trim()) throw new Error("El título no puede estar vacío.");
    payload.titulo = titulo.trim();
  }

  if (deviceIds !== undefined) {
    payload.deviceIds = deviceIds;
  }

  await updateDoc(docRef, payload);
  return { id: docId, ...payload };
};

export const getTodosLosAnalisisRiesgos = async () => {
  const q = query(collection(db, 'analisis_riesgos'), orderBy('uploadedAt', 'desc'));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(docSnap => ({
    id: docSnap.id,
    ...docSnap.data()
  }));
};
