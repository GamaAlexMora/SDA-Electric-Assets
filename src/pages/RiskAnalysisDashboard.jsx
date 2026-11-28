import { useEffect, useState, useCallback } from 'react';
import { collection, query, orderBy, onSnapshot, limit, startAfter, getDocs } from 'firebase/firestore';
import { db } from '../firebase'; 
import { Search, Plus, FileText, AlertCircle, ExternalLink, ChevronDown } from 'lucide-react';

const PAGE_SIZE = 25;
import RiskAnalysisUploadModal from "../components/RiskAnalysisUploadModal";
import RiskAnalysisPreviewModal from "../components/RiskAnalysisPreviewModal";
import RiskAnalysisDetailModal from "../components/RiskAnalysisDetailModal";

function RiskAnalysisCard({ doc, onOpenDetail, onOpenPdf }) {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div 
      onClick={() => onOpenDetail(doc)}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{ 
        backgroundColor: isHovered ? '#F0FDFA' : '#FFFFFF', 
        border: `1px solid ${isHovered ? '#0F766E' : '#D6D3D1'}`, 
        borderRadius: '8px', 
        padding: '16px 20px', 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '16px',
        cursor: 'pointer',
        boxShadow: isHovered ? '0 4px 12px -2px rgba(15, 118, 110, 0.15)' : 'none',
        transform: isHovered ? 'translateY(-1px)' : 'none',
        transition: 'all 0.18s ease-in-out'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flex: '1 1 200px' }}>
        <FileText size={24} color="#0F766E" style={{ flexShrink: 0 }} />
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span style={{ color: '#334155', fontWeight: '600', fontSize: '15px' }}>
              {doc.titulo || doc.fileName}
            </span>
            {isHovered && (
              <span style={{ 
                fontSize: '11px', 
                backgroundColor: '#E6FFFA', 
                color: '#0F766E', 
                border: '1px solid #B2F5EA',
                padding: '2px 8px', 
                borderRadius: '10px',
                fontWeight: '600'
              }}>
                Ver / Editar
              </span>
            )}
          </div>
          <span style={{ color: '#94a3b8', fontSize: '13px', marginTop: '4px' }}>
            {doc.deviceIds?.length || 0} dispositivos vinculados • {doc.uploadedAt ? new Date(doc.uploadedAt.toDate()).toLocaleDateString() : 'Reciente'}
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <button 
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenPdf(doc);
          }}
          style={{ 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            gap: '6px', 
            color: '#0F766E', 
            backgroundColor: isHovered ? '#FFFFFF' : 'transparent', 
            border: isHovered ? '1px solid #B2F5EA' : '1px solid transparent', 
            borderRadius: '6px',
            cursor: 'pointer', 
            fontWeight: '600', 
            fontSize: '13px', 
            padding: '6px 12px',
            transition: 'all 0.15s ease'
          }}
        >
          <ExternalLink size={15} /> Ver PDF
        </button>
      </div>
    </div>
  );
}

export default function RiskAnalysisDashboard() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isUploadPanelOpen, setIsUploadPanelOpen] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState(null);
  const [selectedDocForDetail, setSelectedDocForDetail] = useState(null);
  const [lastDoc, setLastDoc] = useState(null);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  // Carga inicial con listener en tiempo real (primeras PAGE_SIZE)
  useEffect(() => {
    const q = query(
      collection(db, 'analisis_riesgos'),
      orderBy('uploadedAt', 'desc'),
      limit(PAGE_SIZE)
    );
    
    const unsubscribe = onSnapshot(q, 
      (snapshot) => {
        const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setDocuments(docs);
        setLastDoc(snapshot.docs[snapshot.docs.length - 1] || null);
        setHasMore(snapshot.docs.length === PAGE_SIZE);
        setLoading(false);
      },
      (err) => {
        console.error("Error Firestore:", err);
        setError("Error al cargar la base de datos. Verifica los permisos de Firestore.");
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  // Cargar más documentos (paginación manual)
  const loadMore = useCallback(async () => {
    if (!lastDoc || loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const nextQuery = query(
        collection(db, 'analisis_riesgos'),
        orderBy('uploadedAt', 'desc'),
        startAfter(lastDoc),
        limit(PAGE_SIZE)
      );
      const snapshot = await getDocs(nextQuery);
      const newDocs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setDocuments(prev => [...prev, ...newDocs]);
      setLastDoc(snapshot.docs[snapshot.docs.length - 1] || null);
      setHasMore(snapshot.docs.length === PAGE_SIZE);
    } catch (err) {
      console.error("Error al cargar más documentos:", err);
    } finally {
      setLoadingMore(false);
    }
  }, [lastDoc, loadingMore, hasMore]);

  const filteredDocs = documents.filter(doc => 
    doc.titulo?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    doc.fileName?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div style={{ backgroundColor: '#FAF9F6', minHeight: '100vh', padding: '32px 16px', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      <div style={{ maxWidth: '900px', margin: '0 auto' }}>
        
        {/* Cabecera */}
        <div style={{ marginBottom: '24px' }}>
          <h2 style={{ color: '#334155', fontSize: '24px', fontWeight: 'bold', margin: '0 0 8px 0' }}>Análisis de Riesgos (DC-85)</h2>
          <p style={{ color: '#64748b', fontSize: '14px', margin: 0 }}>Gestiona y consulta los documentos de seguridad vinculados a las zonas.</p>
        </div>

        {/* Buscador y Botón Nuevo - RESPONSIVO */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', marginBottom: '40px', alignItems: 'center' }}>
          <div style={{ flex: '1 1 250px', position: 'relative' }}>
            <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input 
              type="text" 
              placeholder="Buscar documento..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ 
                width: '100%', 
                boxSizing: 'border-box',
                padding: '12px 16px 12px 40px', 
                borderRadius: '8px', 
                border: '1px solid #D6D3D1', 
                backgroundColor: '#FFFFFF', 
                color: '#334155', 
                outline: 'none', 
                fontSize: '14px',
                height: '45px'
              }}
            />
          </div>
          <button 
            onClick={() => setIsUploadPanelOpen(true)}
            style={{ 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              gap: '8px', 
              backgroundColor: '#0F766E', 
              color: '#FFFFFF', 
              border: 'none', 
              borderRadius: '8px', 
              padding: '0 24px', 
              cursor: 'pointer', 
              fontWeight: '600', 
              fontSize: '14px', 
              height: '45px',
              flex: '0 0 auto',
              whiteSpace: 'nowrap'
            }}
          >
            <Plus size={18} /> Nuevo DC-85
          </button>
        </div>

        {/* Mensajes de Error y Carga */}
        {error && (
          <div style={{ backgroundColor: '#fef2f2', border: '1px solid #f87171', color: '#b91c1c', padding: '16px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <AlertCircle size={20} /> {error}
          </div>
        )}

        {!error && loading && (
          <div style={{ color: '#64748b', textAlign: 'center', padding: '40px' }}>Cargando documentos...</div>
        )}

        {/* Lista de Documentos */}
        {!error && !loading && (
          <div>
            <div style={{ color: '#64748b', fontSize: '12px', fontWeight: 'bold', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '12px' }}>
              DOCUMENTOS REGISTRADOS
            </div>
            
            {filteredDocs.length === 0 ? (
              <div style={{ backgroundColor: '#FFFFFF', border: '1px dashed #D6D3D1', borderRadius: '8px', padding: '40px', textAlign: 'center', color: '#64748b' }}>
                No hay documentos que coincidan con la búsqueda.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {filteredDocs.map(doc => (
                  <RiskAnalysisCard
                    key={doc.id}
                    doc={doc}
                    onOpenDetail={(docItem) => setSelectedDocForDetail(docItem)}
                    onOpenPdf={(docItem) => setSelectedDocument(docItem)}
                  />
                ))}
              </div>
            )}

            {/* Botón cargar más */}
            {hasMore && !searchTerm && (
              <div style={{ textAlign: 'center', marginTop: '24px' }}>
                <button
                  onClick={loadMore}
                  disabled={loadingMore}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '10px 24px',
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #D6D3D1',
                    borderRadius: '8px',
                    color: '#334155',
                    cursor: loadingMore ? 'not-allowed' : 'pointer',
                    fontWeight: '600',
                    fontSize: '14px',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <ChevronDown size={16} />
                  {loadingMore ? 'Cargando...' : 'Cargar más documentos'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {isUploadPanelOpen && (
        <RiskAnalysisUploadModal 
          onClose={() => setIsUploadPanelOpen(false)} 
          onSuccess={() => setIsUploadPanelOpen(false)} 
        />
      )}
      
      {selectedDocument && (
        <RiskAnalysisPreviewModal 
          document={selectedDocument} 
          onClose={() => setSelectedDocument(null)} 
        />
      )}

      {selectedDocForDetail && (
        <RiskAnalysisDetailModal
          key={selectedDocForDetail.id}
          document={selectedDocForDetail}
          onClose={() => setSelectedDocForDetail(null)}
          onUpdated={(updated) => setSelectedDocForDetail(updated)}
          onOpenPdf={(docItem) => setSelectedDocument(docItem)}
        />
      )}
    </div>
  );
}
