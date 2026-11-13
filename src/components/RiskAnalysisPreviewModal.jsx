import React, { useState } from 'react';
import { X, Download, Loader2 } from 'lucide-react';

export default function RiskAnalysisPreviewModal({ document, onClose }) {
  const [isDownloading, setIsDownloading] = useState(false);

  // Sanitización de URL: permitir dominios oficiales de Firebase Storage, Google Cloud Storage o URLs blob
  const isValidPdfUrl = Boolean(
    document?.fileUrl &&
    (
      document.fileUrl.startsWith("https://firebasestorage.googleapis.com/") ||
      document.fileUrl.startsWith("https://storage.googleapis.com/") ||
      document.fileUrl.startsWith("blob:")
    )
  );

  const handleDownload = async () => {
    setIsDownloading(true);
    try {
      const response = await fetch(document.fileUrl);
      if (!response.ok) throw new Error("CORS o red falló");
      
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      
      const link = window.document.createElement('a');
      link.href = blobUrl;
      link.download = document.fileName || 'DC-83_Analisis.pdf';
      window.document.body.appendChild(link);
      link.click();
      window.document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch (error) {
      console.error("Error al descargar el Blob. Ejecutando fallback:", error);
      window.open(document.fileUrl, '_blank');
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(15, 23, 42, 0.9)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '24px' }}>
      
      <div style={{ backgroundColor: '#0F172A', borderRadius: '12px', width: '100%', maxWidth: '1000px', height: '90vh', display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)' }}>
        
        {/* Cabecera Oscura con el color exacto de tu App (#0F172A) */}
        <div style={{ padding: '16px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#0F172A', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
          <div>
            <h3 style={{ margin: 0, color: '#FFFFFF', fontSize: '18px', fontWeight: 'bold', letterSpacing: '0.5px' }}>
              {document.titulo || document.fileName}
            </h3>
            <p style={{ margin: 0, color: '#94A3B8', fontSize: '13px', marginTop: '4px' }}>
              {document.deviceIds?.length || 0} dispositivos vinculados
            </p>
          </div>
          
          <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
            <button 
              onClick={handleDownload}
              disabled={isDownloading}
              style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 20px', backgroundColor: '#0F766E', color: '#FFFFFF', border: '1px solid #0d645d', borderRadius: '6px', cursor: isDownloading ? 'not-allowed' : 'pointer', fontWeight: '600', fontSize: '14px', transition: 'all 0.2s' }}
            >
              {isDownloading ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
              {isDownloading ? 'Procesando...' : 'Descargar PDF'}
            </button>
            
            <div style={{ width: '1px', height: '24px', backgroundColor: '#334155' }}></div>
            
            <button 
              onClick={onClose} 
              style={{ padding: '6px', background: 'transparent', border: 'none', cursor: 'pointer', color: '#F8FAFC', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '6px' }}
              onMouseOver={(e) => e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.1)'}
              onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
            >
              <X size={24} />
            </button>
          </div>
        </div>

        {/* Visor de PDF */}
        <div style={{ flex: 1, position: 'relative', backgroundColor: '#e2e8f0' }}>
          {isValidPdfUrl ? (
            <object
              data={document.fileUrl}
              type="application/pdf"
              width="100%"
              height="100%"
              style={{ border: 'none', backgroundColor: '#e2e8f0' }}
            >
              <iframe 
                src={`https://docs.google.com/viewer?url=${encodeURIComponent(document.fileUrl)}&embedded=true`} 
                title={document.titulo || "Documento PDF"}
                width="100%" 
                height="100%" 
                style={{ border: 'none', backgroundColor: '#e2e8f0' }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: '12px' }}>
                  <p style={{ color: '#334155' }}>Tu navegador no soporta la previsualización directa de este PDF.</p>
                  <a 
                    href={document.fileUrl} 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    style={{ color: '#0F766E', fontWeight: 'bold' }}
                  >
                    Abrir PDF en pestaña nueva
                  </a>
                </div>
              </iframe>
            </object>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#b91c1c', fontWeight: '500' }}>
              URL no permitida o insegura. Solo se permiten archivos oficiales de Firebase Storage.
            </div>
          )}
        </div>

      </div>
    </div>
  );
}