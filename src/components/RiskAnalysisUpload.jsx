// src/components/RiskAnalysisUpload.jsx
import React, { useState, useEffect, useRef } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import { uploadRiskAnalysisPDF } from '../services/firestore/riskAnalysisService';
import { FileUp, Loader2, CheckCircle, FileText, ChevronDown } from 'lucide-react';

export default function RiskAnalysisUpload({ onUploadSuccess }) {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [status, setStatus] = useState('idle');
  
  // Estados para los dispositivos y selecciones
  const [devicesByZone, setDevicesByZone] = useState({});
  const [selectedDevices, setSelectedDevices] = useState([]);
  const [loadingDevices, setLoadingDevices] = useState(true);
  
  const fileInputRef = useRef(null);

  useEffect(() => {
    const fetchDevices = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, 'devices'));
        const devices = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));

        // Agrupar los dispositivos por la propiedad 'zona' (ajusta el nombre del campo si en tu BD es diferente)
        const grouped = devices.reduce((acc, dev) => {
          const zoneName = dev.zona || 'Sin Zona Asignada';
          if (!acc[zoneName]) acc[zoneName] = [];
          acc[zoneName].push(dev);
          return acc;
        }, {});

        setDevicesByZone(grouped);
      } catch (error) {
        console.error("Error al cargar dispositivos:", error);
      } finally {
        setLoadingDevices(false);
      }
    };
    fetchDevices();
  }, []);

  const handleToggleDevice = (deviceId) => {
    setSelectedDevices(prev => 
      prev.includes(deviceId) 
        ? prev.filter(id => id !== deviceId) 
        : [...prev, deviceId]
    );
  };

  const handleUpload = async () => {
    if (!file || selectedDevices.length === 0) return;
    setUploading(true);
    setStatus('idle');
    
    try {
      await uploadRiskAnalysisPDF(file, selectedDevices);
      setStatus('success');
      setFile(null);
      setSelectedDevices([]);
      if (fileInputRef.current) fileInputRef.current.value = '';
      if (onUploadSuccess) onUploadSuccess();
    } catch (error) {
      console.error(error);
      setStatus('error');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="bg-[#FFFFFF] p-6 rounded-lg border border-[#D6D3D1] shadow-sm max-w-2xl">
      <h3 className="text-lg font-semibold text-[#334155] mb-4 flex items-center gap-2">
        <FileText className="text-[#0F766E]" size={20} />
        Vincular Análisis de Riesgos
      </h3>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Columna Izquierda: Archivo */}
        <div className="flex flex-col gap-4">
          <label className="text-sm font-medium text-[#334155]">1. Selecciona el PDF</label>
          <input
            type="file"
            accept="application/pdf"
            ref={fileInputRef}
            onChange={(e) => setFile(e.target.files[0])}
            disabled={uploading}
            className="block w-full text-sm text-[#334155] file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-[#FAF9F6] file:text-[#0F766E] file:border file:border-[#D6D3D1] hover:file:bg-gray-100 transition-colors"
          />

          <button
            onClick={handleUpload}
            disabled={!file || selectedDevices.length === 0 || uploading}
            className="mt-auto flex items-center justify-center gap-2 bg-[#0F766E] text-[#FFFFFF] py-2 px-4 rounded-md font-medium hover:bg-teal-800 disabled:bg-[#D6D3D1] disabled:text-[#334155] transition-colors"
          >
            {uploading ? <><Loader2 className="animate-spin" size={18} /> Subiendo...</> : <><FileUp size={18} /> Guardar Documento</>}
          </button>
        </div>

        {/* Columna Derecha: Selector de Dispositivos por Zona */}
        <div className="flex flex-col gap-2 max-h-[300px] overflow-y-auto pr-2 border-l border-[#D6D3D1] pl-4">
          <label className="text-sm font-medium text-[#334155] mb-2">
            2. Vincular a Dispositivos ({selectedDevices.length} seleccionados)
          </label>
          
          {loadingDevices ? (
            <span className="text-sm text-[#334155]">Cargando zonas...</span>
          ) : (
            Object.entries(devicesByZone).map(([zoneName, devices]) => (
              <div key={zoneName} className="mb-3">
                <div className="flex items-center gap-2 text-[#0F766E] font-medium bg-[#FAF9F6] p-2 rounded-md mb-1">
                  <ChevronDown size={16} />
                  {zoneName}
                </div>
                <div className="flex flex-col gap-1 pl-4">
                  {devices.map(dev => (
                    <label key={dev.id} className="flex items-center gap-2 text-sm text-[#334155] hover:bg-gray-50 p-1 rounded cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedDevices.includes(dev.id)}
                        onChange={() => handleToggleDevice(dev.id)}
                        className="rounded border-[#D6D3D1] text-[#0F766E] focus:ring-[#0F766E]"
                      />
                      {/* Ajusta 'dev.nombre' o 'dev.tipo' según tu esquema */}
                      <span>{dev.nombre || dev.tipo} (ID: {dev.id.substring(0,4)}...)</span>
                    </label>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {status === 'success' && (
        <div className="flex items-center gap-2 text-green-600 text-sm font-medium mt-4">
          <CheckCircle size={16} /> PDF subido y vinculado exitosamente.
        </div>
      )}
    </div>
  );
}