// src/components/RiskAnalysisList.jsx
import React, { useEffect, useState } from 'react';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { ExternalLink, FileText } from 'lucide-react';

export default function RiskAnalysisList() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'analisis_riesgos'), orderBy('uploadedAt', 'desc'));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setDocuments(docs);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (loading) {
    return <div className="p-8 text-[#334155]">Cargando documentos...</div>;
  }

  return (
    <div className="p-8 bg-[#FAF9F6] min-h-screen">
      <h2 className="text-2xl font-bold text-[#334155] mb-6">Gestión de Análisis de Riesgos</h2>
      
      <div className="bg-[#FFFFFF] border border-[#D6D3D1] rounded-lg shadow-sm overflow-hidden">
        <table className="min-w-full divide-y divide-[#D6D3D1]">
          <thead className="bg-[#FAF9F6]">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-[#334155] uppercase tracking-wider">Archivo</th>
              {/* Actualizamos el título de la columna */}
              <th className="px-6 py-3 text-left text-xs font-medium text-[#334155] uppercase tracking-wider">Dispositivos Vinculados</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-[#334155] uppercase tracking-wider">Fecha de Subida</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-[#334155] uppercase tracking-wider">Acción</th>
            </tr>
          </thead>
          <tbody className="bg-[#FFFFFF] divide-y divide-[#D6D3D1]">
            {documents.length === 0 ? (
              <tr>
                <td colSpan="4" className="px-6 py-4 text-center text-sm text-[#334155]">
                  No hay documentos registrados.
                </td>
              </tr>
            ) : (
              documents.map((doc) => (
                <tr key={doc.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap flex items-center gap-2">
                    <FileText size={16} className="text-[#0F766E]" />
                    <span className="text-sm font-medium text-[#334155]">{doc.fileName}</span>
                  </td>
                  
                  {/* AQUÍ ESTÁ EL AJUSTE EXACTO */}
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex flex-col">
                      {/* 1. Muestra el número total de dispositivos seleccionados */}
                      <span className="text-sm font-medium text-[#0F766E]">
                        {doc.deviceIds?.length || 0} dispositivos
                      </span>
                      {/* 2. Muestra los IDs separados por coma. truncate evita que el texto rompa la tabla si son muchos */}
                      <span className="text-xs text-[#334155] opacity-70 truncate max-w-[200px]" title={doc.deviceIds?.join(', ')}>
                        {doc.deviceIds?.join(', ')}
                      </span>
                    </div>
                  </td>
                  {/* FIN DEL AJUSTE */}

                  <td className="px-6 py-4 whitespace-nowrap text-sm text-[#334155]">
                    {doc.uploadedAt ? new Date(doc.uploadedAt.toDate()).toLocaleDateString() : 'Pendiente...'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <a 
                      href={doc.fileUrl} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-[#0F766E] hover:text-teal-800 flex items-center gap-1"
                    >
                      <ExternalLink size={16} /> Abrir PDF
                    </a>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}