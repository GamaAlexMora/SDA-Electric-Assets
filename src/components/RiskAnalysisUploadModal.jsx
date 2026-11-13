import React, { useState, useEffect } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../firebase'; // Ajusta la ruta si es necesario
import { uploadRiskAnalysisPDF } from "../services/firestore/riskAnalysisService"; // Ajusta la ruta
import { FileUp, Loader2, X, ChevronDown } from 'lucide-react';

export default function RiskAnalysisUploadModal({ onClose, onSuccess }) {
  const [titulo, setTitulo] = useState('');
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  
  const [devicesByZone, setDevicesByZone] = useState({});
  const [selectedDevices, setSelectedDevices] = useState([]);
  const [loadingDevices, setLoadingDevices] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // 1. Consultar la colección de ZONAS para hacer un "diccionario" de IDs a Nombres
        const zonasSnapshot = await getDocs(collection(db, 'zonas'));
        const zonasMap = {};
        zonasSnapshot.docs.forEach(doc => {
          // Asumo que el documento de la zona tiene un campo "nombre"
          zonasMap[doc.id] = doc.data().nombre || 'Zona sin nombre'; 
        });

        // 2. Consultar la colección de DISPOSITIVOS
        const querySnapshot = await getDocs(collection(db, 'dispositivos'));
        const devices = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

        // 3. Agrupar cruzando los datos
        const grouped = devices.reduce((acc, dev) => {
          // IMPORTANTE: Cambia 'zonaId' si en tu BD de Firestore el campo se llama distinto (ej. idZona, zona_id)
          const idDeLaZona = dev.zonaId; 
          
          // Busca el nombre real en nuestro diccionario usando el ID, si no existe usa 'Sin Zona Asignada'
          const zoneName = zonasMap[idDeLaZona] || dev.zona || 'Sin Zona Asignada';
          
          if (!acc[zoneName]) acc[zoneName] = [];
          acc[zoneName].push(dev);
          return acc;
        }, {});

        setDevicesByZone(grouped);
      } catch (err) {
        console.error("Error cargando datos:", err);
        setError("No se pudieron cargar los dispositivos.");
      } finally {
        setLoadingDevices(false);
      }
    };
    fetchData();
  }, []);

  const handleToggleDevice = (deviceId) => {
    setSelectedDevices(prev => 
      prev.includes(deviceId) ? prev.filter(id => id !== deviceId) : [...prev, deviceId]
    );
  };

  const handleUpload = async (e) => {
    e.preventDefault(); // Evitar recarga del form
    if (!titulo.trim()) return setError("El título es obligatorio.");
    if (!file) return setError("Debes seleccionar un archivo PDF.");
    if (selectedDevices.length === 0) return setError("Selecciona al menos un dispositivo.");

    setUploading(true);
    setError(null);
    
    try {
      // Llamamos a la función que actualizamos en el paso anterior
      await uploadRiskAnalysisPDF(file, titulo, selectedDevices);
      onSuccess(); // Cierra el modal y refresca (Firestore en tiempo real hará el resto)
    } catch (err) {
      console.error(err);
      setError("Error al subir el documento. Revisa tu conexión y reglas de Storage.");
      setUploading(false);
    }
  };

  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(30, 41, 59, 0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '16px' }}>
      
      {/* Contenedor del Modal */}
      <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', width: '100%', maxWidth: '600px', maxHeight: '90vh', display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)' }}>
        
        {/* Cabecera del Modal */}
        <div style={{ padding: '20px 24px', borderBottom: '1px solid #D6D3D1', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#FAF9F6' }}>
          <h3 style={{ margin: 0, color: '#334155', fontSize: '18px', fontWeight: 'bold' }}>Nuevo Análisis de Riesgos</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
            <X size={20} />
          </button>
        </div>

        {/* Cuerpo del Formulario con Scroll */}
        <div style={{ padding: '24px', overflowY: 'auto', flex: 1 }}>
          {error && <div style={{ color: '#b91c1c', backgroundColor: '#fef2f2', padding: '12px', borderRadius: '6px', marginBottom: '20px', fontSize: '14px', border: '1px solid #f87171' }}>{error}</div>}

          <form id="uploadForm" onSubmit={handleUpload} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            
            {/* Campo: Título */}
            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '600', color: '#334155' }}>1. Título del Documento</label>
              <input 
                type="text" 
                placeholder="Ej. DC-83 Tableros Zona Sur" 
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                style={{ width: '100%', boxSizing: 'border-box', padding: '10px 14px', borderRadius: '6px', border: '1px solid #D6D3D1', outline: 'none' }}
              />
            </div>

            {/* Campo: Archivo PDF */}
            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '600', color: '#334155' }}>2. Archivo PDF</label>
              <input 
                type="file" 
                accept="application/pdf"
                onChange={(e) => setFile(e.target.files[0])}
                style={{ width: '100%', boxSizing: 'border-box', padding: '8px', borderRadius: '6px', border: '1px dashed #0F766E', backgroundColor: '#FAF9F6', color: '#334155', cursor: 'pointer' }}
              />
            </div>

            {/* Campo: Selector de Dispositivos */}
            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: '600', color: '#334155' }}>
                3. Vincular Dispositivos ({selectedDevices.length} seleccionados)
              </label>
              
              <div style={{ border: '1px solid #D6D3D1', borderRadius: '6px', padding: '12px', maxHeight: '200px', overflowY: 'auto', backgroundColor: '#FAF9F6' }}>
                {loadingDevices ? (
                  <span style={{ fontSize: '14px', color: '#64748b' }}>Cargando zonas...</span>
                ) : (
                  Object.entries(devicesByZone).map(([zoneName, devices]) => (
                    <div key={zoneName} style={{ marginBottom: '12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#0F766E', fontSize: '13px', fontWeight: 'bold', marginBottom: '6px', textTransform: 'uppercase' }}>
                        <ChevronDown size={14} /> {zoneName}
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', paddingLeft: '20px' }}>
                        {devices.map(dev => (
                          <label key={dev.id} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', color: '#334155', cursor: 'pointer' }}>
                            <input
                              type="checkbox"
                              checked={selectedDevices.includes(dev.id)}
                              onChange={() => handleToggleDevice(dev.id)}
                              style={{ cursor: 'pointer' }}
                            />
                            {dev.nombre || dev.tipo || `Dispositivo ${dev.id.substring(0,6)}`}
                          </label>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </form>
        </div>

        {/* Footer con Botones */}
        <div style={{ padding: '16px 24px', borderTop: '1px solid #D6D3D1', display: 'flex', justifyContent: 'flex-end', gap: '12px', backgroundColor: '#FAF9F6' }}>
          <button type="button" onClick={onClose} disabled={uploading} style={{ padding: '10px 16px', border: '1px solid #D6D3D1', backgroundColor: '#FFFFFF', color: '#334155', borderRadius: '6px', cursor: 'pointer', fontWeight: '600' }}>
            Cancelar
          </button>
          <button type="submit" form="uploadForm" disabled={uploading} style={{ padding: '10px 16px', border: 'none', backgroundColor: '#0F766E', color: '#FFFFFF', borderRadius: '6px', cursor: uploading ? 'not-allowed' : 'pointer', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '8px' }}>
            {uploading ? <><Loader2 size={16} className="animate-spin" /> Subiendo...</> : <><FileUp size={16} /> Guardar DC-83</>}
          </button>
        </div>

      </div>
    </div>
  );
}